"use client";
// Motor de Áudio Procedural Dark Fantasy (Web Audio API pura).
// - 100% offline, 0 ms de latência, ZERO dependência externa, ZERO erro de CORS.
// - 8 Ambientes em loop orgânicos com fade-in/fade-out suave.
// - 12 One-Shots cinematográficos instantâneos.

let ctx = null;
const loopsAtivos = new Map(); // id -> { gain, stop() }

export function obterCtx() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function desbloquearCtx() {
  const c = obterCtx();
  if (!c) return false;
  if (c.state === "suspended") c.resume().catch(() => {});
  return true;
}

function criarRuido(c, tipo = "rosa", segundos = 4) {
  const tam = Math.floor(c.sampleRate * segundos);
  const buffer = c.createBuffer(1, tam, c.sampleRate);
  const data = buffer.getChannelData(0);
  if (tipo === "branco") {
    for (let i = 0; i < tam; i++) data[i] = Math.random() * 2 - 1;
  } else if (tipo === "rosa") {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < tam; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
  } else {
    // marrom
    let last = 0;
    for (let i = 0; i < tam; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.02 * white) / 1.02;
      last = data[i];
      data[i] *= 3.2;
    }
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  return src;
}

function construirLoop(c, id, out) {
  const nodes = [];
  const timers = [];
  const reg = (n) => { nodes.push(n); return n; };

  if (id === "chuva-fina") {
    const r = reg(criarRuido(c, "rosa", 5));
    const bp = reg(c.createBiquadFilter()); bp.type = "bandpass"; bp.frequency.value = 1750; bp.Q.value = 0.65;
    const lp = reg(c.createBiquadFilter()); lp.type = "lowpass"; lp.frequency.value = 4200;
    const g = reg(c.createGain()); g.gain.value = 0.85;
    r.connect(bp).connect(lp).connect(g).connect(out);
    r.start();
  } else if (id === "tempestade") {
    const rm = reg(criarRuido(c, "marrom", 6));
    const lp = reg(c.createBiquadFilter()); lp.type = "lowpass"; lp.frequency.value = 380;
    const gm = reg(c.createGain()); gm.gain.value = 0.9;
    rm.connect(lp).connect(gm).connect(out); rm.start();

    const rr = reg(criarRuido(c, "rosa", 5));
    const bp = reg(c.createBiquadFilter()); bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 0.5;
    const gr = reg(c.createGain()); gr.gain.value = 0.7;
    const lfo = reg(c.createOscillator()); lfo.frequency.value = 0.11;
    const lfoG = reg(c.createGain()); lfoG.gain.value = 0.25;
    lfo.connect(lfoG).connect(gr.gain); lfo.start();
    rr.connect(bp).connect(gr).connect(out); rr.start();
  } else if (id === "vento") {
    const r = reg(criarRuido(c, "branco", 5));
    const bp = reg(c.createBiquadFilter()); bp.type = "bandpass"; bp.frequency.value = 420; bp.Q.value = 5.5;
    const lfo = reg(c.createOscillator()); lfo.frequency.value = 0.14;
    const lfoG = reg(c.createGain()); lfoG.gain.value = 220;
    lfo.connect(lfoG).connect(bp.frequency); lfo.start();
    const g = reg(c.createGain()); g.gain.value = 0.45;
    r.connect(bp).connect(g).connect(out); r.start();
  } else if (id === "lareira") {
    const r = reg(criarRuido(c, "marrom", 5));
    const lp = reg(c.createBiquadFilter()); lp.type = "lowpass"; lp.frequency.value = 260;
    const g = reg(c.createGain()); g.gain.value = 0.75;
    r.connect(lp).connect(g).connect(out); r.start();
    // Estalos orgânicos aleatórios de madeira queimando
    const estalo = () => {
      if (!ctx || c.state !== "running") return;
      const dur = 0.018 + Math.random() * 0.03;
      const b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.25));
      const s = c.createBufferSource(); s.buffer = b;
      const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1400 + Math.random() * 1800;
      const eg = c.createGain(); eg.gain.value = 0.12 + Math.random() * 0.2;
      s.connect(hp).connect(eg).connect(out); s.start();
    };
    timers.push(setInterval(() => { if (Math.random() < 0.55) estalo(); }, 210));
  } else if (id === "floresta-noite") {
    const r = reg(criarRuido(c, "rosa", 5));
    const lp = reg(c.createBiquadFilter()); lp.type = "lowpass"; lp.frequency.value = 340;
    const g = reg(c.createGain()); g.gain.value = 0.3;
    r.connect(lp).connect(g).connect(out); r.start();
    // Grilos intermitentes
    timers.push(setInterval(() => {
      if (Math.random() > 0.65 || c.state !== "running") return;
      const t0 = c.currentTime;
      const freq = 3900 + Math.random() * 500;
      for (let k = 0; k < 3; k++) {
        const osc = c.createOscillator(); osc.type = "sine"; osc.frequency.value = freq;
        const eg = c.createGain();
        const st = t0 + k * 0.085;
        eg.gain.setValueAtTime(0, st);
        eg.gain.linearRampToValueAtTime(0.035, st + 0.015);
        eg.gain.linearRampToValueAtTime(0, st + 0.06);
        osc.connect(eg).connect(out); osc.start(st); osc.stop(st + 0.07);
      }
    }, 900));
  } else if (id === "masmorra") {
    const lp = reg(c.createBiquadFilter()); lp.type = "lowpass"; lp.frequency.value = 175;
    const lfo = reg(c.createOscillator()); lfo.frequency.value = 0.08;
    const lfoG = reg(c.createGain()); lfoG.gain.value = 60;
    lfo.connect(lfoG).connect(lp.frequency); lfo.start();
    const g = reg(c.createGain()); g.gain.value = 0.35;
    lp.connect(g).connect(out);
    [55, 55.4, 82.41, 110].forEach((f, i) => {
      const o = reg(c.createOscillator());
      o.type = i % 2 === 0 ? "sawtooth" : "triangle";
      o.frequency.value = f;
      const og = reg(c.createGain()); og.gain.value = i < 2 ? 0.25 : 0.14;
      o.connect(og).connect(lp); o.start();
    });
  } else if (id === "orgao-gotico") {
    // Acorde menor gótico (D2, A2, D3, F3, A3) com leve vibrato
    const lp = reg(c.createBiquadFilter()); lp.type = "lowpass"; lp.frequency.value = 680;
    const g = reg(c.createGain()); g.gain.value = 0.2;
    lp.connect(g).connect(out);
    const vib = reg(c.createOscillator()); vib.frequency.value = 4.2;
    const vibG = reg(c.createGain()); vibG.gain.value = 1.2;
    vib.connect(vibG); vib.start();
    [73.42, 110.0, 146.83, 174.61, 220.0].forEach((f, idx) => {
      const o = reg(c.createOscillator());
      o.type = idx < 2 ? "sawtooth" : "triangle";
      o.frequency.value = f;
      vibG.connect(o.detune);
      const og = reg(c.createGain()); og.gain.value = idx < 2 ? 0.22 : 0.13;
      o.connect(og).connect(lp); o.start();
    });
  } else if (id === "coro-nevoa") {
    // Pad etéreo suspenso (D3, E3, A3, D4)
    const bp = reg(c.createBiquadFilter()); bp.type = "bandpass"; bp.frequency.value = 520; bp.Q.value = 1.2;
    const lfo = reg(c.createOscillator()); lfo.frequency.value = 0.06;
    const lfoG = reg(c.createGain()); lfoG.gain.value = 210;
    lfo.connect(lfoG).connect(bp.frequency); lfo.start();
    const g = reg(c.createGain()); g.gain.value = 0.24;
    bp.connect(g).connect(out);
    [146.83, 164.81, 220.0, 293.66, 220.9].forEach((f) => {
      const o = reg(c.createOscillator()); o.type = "sine"; o.frequency.value = f;
      const og = reg(c.createGain()); og.gain.value = 0.18;
      o.connect(og).connect(bp); o.start();
    });
  } else if (id === "tambores-batalha") {
    // Percussão de guerra épica em loop contínuo (bumbo + surdo tribal)
    let step = 0;
    const padrao = [1.0, 0, 0.55, 0.35, 0.85, 0, 0.65, 0.45];
    const bater = () => {
      if (!ctx || c.state !== "running") return;
      const forca = padrao[step % padrao.length];
      step++;
      if (!forca) return;
      const t0 = c.currentTime;
      const osc = c.createOscillator(); osc.type = "sine";
      osc.frequency.setValueAtTime(step % 4 === 1 ? 128 : 98, t0);
      osc.frequency.exponentialRampToValueAtTime(36, t0 + 0.24);
      const eg = c.createGain();
      eg.gain.setValueAtTime(0.001, t0);
      eg.gain.linearRampToValueAtTime(forca * 0.72, t0 + 0.012);
      eg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
      osc.connect(eg).connect(out); osc.start(t0); osc.stop(t0 + 0.36);

      // Pele/ataque sutil
      const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.07), c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.22));
      const s = c.createBufferSource(); s.buffer = b;
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 620;
      const sg = c.createGain(); sg.gain.value = forca * 0.22;
      s.connect(lp).connect(sg).connect(out); s.start(t0);
    };
    bater();
    timers.push(setInterval(bater, 260));
  } else if (id === "musica-gotica") {
    // Arpejo gótico lento em Ré menor harmônico (cravo/órgão) + pad sombrio ao fundo
    const lp = reg(c.createBiquadFilter()); lp.type = "lowpass"; lp.frequency.value = 1100;
    const pg = reg(c.createGain()); pg.gain.value = 0.12;
    lp.connect(pg).connect(out);
    [73.42, 110.0, 146.83].forEach((f) => {
      const o = reg(c.createOscillator()); o.type = "triangle"; o.frequency.value = f;
      const og = reg(c.createGain()); og.gain.value = 0.25;
      o.connect(og).connect(lp); o.start();
    });
    const notas = [146.83, 174.61, 220.0, 233.08, 220.0, 174.61, 164.81, 138.59];
    let idx = 0;
    const tocarNota = () => {
      if (!ctx || c.state !== "running") return;
      const f = notas[idx % notas.length];
      idx++;
      const t0 = c.currentTime;
      const o = c.createOscillator(); o.type = "triangle"; o.frequency.value = f;
      const o2 = c.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = f * 2;
      const fl = c.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 950;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.24, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.15);
      const g2 = c.createGain(); g2.gain.value = 0.18;
      o.connect(fl); o2.connect(g2).connect(fl);
      fl.connect(g).connect(out);
      o.start(t0); o2.start(t0); o.stop(t0 + 1.2); o2.stop(t0 + 1.2);
    };
    tocarNota();
    timers.push(setInterval(tocarNota, 620));
  } else {
    // Fallback suave
    const r = reg(criarRuido(c, "rosa", 4));
    const lp = reg(c.createBiquadFilter()); lp.type = "lowpass"; lp.frequency.value = 500;
    r.connect(lp).connect(out); r.start();
  }

  return () => {
    timers.forEach((t) => clearInterval(t));
    nodes.forEach((n) => {
      try { if (typeof n.stop === "function") n.stop(); } catch {}
      try { n.disconnect(); } catch {}
    });
  };
}

export function iniciarLoop(id, volume = 0.5, fadeMs = 1800) {
  const c = obterCtx();
  if (!c) return;
  const existente = loopsAtivos.get(id);
  if (existente) {
    ajustarLoop(id, volume, Math.min(fadeMs, 700));
    return;
  }
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, c.currentTime);
  gain.connect(c.destination);
  const stopFn = construirLoop(c, id, gain);
  const alvo = Math.max(0.0001, Math.min(1, volume));
  gain.gain.linearRampToValueAtTime(alvo, c.currentTime + Math.max(0.05, fadeMs / 1000));
  loopsAtivos.set(id, { gain, stop: stopFn });
}

export function ajustarLoop(id, volume, fadeMs = 500) {
  const c = obterCtx();
  const entry = loopsAtivos.get(id);
  if (!c || !entry) return;
  const alvo = Math.max(0.0001, Math.min(1, volume));
  entry.gain.gain.cancelScheduledValues(c.currentTime);
  entry.gain.gain.setValueAtTime(Math.max(0.0001, entry.gain.gain.value), c.currentTime);
  entry.gain.gain.linearRampToValueAtTime(alvo, c.currentTime + Math.max(0.05, fadeMs / 1000));
}

export function pararLoop(id, fadeMs = 1200) {
  const c = obterCtx();
  const entry = loopsAtivos.get(id);
  if (!entry) return;
  loopsAtivos.delete(id);
  if (!c || fadeMs <= 0) {
    try { entry.stop(); entry.gain.disconnect(); } catch {}
    return;
  }
  entry.gain.gain.cancelScheduledValues(c.currentTime);
  entry.gain.gain.setValueAtTime(Math.max(0.0001, entry.gain.gain.value), c.currentTime);
  entry.gain.gain.linearRampToValueAtTime(0.0001, c.currentTime + fadeMs / 1000);
  setTimeout(() => { try { entry.stop(); entry.gain.disconnect(); } catch {} }, fadeMs + 80);
}

export function pararTodosLoops(fadeMs = 1200) {
  for (const id of [...loopsAtivos.keys()]) pararLoop(id, fadeMs);
}

// ---------- 12 One-Shots Cinematográficos ----------
export function tocarOneShot(id, volume = 0.85) {
  const c = obterCtx();
  if (!c) return;
  const t = c.currentTime;
  const master = c.createGain();
  master.gain.value = Math.max(0.05, Math.min(1, volume));
  master.connect(c.destination);

  const ruidoBuffer = (dur) => {
    const b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b;
    return s;
  };

  if (id === "trovao") {
    const s = ruidoBuffer(3.2);
    const lp = c.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(95, t + 2.8);
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(1.0, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.45, t + 0.55);
    g.gain.exponentialRampToValueAtTime(0.001, t + 3.1);
    s.connect(lp).connect(g).connect(master); s.start(t); s.stop(t + 3.2);
  } else if (id === "sino-igreja") {
    // Sino grave metálico com parciais inarmônicos
    [[196, 0.6, 4.2], [392, 0.25, 3.0], [468, 0.18, 2.2], [588, 0.12, 1.8]].forEach(([f, amp, dur]) => {
      const o = c.createOscillator(); o.type = "sine"; o.frequency.value = f;
      const g = c.createGain();
      g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
    });
  } else if (id === "porta-batida") {
    const o = c.createOscillator(); o.type = "sine";
    o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.28);
    const og = c.createGain(); og.gain.setValueAtTime(1.0, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(og).connect(master); o.start(t); o.stop(t + 0.45);
    const s = ruidoBuffer(0.25);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600;
    const sg = c.createGain(); sg.gain.setValueAtTime(0.65, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    s.connect(lp).connect(sg).connect(master); s.start(t); s.stop(t + 0.25);
  } else if (id === "porta-rangendo") {
    const o = c.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(240, t);
    o.frequency.linearRampToValueAtTime(490, t + 0.55);
    o.frequency.linearRampToValueAtTime(290, t + 1.0);
    o.frequency.linearRampToValueAtTime(530, t + 1.45);
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 720; bp.Q.value = 6;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.28, t + 0.12);
    g.gain.linearRampToValueAtTime(0.22, t + 1.2); g.gain.exponentialRampToValueAtTime(0.001, t + 1.55);
    o.connect(bp).connect(g).connect(master); o.start(t); o.stop(t + 1.6);
  } else if (id === "espada") {
    const s = ruidoBuffer(0.55);
    const bp = c.createBiquadFilter(); bp.type = "bandpass";
    bp.frequency.setValueAtTime(2800, t); bp.frequency.exponentialRampToValueAtTime(6800, t + 0.3);
    bp.Q.value = 4;
    const g = c.createGain();
    g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    s.connect(bp).connect(g).connect(master); s.start(t); s.stop(t + 0.52);
    const ring = c.createOscillator(); ring.type = "triangle"; ring.frequency.value = 2150;
    const rg = c.createGain(); rg.gain.setValueAtTime(0.18, t); rg.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    ring.connect(rg).connect(master); ring.start(t); ring.stop(t + 0.68);
  } else if (id === "smite") {
    // Impacto radiante divino!
    const sub = c.createOscillator(); sub.type = "sine";
    sub.frequency.setValueAtTime(140, t); sub.frequency.exponentialRampToValueAtTime(42, t + 0.5);
    const sg = c.createGain(); sg.gain.setValueAtTime(0.9, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    sub.connect(sg).connect(master); sub.start(t); sub.stop(t + 0.62);
    [587.33, 880, 1174.66, 1760].forEach((f, i) => {
      const o = c.createOscillator(); o.type = "triangle"; o.frequency.value = f;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.02);
      g.gain.linearRampToValueAtTime(0.22, t + i * 0.02 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.45);
      o.connect(g).connect(master); o.start(t); o.stop(t + 1.5);
    });
  } else if (id === "bola-fogo") {
    const s = ruidoBuffer(1.9);
    const lp = c.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(140, t + 1.8);
    const g = c.createGain();
    g.gain.setValueAtTime(0.01, t); g.gain.linearRampToValueAtTime(0.95, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.85);
    s.connect(lp).connect(g).connect(master); s.start(t); s.stop(t + 1.9);
  } else if (id === "cura") {
    [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
      const o = c.createOscillator(); o.type = "sine"; o.frequency.value = f;
      const g = c.createGain();
      const st = t + i * 0.09;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.2, st + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0005, st + 1.1);
      o.connect(g).connect(master); o.start(st); o.stop(st + 1.15);
    });
  } else if (id === "batimento") {
    [0, 0.28, 0.95, 1.23].forEach((off, idx) => {
      const o = c.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(idx % 2 === 0 ? 72 : 58, t + off);
      o.frequency.exponentialRampToValueAtTime(34, t + off + 0.16);
      const g = c.createGain();
      g.gain.setValueAtTime(0.9, t + off); g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.22);
      o.connect(g).connect(master); o.start(t + off); o.stop(t + off + 0.24);
    });
  } else if (id === "vidro") {
    for (let i = 0; i < 6; i++) {
      const st = t + Math.random() * 0.22;
      const o = c.createOscillator(); o.type = "sine"; o.frequency.value = 2600 + Math.random() * 3800;
      const g = c.createGain();
      g.gain.setValueAtTime(0.18, st); g.gain.exponentialRampToValueAtTime(0.001, st + 0.12 + Math.random() * 0.15);
      o.connect(g).connect(master); o.start(st); o.stop(st + 0.3);
    }
  } else if (id === "moedas") {
    for (let i = 0; i < 5; i++) {
      const st = t + i * 0.055;
      const o = c.createOscillator(); o.type = "sine"; o.frequency.value = 3400 + Math.random() * 1600;
      const g = c.createGain();
      g.gain.setValueAtTime(0.16, st); g.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
      o.connect(g).connect(master); o.start(st); o.stop(st + 0.2);
    }
  } else if (id === "sussurro") {
    const s = ruidoBuffer(2.0);
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 8;
    bp.frequency.setValueAtTime(600, t);
    bp.frequency.exponentialRampToValueAtTime(2200, t + 0.9);
    bp.frequency.exponentialRampToValueAtTime(700, t + 1.9);
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.42, t + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.95);
    s.connect(bp).connect(g).connect(master); s.start(t); s.stop(t + 2.0);
  } else if (id === "uivo") {
    // Uivo de lobo orgânico com vibrato e glide
    const o = c.createOscillator(); o.type = "triangle";
    o.frequency.setValueAtTime(310, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.55);
    o.frequency.linearRampToValueAtTime(590, t + 1.45);
    o.frequency.exponentialRampToValueAtTime(390, t + 2.6);
    const o2 = c.createOscillator(); o2.type = "sawtooth";
    o2.frequency.setValueAtTime(310, t);
    o2.frequency.exponentialRampToValueAtTime(620, t + 0.55);
    o2.frequency.linearRampToValueAtTime(590, t + 1.45);
    o2.frequency.exponentialRampToValueAtTime(390, t + 2.6);
    const vib = c.createOscillator(); vib.frequency.value = 5.4;
    const vg = c.createGain(); vg.gain.value = 9;
    vib.connect(vg).connect(o.detune); vg.connect(o2.detune);
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 640; bp.Q.value = 2.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.48, t + 0.35);
    g.gain.linearRampToValueAtTime(0.42, t + 1.7);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.75);
    const g2 = c.createGain(); g2.gain.value = 0.28;
    o.connect(bp); o2.connect(g2).connect(bp);
    bp.connect(g).connect(master);
    o.start(t); o2.start(t); vib.start(t);
    o.stop(t + 2.8); o2.stop(t + 2.8); vib.stop(t + 2.8);
  } else if (id === "corvos") {
    // 3 grasnados ásperos de corvo
    [0, 0.48, 1.05].forEach((off, i) => {
      const st = t + off;
      const o = c.createOscillator(); o.type = "sawtooth";
      o.frequency.setValueAtTime(760 - i * 40, st);
      o.frequency.exponentialRampToValueAtTime(480 - i * 25, st + 0.24);
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1150; bp.Q.value = 3.5;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.32, st + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
      o.connect(bp).connect(g).connect(master); o.start(st); o.stop(st + 0.3);
    });
  } else if (id === "passos") {
    // 5 passos lentos e pesados na pedra
    for (let i = 0; i < 5; i++) {
      const st = t + i * 0.48;
      const s = ruidoBuffer(0.11);
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 480 + (i % 2) * 90;
      const g = c.createGain();
      g.gain.setValueAtTime(0.65, st); g.gain.exponentialRampToValueAtTime(0.001, st + 0.1);
      s.connect(lp).connect(g).connect(master); s.start(st); s.stop(st + 0.11);
    }
  } else if (id === "susto") {
    // Stinger dramático dissonante de horror (trítono + sub-bass)
    const sub = c.createOscillator(); sub.type = "sine";
    sub.frequency.setValueAtTime(110, t); sub.frequency.exponentialRampToValueAtTime(34, t + 1.1);
    const sg = c.createGain(); sg.gain.setValueAtTime(0.95, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
    sub.connect(sg).connect(master); sub.start(t); sub.stop(t + 1.35);
    [220, 311.13, 440, 466.16].forEach((f) => {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f;
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
      o.connect(lp).connect(g).connect(master); o.start(t); o.stop(t + 2.25);
    });
  } else if (id === "grito-terror") {
    // Grito agudo dramático sintético (formante modulada)
    const o = c.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(620, t);
    o.frequency.exponentialRampToValueAtTime(1180, t + 0.18);
    o.frequency.linearRampToValueAtTime(980, t + 0.75);
    o.frequency.exponentialRampToValueAtTime(420, t + 1.2);
    const vib = c.createOscillator(); vib.frequency.value = 18;
    const vg = c.createGain(); vg.gain.value = 28;
    vib.connect(vg).connect(o.detune);
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1450; bp.Q.value = 3.2;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.45, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
    o.connect(bp).connect(g).connect(master);
    o.start(t); vib.start(t); o.stop(t + 1.3); vib.stop(t + 1.3);
  } else if (id === "gemido") {
    // Gemido sombrio/espectral descendente
    const o = c.createOscillator(); o.type = "triangle";
    o.frequency.setValueAtTime(260, t);
    o.frequency.linearRampToValueAtTime(215, t + 0.65);
    o.frequency.exponentialRampToValueAtTime(130, t + 1.5);
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 480; bp.Q.value = 4;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.55, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.55);
    o.connect(bp).connect(g).connect(master); o.start(t); o.stop(t + 1.6);
  } else if (id === "corrida") {
    // 8 passos rápidos (correndo!)
    for (let i = 0; i < 8; i++) {
      const st = t + i * 0.19;
      const s = ruidoBuffer(0.09);
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 540 + (i % 2) * 140;
      const g = c.createGain();
      g.gain.setValueAtTime(0.6, st); g.gain.exponentialRampToValueAtTime(0.001, st + 0.085);
      s.connect(lp).connect(g).connect(master); s.start(st); s.stop(st + 0.09);
    }
  } else if (id === "explosao") {
    // Explosão pesada com sub-drop + escombros
    const sub = c.createOscillator(); sub.type = "sine";
    sub.frequency.setValueAtTime(125, t); sub.frequency.exponentialRampToValueAtTime(26, t + 0.85);
    const sg = c.createGain(); sg.gain.setValueAtTime(1.0, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    sub.connect(sg).connect(master); sub.start(t); sub.stop(t + 1.15);
    const s = ruidoBuffer(2.4);
    const lp = c.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(110, t + 2.2);
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.95, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.35);
    s.connect(lp).connect(g).connect(master); s.start(t); s.stop(t + 2.4);
  } else if (id === "pancada") {
    // Pancada seca / soco / impacto pesado
    const o = c.createOscillator(); o.type = "sine";
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    const g = c.createGain(); g.gain.setValueAtTime(0.95, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.24);
    const s = ruidoBuffer(0.08);
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900;
    const sg = c.createGain(); sg.gain.setValueAtTime(0.6, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    s.connect(bp).connect(sg).connect(master); s.start(t); s.stop(t + 0.08);
  } else if (id === "magia-arcana") {
    // Brilho arcano cintilante ascendente
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const st = t + i * 0.05;
      const o = c.createOscillator(); o.type = "triangle"; o.frequency.value = f;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, st); g.gain.linearRampToValueAtTime(0.18, st + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0005, st + 0.75);
      o.connect(g).connect(master); o.start(st); o.stop(st + 0.8);
    });
  } else if (id === "magia-sombria") {
    // Necromancia / maldição grave descendente
    [311.13, 277.18, 220, 146.83].forEach((f, i) => {
      const st = t + i * 0.11;
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f;
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 780;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, st); g.gain.linearRampToValueAtTime(0.22, st + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0005, st + 1.0);
      o.connect(lp).connect(g).connect(master); o.start(st); o.stop(st + 1.05);
    });
  } else if (id === "escudo-magico") {
    // Ressonância cristalina de barreira/escudo arcano
    const o = c.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(780, t + 0.25);
    const g = c.createGain(); g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.95);
    const o2 = c.createOscillator(); o2.type = "triangle"; o2.frequency.value = 1046.5;
    const g2 = c.createGain(); g2.gain.setValueAtTime(0.18, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    o2.connect(g2).connect(master); o2.start(t); o2.stop(t + 0.75);
  } else if (id === "arco-flecha") {
    // Twang da corda + assobio rápido da flecha
    const s = ruidoBuffer(0.28);
    const bp = c.createBiquadFilter(); bp.type = "bandpass";
    bp.frequency.setValueAtTime(3400, t); bp.frequency.exponentialRampToValueAtTime(1100, t + 0.25);
    bp.Q.value = 6;
    const g = c.createGain(); g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    s.connect(bp).connect(g).connect(master); s.start(t); s.stop(t + 0.28);
  }
}
