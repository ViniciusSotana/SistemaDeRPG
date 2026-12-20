"use client";
import Icone from "../Icone";

export default function SheetRolagem({ rolagem, aoFechar, aoRolarDano, aoEnviarIniciativa, aoPerderConc }) {
  if (!rolagem) return null;
  const { titulo, total, detalhe, critico, desastre, modo, avisos, danoFormula, tipo, iniciativaValor, concentracaoCd } = rolagem;

  return (
    <div
      className={`sheet-rolagem ${critico ? "brilho-critico" : desastre ? "brilho-falha" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="sheet-rolagem-topo">
        <span>{titulo}</span>
        <button type="button" className="aviso-fechar" onClick={aoFechar} aria-label="Fechar resultado">
          <Icone nome="fechar" tamanho={18} />
        </button>
      </div>
      <div className="sheet-rolagem-corpo">
        <b className={`rolagem-num ${critico ? "critico" : desastre ? "falha" : ""}`}>{total}</b>
        <div className="sheet-rolagem-meta">
          <small>{detalhe}</small>
          {modo === "vantagem" && <span className="etiqueta" style={{ color: "var(--sucesso)", borderColor: "var(--sucesso)" }}>Vantagem</span>}
          {modo === "desvantagem" && <span className="etiqueta" style={{ color: "var(--perigo)", borderColor: "var(--perigo)" }}>Desvantagem</span>}
          {critico && <span className="etiqueta" style={{ color: "var(--critico)", borderColor: "var(--critico)" }}>Acerto Crítico!</span>}
          {desastre && <span className="etiqueta" style={{ color: "var(--perigo)", borderColor: "var(--perigo)" }}>Falha Crítica!</span>}
        </div>
      </div>

      {avisos?.length > 0 && (
        <div className="rolagem-avisos">
          {avisos.map((a, i) => <small key={i}><Icone nome="alerta" tamanho={12} /> {a}</small>)}
        </div>
      )}

      {(danoFormula || tipo === "iniciativa" || (concentracaoCd && total < concentracaoCd)) && (
        <div className="sheet-rolagem-acoes">
          {danoFormula && (
            <button
              type="button"
              className={`botao ${critico ? "brilho-critico" : ""}`}
              onClick={() => aoRolarDano(titulo, danoFormula, !!critico)}
            >
              <Icone nome="evocacao" tamanho={16} /> {critico ? `Dano CRÍTICO (${danoFormula})` : `Rolar Dano (${danoFormula})`}
            </button>
          )}
          {tipo === "iniciativa" && (
            <button type="button" className="botao" onClick={() => aoEnviarIniciativa(iniciativaValor)}>
              <Icone nome="combate" tamanho={16} /> Enviar pro Combate
            </button>
          )}
          {concentracaoCd && total < concentracaoCd && (
            <button type="button" className="botao perigo" onClick={aoPerderConc}>
              <Icone nome="concentracao" tamanho={16} /> Falhou (CD {concentracaoCd}) — Encerrar
            </button>
          )}
        </div>
      )}
    </div>
  );
}
