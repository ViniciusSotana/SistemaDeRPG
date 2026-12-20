"use client";
// Botão rápido flutuante e 100% arrastável (salva posição em localStorage).
// Dá acesso instantâneo em qualquer tela (inclusive dentro da ficha!) a:
// Dados/Log, Som da Mesa, Wiki de Conhecimento, Anotações, Mapa e Combate.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSessaoContext } from "./SessaoProvider";
import { abrirLogRolagens } from "./LogRolagens";
import { abrirSoundboard } from "./SoundboardModal";
import Icone from "./Icone";
import Modal from "./Modal";

export default function BotaoFlutuante() {
  const { sessao } = useSessaoContext();
  const [aberto, setAberto] = useState(false);
  const [pos, setPos] = useState(null); // { x, y } em px da janela
  const [somAtivo, setSomAtivo] = useState(false);
  const dragRef = useRef(null);

  useEffect(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem("fab-pos") || "null");
      if (salvo && typeof salvo.x === "number" && typeof salvo.y === "number") {
        setPos({
          x: Math.max(8, Math.min(window.innerWidth - 62, salvo.x)),
          y: Math.max(8, Math.min(window.innerHeight - 62, salvo.y)),
        });
      }
    } catch {}
    const onSom = (e) => setSomAtivo(!!e.detail?.tocando);
    window.addEventListener("mesa-som-status", onSom);
    return () => window.removeEventListener("mesa-som-status", onSom);
  }, []);

  if (!sessao) return null;

  function onPointerDown(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      ox: e.clientX - rect.left,
      oy: e.clientY - rect.top,
      moveu: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moveu && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) {
      d.moveu = true;
    }
    if (!d.moveu) return;
    const x = Math.max(8, Math.min(window.innerWidth - 60, e.clientX - d.ox));
    const y = Math.max(8, Math.min(window.innerHeight - 60, e.clientY - d.oy));
    setPos({ x, y });
  }

  function onPointerUp(e) {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    if (d.moveu && pos) {
      try { localStorage.setItem("fab-pos", JSON.stringify(pos)); } catch {}
    } else if (!d.moveu) {
      setAberto(true);
    }
  }

  const estilo = pos
    ? { left: `${pos.x}px`, top: `${pos.y}px`, bottom: "auto", right: "auto" }
    : undefined;

  return (
    <>
      <button
        type="button"
        className={`fab-mesa ${somAtivo ? "is-som" : ""}`}
        style={estilo}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        aria-label="Atalhos rápidos da mesa (arraste para mover)"
        title="Toque para abrir · Arraste para mover"
      >
        <Icone nome="dado" tamanho={24} />
        {somAtivo && <i className="fab-ponto-som" aria-hidden="true" />}
      </button>

      <Modal aberto={aberto} titulo="Atalhos Rápidos" aoFechar={() => setAberto(false)}>
        <div className="mais-grade">
          <button
            type="button"
            className="mais-item"
            style={{ width: "100%", textAlign: "left", cursor: "pointer", font: "inherit" }}
            onClick={() => { setAberto(false); abrirLogRolagens(); }}
          >
            <Icone nome="dado" tamanho={20} />
            <span>Dados &amp; Log</span>
          </button>
          <button
            type="button"
            className="mais-item"
            style={{ width: "100%", textAlign: "left", cursor: "pointer", font: "inherit" }}
            onClick={() => { setAberto(false); window.dispatchEvent(new CustomEvent("abrir-mini-player")); }}
          >
            <Icone nome={somAtivo ? "ondas" : "som"} tamanho={20} />
            <span>Som da Mesa</span>
          </button>
          <Link href="/wiki" className="mais-item" onClick={() => setAberto(false)}>
            <Icone nome="diario" tamanho={20} />
            <span>Wiki da Mesa</span>
          </Link>
          <Link href="/anotacoes" className="mais-item" onClick={() => setAberto(false)}>
            <Icone nome="pena" tamanho={20} />
            <span>Anotações</span>
          </Link>
          <Link href="/mapa" className="mais-item" onClick={() => setAberto(false)}>
            <Icone nome="mapa" tamanho={20} />
            <span>Mapa</span>
          </Link>
          <Link href={sessao.mestre ? "/iniciativa" : "/combate"} className="mais-item" onClick={() => setAberto(false)}>
            <Icone nome="combate" tamanho={20} />
            <span>{sessao.mestre ? "Iniciativa" : "Combate"}</span>
          </Link>
          <Link href="/fichas" className="mais-item" onClick={() => setAberto(false)}>
            <Icone nome="ficha" tamanho={20} />
            <span>Fichas</span>
          </Link>
          {sessao.mestre && (
            <>
              <button
                type="button"
                className="mais-item"
                style={{ width: "100%", textAlign: "left", cursor: "pointer", font: "inherit" }}
                onClick={() => { setAberto(false); abrirSoundboard(); }}
              >
                <Icone nome="iniciativa" tamanho={20} />
                <span>Soundboard (Alt+S)</span>
              </button>
              <Link href="/som" className="mais-item" onClick={() => setAberto(false)}>
                <Icone nome="som" tamanho={20} />
                <span>Console de Som</span>
              </Link>
            </>
          )}
        </div>
        <p className="suave-min" style={{ marginTop: ".75rem", textAlign: "center" }}>
          Dica: segure e arraste o botão de dados para qualquer canto da tela.
        </p>
      </Modal>
    </>
  );
}
