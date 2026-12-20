"use client";
// Motor de Áudio Real Cinematográfico (Web Audio API pura — ZERO sons sintéticos/GameBoy).
// - Master Bus com Boost (padrão 1.8 = 180%, ajustável 0..3.0 = 300%) + DynamicsCompressorNode (Limiter)
//   para músicas, ambientes e efeitos tocarem ALTOS, encorpados e sem distorcer.
// - One-shots em AudioBuffer cacheado: 0ms após 1º clique, polifonia infinita, rastreamento de ativos
//   para indicar quais estão tocando e permitir PARAR cada one-shot individualmente no cantinho!
// - Loops via HTMLAudioElement roteado pelo Master Bus (fade real suave, sem bug de volume 0).

let ctx = null;
let masterGain = null;
let compressor = null;
let volumeMaster = 1.8; // 180% padrão

const bufferCache = new Map(); // url -> Promise<AudioBuffer | null>
const loopsAtivos = new Map(); // id -> { url, alvoVol, el, src, gain, pararTimer, conectadoWebAudio }
const oneShotsAtivos = new Map(); // id -> { stop() }

function garantirBus() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = volumeMaster;

    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 12;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);
  }
  return { ctx, masterGain, compressor };
}

function emitirEstadoOneShots() {
  try {
    window.dispatchEvent(
      new CustomEvent("mesa-som-oneshot-estado", { detail: { ativos: [...oneShotsAtivos.keys()] } })
    );
  } catch {}
}

export function idsOneShotsAtivos() {
  return [...oneShotsAtivos.keys()];
}

export function pararOneShot(id) {
  const entry = oneShotsAtivos.get(id);
  if (!entry) return;
  oneShotsAtivos.delete(id);
  try { entry.stop(); } catch {}
  emitirEstadoOneShots();
}

export function pararTodosOneShots() {
  if (oneShotsAtivos.size === 0) return;
  const entradas = [...oneShotsAtivos.values()];
  oneShotsAtivos.clear();
  for (const e of entradas) {
    try { e.stop(); } catch {}
  }
  emitirEstadoOneShots();
}

export function desbloquearMotor() {
  const bus = garantirBus();
  if (!bus) return false;
  if (bus.ctx.state === "suspended") {
    bus.ctx.resume().catch(() => {});
  }
  return true;
}

export function definirVolumeMaster(valor) {
  const v = Math.max(0, Math.min(3, Number(valor)));
  volumeMaster = Number.isFinite(v) ? v : 1.8;
  const bus = garantirBus();
  if (bus) {
    const now = bus.ctx.currentTime;
    bus.masterGain.gain.cancelScheduledValues(now);
    bus.masterGain.gain.setTargetAtTime(volumeMaster, now, 0.04);
  }
}

export function obterVolumeMaster() {
  return volumeMaster;
}

function emitirErroAudio(msg, url) {
  try {
    console.warn("[MotorAudio]", msg, url || "");
    window.dispatchEvent(new CustomEvent("mesa-som-erro", { detail: { mensagem: msg, url } }));
  } catch {}
}

function carregarBuffer(url) {
  if (bufferCache.has(url)) return bufferCache.get(url);
  const prom = (async () => {
    const bus = garantirBus();
    if (!bus) return null;
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const arr = await resp.arrayBuffer();
      const decoded = await bus.ctx.decodeAudioData(arr.slice(0));
      return decoded;
    } catch (e) {
      bufferCache.delete(url);
      console.warn("[MotorAudio] Falha ao decodificar buffer (usará fallback):", url, e?.message);
      return null;
    }
  })();
  bufferCache.set(url, prom);
  return prom;
}

export async function preCarregarOneShot(url) {
  if (!url) return;
  garantirBus();
  carregarBuffer(url);
}

export async function tocarBufferOneShot(url, volume = 1.0, id = null) {
  if (!url) return;
  const bus = garantirBus();
  if (!bus) return;
  if (bus.ctx.state === "suspended") {
    try { await bus.ctx.resume(); } catch {}
  }

  const chave = id || url;
  if (oneShotsAtivos.has(chave)) {
    pararOneShot(chave);
  }

  const vol = Math.max(0, Math.min(1.5, Number(volume) || 1.0));
  const buffer = await carregarBuffer(url);
  if (buffer) {
    try {
      const src = bus.ctx.createBufferSource();
      src.buffer = buffer;
      const g = bus.ctx.createGain();
      g.gain.value = vol;
      src.connect(g);
      g.connect(bus.masterGain);

      let encerrado = false;
      const handle = {
        stop: () => {
          if (encerrado) return;
          encerrado = true;
          try {
            const now = bus.ctx.currentTime;
            g.gain.cancelScheduledValues(now);
            g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
            g.gain.linearRampToValueAtTime(0.0001, now + 0.04);
            src.stop(now + 0.05);
          } catch {
            try { src.stop(); } catch {}
          }
          setTimeout(() => {
            try { src.disconnect(); g.disconnect(); } catch {}
          }, 80);
        },
      };

      oneShotsAtivos.set(chave, handle);
      emitirEstadoOneShots();

      src.onended = () => {
        try { src.disconnect(); g.disconnect(); } catch {}
        if (oneShotsAtivos.get(chave) === handle) {
          oneShotsAtivos.delete(chave);
          emitirEstadoOneShots();
        }
      };
      src.start(0);
      return;
    } catch (e) {
      console.warn("[MotorAudio] Erro ao iniciar AudioBuffer:", e?.message);
    }
  }

  // Fallback automático (ex.: Safari iOS com .ogg)
  try {
    const audio = new Audio(url);
    audio.volume = Math.max(0, Math.min(1, vol * Math.min(1, volumeMaster)));
    audio.preload = "auto";
    const handle = {
      stop: () => {
        try {
          audio.pause();
          audio.currentTime = 0;
          audio.removeAttribute("src");
        } catch {}
      },
    };
    const finalizar = () => {
      audio.removeAttribute("src");
      if (oneShotsAtivos.get(chave) === handle) {
        oneShotsAtivos.delete(chave);
        emitirEstadoOneShots();
      }
    };
    audio.addEventListener("ended", finalizar, { once: true });
    audio.addEventListener("error", () => {
      emitirErroAudio("Não foi possível reproduzir este efeito no navegador.", url);
      finalizar();
    }, { once: true });
    oneShotsAtivos.set(chave, handle);
    emitirEstadoOneShots();
    await audio.play();
  } catch (e) {
    oneShotsAtivos.delete(chave);
    emitirEstadoOneShots();
    emitirErroAudio(`Erro ao tocar efeito: ${e?.message || "bloqueado pelo navegador"}`, url);
  }
}

export function iniciarFaixaLoop(id, url, alvoVol = 0.8, fadeMs = 1500) {
  if (!id || !url) return;
  const bus = garantirBus();
  if (!bus) return;
  if (bus.ctx.state === "suspended") bus.ctx.resume().catch(() => {});

  const existente = loopsAtivos.get(id);
  if (existente && existente.url === url) {
    if (existente.pararTimer) {
      clearTimeout(existente.pararTimer);
      existente.pararTimer = null;
    }
    ajustarFaixaLoop(id, alvoVol, Math.min(fadeMs, 600));
    return;
  }
  if (existente) pararFaixaLoop(id, 0);

  const el = new Audio();
  el.src = url;
  el.loop = true;
  el.preload = "auto";
  el.crossOrigin = "anonymous";

  const gain = bus.ctx.createGain();
  gain.gain.setValueAtTime(0.001, bus.ctx.currentTime);

  let src = null;
  let conectadoWebAudio = false;
  try {
    src = bus.ctx.createMediaElementSource(el);
    src.connect(gain);
    gain.connect(bus.masterGain);
    conectadoWebAudio = true;
  } catch {
    el.volume = Math.max(0, Math.min(1, alvoVol * Math.min(1, volumeMaster)));
  }

  const entry = { id, url, alvoVol, el, src, gain, pararTimer: null, conectadoWebAudio };
  loopsAtivos.set(id, entry);

  const aplicarRamp = () => {
    const cur = loopsAtivos.get(id);
    if (!cur || cur !== entry) return;
    const alvo = Math.max(0.001, Math.min(1.5, Number(cur.alvoVol) || 0.8));
    if (entry.conectadoWebAudio) {
      const now = bus.ctx.currentTime;
      entry.gain.gain.cancelScheduledValues(now);
      entry.gain.gain.setValueAtTime(Math.max(0.001, entry.gain.gain.value), now);
      entry.gain.gain.linearRampToValueAtTime(alvo, now + Math.max(0.08, fadeMs / 1000));
    } else {
      el.volume = Math.max(0, Math.min(1, alvo * Math.min(1, volumeMaster)));
    }
  };

  el.addEventListener("error", () => {
    if (loopsAtivos.get(id) === entry) {
      emitirErroAudio(`Falha ao carregar áudio: ${url}`, url);
    }
  }, { once: true });

  const playPromise = el.play();
  if (playPromise && typeof playPromise.then === "function") {
    playPromise
      .then(() => aplicarRamp())
      .catch((err) => {
        emitirErroAudio(`Navegador bloqueou reprodução (${err?.message || "toque para ativar"})`, url);
      });
  } else {
    aplicarRamp();
  }
}

export function ajustarFaixaLoop(id, alvoVol, fadeMs = 450) {
  const bus = garantirBus();
  const entry = loopsAtivos.get(id);
  if (!bus || !entry) return;
  entry.alvoVol = Math.max(0, Math.min(1.5, Number(alvoVol) || 0));
  const alvo = Math.max(0.001, entry.alvoVol);
  if (entry.conectadoWebAudio) {
    const now = bus.ctx.currentTime;
    entry.gain.gain.cancelScheduledValues(now);
    entry.gain.gain.setValueAtTime(Math.max(0.001, entry.gain.gain.value), now);
    entry.gain.gain.linearRampToValueAtTime(alvo, now + Math.max(0.05, fadeMs / 1000));
  } else {
    entry.el.volume = Math.max(0, Math.min(1, alvo * Math.min(1, volumeMaster)));
  }
}

export function pararFaixaLoop(id, fadeMs = 1200) {
  const bus = garantirBus();
  const entry = loopsAtivos.get(id);
  if (!entry) return;
  loopsAtivos.delete(id);

  const destruir = () => {
    try {
      entry.el.pause();
      entry.el.removeAttribute("src");
      entry.el.load();
    } catch {}
    try { entry.src?.disconnect(); } catch {}
    try { entry.gain?.disconnect(); } catch {}
  };

  if (!bus || fadeMs <= 0 || !entry.conectadoWebAudio) {
    destruir();
    return;
  }

  const now = bus.ctx.currentTime;
  entry.gain.gain.cancelScheduledValues(now);
  entry.gain.gain.setValueAtTime(Math.max(0.001, entry.gain.gain.value), now);
  entry.gain.gain.linearRampToValueAtTime(0.0001, now + fadeMs / 1000);
  entry.pararTimer = setTimeout(destruir, fadeMs + 80);
}

export function pararTodasFaixas(fadeMs = 1200) {
  for (const id of [...loopsAtivos.keys()]) {
    pararFaixaLoop(id, fadeMs);
  }
}

export function idsLoopsAtivos() {
  return [...loopsAtivos.keys()];
}
