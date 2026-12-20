"use client";
// Escudo do Mestre (referência rápida D&D 5e — 100% sem spoilers).
import { useState } from "react";
import Modal from "./Modal";
import { CONDICOES, EXAUSTAO } from "../lib/dnd";

const CDS = [
  ["Muito fácil", "5"], ["Fácil", "10"], ["Média", "15"],
  ["Difícil", "20"], ["Muito difícil", "25"], ["Quase impossível", "30"],
];

export default function EscudoMestreModal({ aberto, aoFechar }) {
  const [aba, setAba] = useState("regras");

  return (
    <Modal aberto={aberto} titulo="Escudo do Mestre — D&D 5e" aoFechar={aoFechar} grande>
      <div className="abas" style={{ marginBottom: ".7rem" }}>
        <button type="button" className={`aba ${aba === "regras" ? "ativa" : ""}`} onClick={() => setAba("regras")}>Regras Rápidas</button>
        <button type="button" className={`aba ${aba === "cond" ? "ativa" : ""}`} onClick={() => setAba("cond")}>14 Condições</button>
        <button type="button" className={`aba ${aba === "exaust" ? "ativa" : ""}`} onClick={() => setAba("exaust")}>Exaustão</button>
      </div>

      {aba === "regras" && (
        <div className="escudo-grid">
          <div className="secao" style={{ marginBottom: 0 }}>
            <h3>Dificuldades (CD)</h3>
            <ul className="checklist">{CDS.map(([n, v]) => <li key={n} style={{ justifyContent: "space-between" }}><span>{n}</span><b>CD {v}</b></li>)}</ul>
          </div>
          <div className="secao" style={{ marginBottom: 0 }}>
            <h3>Cobertura</h3>
            <ul className="checklist">
              <li><b>Meia cobertura:</b> +2 CA e +2 res. DES</li>
              <li><b>Três quartos:</b> +5 CA e +5 res. DES</li>
              <li><b>Total:</b> não pode ser alvo direto</li>
            </ul>
            <h3 style={{ marginTop: ".8rem" }}>Combate &amp; Queda</h3>
            <ul className="checklist">
              <li><b>Queda:</b> 1d6 concussão a cada 3 m (máx. 20d6)</li>
              <li><b>Concentração:</b> CON CD máx(10, dano ÷ 2)</li>
              <li><b>Levantar de Caído:</b> metade do deslocamento</li>
            </ul>
          </div>
          <div className="secao largo" style={{ marginBottom: 0 }}>
            <h3>Luz &amp; Visão</h3>
            <ul className="checklist">
              <li><b>Meia-luz (levemente obscurecido):</b> desvantagem em Percepção (visão).</li>
              <li><b>Escuridão (muito obscurecido):</b> age como <i>Cego</i> ao olhar para a área.</li>
              <li><b>Visão no Escuro:</b> trata escuridão como meia-luz (preto e branco) e meia-luz como luz plena.</li>
            </ul>
          </div>
        </div>
      )}

      {aba === "cond" && (
        <div className="condicoes-ativas" style={{ marginTop: 0 }}>
          {CONDICOES.map((c) => (
            <div key={c.id} className="condicao" style={{ borderColor: "var(--borda)" }}>
              <strong>{c.nome}</strong>
              <ul>{c.efeitos.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </div>
          ))}
        </div>
      )}

      {aba === "exaust" && (
        <ul className="checklist">
          {EXAUSTAO.map((e, i) => <li key={i} className="condicao" style={{ borderColor: "var(--borda)", marginBottom: ".35rem" }}><b>Nível {i}:</b> {e}</li>)}
        </ul>
      )}
    </Modal>
  );
}
