"use client";
// Provedor Global de Áudio Real da Mesa (Web Audio API com Master Boost 180% e até 300%).
// - ZERO Howler.js, ZERO sons sintéticos/GameBoy.
// - Suporta pausar/parar one-shots individuais e reporta os ativos em tempo real.
// - Sincroniza volume master entre /som, SoundboardModal e o mini-player via CustomEvents.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { api, useEventos } from "../lib/cliente";
import {
  ajustarFaixaLoop,
  definirVolumeMaster,
  desbloquearMotor,
  idsLoopsAtivos,
  idsOneShotsAtivos,
  iniciarFaixaLoop,
  pararFaixaLoop,
  pararOneShot,
  pararTodasFaixas,
  pararTodosOneShots,
  tocarBufferOneShot,
} from "../lib/motor-audio";
import { useSessaoContext } from "./SessaoProvider";
import Icone from "./Icone";
import Modal from "./Modal";

const CHAVE_VOL = "som-vol-v3";
const VOL_PADRAO = 1.8; // 180% Boost com Limiter

export default function AudioProvider() {
  const { sessao } = useSessaoContext();
  const caminho = usePathname() || "/";
  const dentroDaFicha = /^\/fichas\/[^/]+/.test(caminho);

  const [estado, setEstado] = useState({ camadas: [], silenciado: false, corteSeco: false });
  const [desbloqueado, setDesbloqueado] = useState(false);
  const [volLocal, setVolLocal] = useState(VOL_PADRAO);
  const [mudoLocal, setMudoLocal] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);

  const desbloqRef = useRef(false);
  const volRef = useRef(VOL_PADRAO);
  const mudoRef = useRef(false);
  const tsTocadosRef = useRef(new Set());
  const urlsLoopsRef = useRef(new Map());
  volRef.current = volLocal;
  mudoRef.current = mudoLocal;
  desbloqRef.current = desbloqueado;

  useEffect(() => {
    try {
      const v = localStorage.getItem(CHAVE_VOL);
      const m = localStorage.getItem("som-mudo");
      if (v != null && Number.isFinite(Number(v))) {
        const clamped = Math.max(0, Math.min(3, Number(v)));
        setVolLocal(clamped);
        volRef.current = clamped;
      }
      if (m === "1") {
        setMudoLocal(true);
        mudoRef.current = true;
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_VOL, String(volLocal));
      localStorage.setItem("som-mudo", mudoLocal ? "1" : "0");
    } catch {}
    definirVolumeMaster(mudoLocal ? 0 : volLocal);
    window.dispatchEvent(new CustomEvent("mesa-som-volume-atual", { detail: { volume: volLocal, mudo: mudoLocal } }));
  }, [volLocal, mudoLocal]);

  const normalizarEstado = useCallback((d) => {
    if (!d) return { camadas: [], silenciado: false, corteSeco: false };
    if (Array.isArray(d.camadas)) {
      return {
        camadas: d.camadas.filter((c) => c?.url && !String(c.url).startsWith("synth:")),
        silenciado: !!d.silenciado,
        corteSeco: !!d.corteSeco,
      };
    }
    const porId = new Map((d.faixas || []).map((f) => [f.id, f]));
    const camadas = d.silenciado
      ? []
      : (d.camadasAtivas || [])
          .map((c) => {
            const f = porId.get(c.faixaId);
            if (!f?.url || String(f.url).startsWith("synth:")) return null;
            return { id: f.id, url: f.url, volume: Number(c.volume) || 0 };
          })
          .filter(Boolean);
    return { camadas, silenciado: !!d.silenciado, corteSeco: !!d.corteSeco };
  }, []);

  const aplicarEstado = useCallback((est, fadeMs = 1500) => {
    const tocando = !est.silenciado && est.camadas.length > 0;
    window.dispatchEvent(new CustomEvent("mesa-som-status", { detail: { tocando } }));

    if (!desbloqRef.current) return;
    definirVolumeMaster(mudoRef.current ? 0 : volRef.current);

    const msFade = est.corteSeco ? 0 : fadeMs;
    if (est.silenciado || est.camadas.length === 0) {
      pararTodasFaixas(msFade);
      if (est.silenciado) pararTodosOneShots();
      urlsLoopsRef.current.clear();
      return;
    }

    const ativas = new Map(est.camadas.map((c) => [c.id, c]));
    for (const id of idsLoopsAtivos()) {
      if (!ativas.has(id)) {
        pararFaixaLoop(id, msFade);
        urlsLoopsRef.current.delete(id);
      }
    }

    for (const [id, c] of ativas.entries()) {
      const vol = Math.max(0, Math.min(1.2, Number(c.volume) || 0.75));
      if (urlsLoopsRef.current.get(id) === c.url) {
        ajustarFaixaLoop(id, vol, 400);
      } else {
        urlsLoopsRef.current.set(id, c.url);
        iniciarFaixaLoop(id, c.url, vol, fadeMs);
      }
    }
  }, []);

  const desbloquearSilencioso = useCallback(() => {
    desbloquearMotor();
    definirVolumeMaster(mudoRef.current ? 0 : volRef.current);
    setDesbloqueado(true);
    desbloqRef.current = true;
  }, []);

  useEffect(() => {
    const abrir = () => setModalAberto(true);
    const onDesbloquear = () => {
      desbloquearSilencioso();
      aplicarEstado(estado, 800);
    };
    const onVolume = (e) => {
      const { volume, mudo } = e.detail || {};
      if (volume !== undefined && Number.isFinite(Number(volume))) {
        setVolLocal(Math.max(0, Math.min(3, Number(volume))));
      }
      if (mudo !== undefined) setMudoLocal(!!mudo);
    };
    const onAplicarLocal = (e) => {
      const norm = normalizarEstado(e.detail);
      desbloquearSilencioso();
      setEstado(norm);
      aplicarEstado(norm, e.detail?.corteSeco ? 0 : 900);
    };
    const onLocalShot = (e) => {
      const { id, url, volume = 1.0, ts } = e.detail || {};
      if (!url || String(url).startsWith("synth:")) return;
      desbloquearSilencioso();
      if (ts) {
        tsTocadosRef.current.add(ts);
        setTimeout(() => tsTocadosRef.current.delete(ts), 15000);
      }
      if (!mudoRef.current) {
        tocarBufferOneShot(url, volume, id || url);
      }
    };
    const onPararShot = (e) => {
      const { id } = e.detail || {};
      if (id) pararOneShot(id);
      else pararTodosOneShots();
    };
    const onPedirShot = () => {
      window.dispatchEvent(new CustomEvent("mesa-som-oneshot-estado", { detail: { ativos: idsOneShotsAtivos() } }));
    };
    const onPedirVol = () => {
      window.dispatchEvent(new CustomEvent("mesa-som-volume-atual", { detail: { volume: volRef.current, mudo: mudoRef.current } }));
    };

    window.addEventListener("abrir-mini-player", abrir);
    window.addEventListener("mesa-som-desbloquear", onDesbloquear);
    window.addEventListener("mesa-som-volume", onVolume);
    window.addEventListener("mesa-som-pedir-volume", onPedirVol);
    window.addEventListener("mesa-som-aplicar-local", onAplicarLocal);
    window.addEventListener("mesa-som-oneshot-local", onLocalShot);
    window.addEventListener("mesa-som-oneshot-parar", onPararShot);
    window.addEventListener("mesa-som-pedir-oneshots", onPedirShot);
    return () => {
      window.removeEventListener("abrir-mini-player", abrir);
      window.removeEventListener("mesa-som-desbloquear", onDesbloquear);
      window.removeEventListener("mesa-som-volume", onVolume);
      window.removeEventListener("mesa-som-pedir-volume", onPedirVol);
      window.removeEventListener("mesa-som-aplicar-local", onAplicarLocal);
      window.removeEventListener("mesa-som-oneshot-local", onLocalShot);
      window.removeEventListener("mesa-som-oneshot-parar", onPararShot);
      window.removeEventListener("mesa-som-pedir-oneshots", onPedirShot);
    };
  }, [estado, normalizarEstado, aplicarEstado, desbloquearSilencioso]);

  const carregar = useCallback(
    async (fadeMs = 1200) => {
      if (!sessao) return;
      try {
        const d = await api("/api/som");
        const norm = normalizarEstado(d);
        setEstado(norm);
        aplicarEstado(norm, fadeMs);
      } catch {}
    },
    [sessao, normalizarEstado, aplicarEstado]
  );

  useEffect(() => {
    carregar(800);
  }, [carregar]);

  useEffect(() => {
    if (!caminho.startsWith("/som") || desbloqueado) return;
    const unlock = () => {
      desbloquearSilencioso();
      carregar(600);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, [caminho, desbloqueado, desbloquearSilencioso, carregar]);

  useEventos(
    (ev) => {
      if (ev.tipo === "som_mudou" || ev.tipo === "reconectado") {
        carregar(1200);
      } else if (ev.tipo === "som_efeito") {
        if (!desbloqRef.current || mudoRef.current) return;
        if (ev.ts && tsTocadosRef.current.has(ev.ts)) return;
        if (ev.ts && Date.now() - ev.ts > 8000) return;
        if (!ev.url || String(ev.url).startsWith("synth:")) return;
        tocarBufferOneShot(ev.url, ev.volume ?? 1.0, ev.id || ev.url);
      }
    },
    !!sessao
  );

  useEffect(() => {
    return () => {
      pararTodasFaixas(0);
      pararTodosOneShots();
      urlsLoopsRef.current.clear();
    };
  }, []);

  function desbloquearAudio() {
    desbloquearSilencioso();
    aplicarEstado(estado, 900);
  }

  if (!sessao) return null;
  const temSomAtivo = !estado.silenciado && estado.camadas.length > 0;
  const pct = Math.round(volLocal * 100);

  return (
    <>
      {!desbloqueado && temSomAtivo && !dentroDaFicha && !caminho.startsWith("/som") && (
        <button type="button" className="btn-entrar-nevoa" onClick={desbloquearAudio}>
          <Icone nome="ondas" tamanho={18} /> Ativar Som da Mesa
        </button>
      )}

      <Modal aberto={modalAberto} titulo="Som da Mesa" aoFechar={() => setModalAberto(false)}>
        {!desbloqueado ? (
          <div style={{ textAlign: "center", padding: ".8rem 0" }}>
            <p className="suave">Toque abaixo para liberar o áudio neste aparelho.</p>
            <button type="button" className="botao" onClick={() => { desbloquearAudio(); setModalAberto(false); }}>
              <Icone nome="ondas" tamanho={18} /> Ativar Som
            </button>
          </div>
        ) : (
          <div className="controle-som-local">
            <div className="linha esquerda" style={{ marginTop: 0 }}>
              <button type="button" className={`botao ${mudoLocal ? "perigo" : "sec"}`} onClick={() => setMudoLocal((m) => !m)}>
                <Icone nome={mudoLocal ? "mudo" : "volume"} tamanho={18} /> {mudoLocal ? "Mutado neste aparelho" : "Mutar neste aparelho"}
              </button>
            </div>
            <label className="rotulo" style={{ marginTop: ".8rem" }}>
              <span>Volume Master: {pct}%</span>
              <input
                type="range"
                min="0"
                max="3"
                step="0.05"
                className="som-fader"
                style={{ "--vol": `${Math.round((volLocal / 3) * 100)}%` }}
                value={volLocal}
                onChange={(e) => setVolLocal(Number(e.target.value))}
              />
            </label>
            <p className="suave-min" style={{ marginTop: ".5rem" }}>
              {temSomAtivo ? `${estado.camadas.length} camada(s) tocando agora.` : "Nenhuma trilha tocando no momento."}
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
