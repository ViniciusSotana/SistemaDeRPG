"use client";
// Modal acessível unificado: fecha com Esc, trava scroll do fundo,
// role="dialog" / aria-modal e vira bottom-sheet no mobile.
import { useEffect, useId } from "react";
import Icone from "./Icone";

export default function Modal({ aberto = true, titulo, aoFechar, grande = false, children, rodape, className = "" }) {
  const idTitulo = useId();

  useEffect(() => {
    if (!aberto) return;
    const esc = (e) => { if (e.key === "Escape") aoFechar?.(); };
    const overflowAntigo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = overflowAntigo;
      document.removeEventListener("keydown", esc);
    };
  }, [aberto, aoFechar]);

  if (!aberto) return null;
  return (
    <div className="fundo" onClick={() => aoFechar?.()} role="presentation">
      <div
        className={`caixa modal-sheet ${grande ? "grande" : ""} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo ? idTitulo : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="sheet-alca" aria-hidden="true" />
        {(titulo || aoFechar) && (
          <div className="sheet-topo">
            {titulo && <h2 id={idTitulo}>{titulo}</h2>}
            {aoFechar && (
              <button type="button" className="sheet-fechar" onClick={aoFechar} aria-label="Fechar">
                <Icone nome="fechar" tamanho={20} />
              </button>
            )}
          </div>
        )}
        <div className="sheet-corpo">{children}</div>
        {rodape && <div className="linha sheet-rodape">{rodape}</div>}
      </div>
    </div>
  );
}
