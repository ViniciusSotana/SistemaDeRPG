"use client";
// Resumo das magias do personagem dentro da ficha, com atalho para o grimório.
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../lib/cliente";

export default function MagiasDaFicha({ ficha }) {
  const conhecidas = ficha.magiasConhecidas || [];
  const preparadas = ficha.magiasPreparadas || [];
  const [nomes, setNomes] = useState({});
  const temAlguma = conhecidas.length + preparadas.length > 0;

  useEffect(() => {
    if (!temAlguma) return;
    api("/api/magias").then((l) => setNomes(Object.fromEntries(l.map((m) => [m.id, m])))).catch(() => {});
  }, [temAlguma]);

  const porNivel = (ids) => ids.map((id) => nomes[id]).filter(Boolean).sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, "pt-BR"));
  const truques = porNivel(conhecidas).filter((m) => m.nivel === 0);
  const prep = porNivel(preparadas);
  const soConhecidas = porNivel(conhecidas).filter((m) => m.nivel > 0 && !preparadas.includes(m.id));

  return (
    <div className="magias-ficha largo">
      <div className="linha esquerda">
        <strong>✨ Magias</strong>
        <span className="suave-min">{conhecidas.length} conhecidas · {preparadas.length} preparadas</span>
        <span className="espaco" />
        <Link className="botao sec" href={`/magias?personagem=${ficha.id}`}>Abrir grimório</Link>
      </div>
      {[["Truques", truques], ["Preparadas", prep], ["Conhecidas (não preparadas)", soConhecidas]].map(([titulo, l]) => l.length > 0 && (
        <div key={titulo} className="grupo-magias">
          <span className="suave-min">{titulo}</span>
          <div className="chips pequenos">
            {l.map((m) => <span key={m.id} className="chip" title={m.resumo}>{m.nivel > 0 ? `${m.nivel}º · ` : ""}{m.nome}</span>)}
          </div>
        </div>
      ))}
    </div>
  );
}
