"use client";
import { useState } from "react";
import Modal from "../Modal";
import Icone from "../Icone";

const PRESETS = [1, 5, 10, 15, 20];

export default function SheetVida({ aberto, f, aoFechar, aoAplicar }) {
  const [valor, setValor] = useState("");
  const pvAtual = Math.max(0, Number(f.pvAtual) || 0);
  const pvMax = Math.max(1, Number(f.pvMax) || 1);
  const pvTemp = Math.max(0, Number(f.pvTemp) || 0);

  const aplicar = (tipo) => {
    const n = Math.max(0, Math.floor(Number(valor) || 0));
    if (!n) return;
    aoAplicar(tipo, n);
    setValor("");
    aoFechar();
  };

  return (
    <Modal aberto={aberto} titulo="Pontos de Vida" aoFechar={aoFechar}>
      <div className="sheet-vida-resumo">
        <div><small>PV</small><strong>{pvAtual} / {pvMax}</strong></div>
        <div><small>PV Temp</small><strong style={{ color: "var(--magia)" }}>{pvTemp}</strong></div>
      </div>

      <input
        type="number"
        inputMode="numeric"
        min="0"
        autoFocus
        className="campo input-vida"
        placeholder="0"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && aplicar("dano")}
      />

      <div className="presets-vida">
        {PRESETS.map((p) => (
          <button key={p} type="button" className="chip" onClick={() => setValor(String(p))}>{p}</button>
        ))}
      </div>

      <div className="acoes-vida">
        <button type="button" className="botao perigo" onClick={() => aplicar("dano")}>
          <Icone nome="combate" tamanho={16} /> Dano
        </button>
        <button type="button" className="botao" onClick={() => aplicar("cura")}>
          <Icone nome="pv" tamanho={16} /> Cura
        </button>
        <button type="button" className="botao sec" onClick={() => aplicar("temp")}>
          <Icone nome="pvTemp" tamanho={16} /> Temp
        </button>
      </div>
      {f.concentracao && (
        <p className="suave-min" style={{ marginTop: ".6rem", textAlign: "center" }}>
          <Icone nome="concentracao" tamanho={13} /> Concentrando em <b>{f.concentracao}</b> — dano pede teste de CON.
        </p>
      )}
    </Modal>
  );
}
