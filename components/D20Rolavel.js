"use client";
// O d20 grande da página inicial: clique para rolar (só na sua tela).
import { useRef, useState } from "react";
import Dado from "./Dado";

export default function D20Rolavel({ tamanho = 150 }) {
  const [valor, setValor] = useState(20);
  const [rolando, setRolando] = useState(false);
  const [jaRolou, setJaRolou] = useState(false);
  const t = useRef(null);

  function rolar() {
    clearTimeout(t.current);
    setRolando(true);
    t.current = setTimeout(() => {
      setValor(1 + Math.floor(Math.random() * 20));
      setRolando(false);
      setJaRolou(true);
    }, 650);
  }

  const pronto = jaRolou && !rolando;
  const classe = pronto && valor === 20 ? "critico" : pronto && valor === 1 ? "desastre" : "";
  return (
    <button className={`d20-rolavel ${classe}`} onClick={rolar} aria-label="Rolar um d20" title="Rolar um d20">
      <Dado tamanho={tamanho} valor={rolando ? "" : valor} rolando={rolando} />
      <span className="legenda-dado" aria-live="polite">
        {rolando ? "Rolando…" : !jaRolou ? "Toque para rolar" : valor === 20 ? "Acerto crítico!" : valor === 1 ? "Falha crítica…" : `Você tirou ${valor}`}
      </span>
    </button>
  );
}
