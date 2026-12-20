"use client";
import { useState } from "react";
import Modal from "../Modal";
import Icone from "../Icone";
import { nomeNivel } from "../../lib/dnd";

export default function SheetMagia({
  magia,
  conhecida,
  preparada,
  podeEditar,
  espacos,
  aoFechar,
  aoAlternarConhecida,
  aoAlternarPreparada,
  aoConjurar,
  aoRemoverCustom,
}) {
  const [escolhendoCirculo, setEscolhendoCirculo] = useState(false);
  if (!magia) return null;

  const nivel = Number(magia.nivel) || 0;
  const circulosDisponiveis = Object.entries(espacos || {})
    .map(([c, e]) => ({ circulo: Number(c), livres: Math.max(0, (Number(e.max) || 0) - (Number(e.gastos) || 0)), max: Number(e.max) || 0 }))
    .filter((x) => x.circulo >= nivel && x.max > 0)
    .sort((a, b) => a.circulo - b.circulo);

  const acionarConjurar = () => {
    if (nivel === 0) {
      aoConjurar(magia, 0, false);
      aoFechar();
      return;
    }
    setEscolhendoCirculo(true);
  };

  return (
    <Modal
      aberto={!!magia}
      titulo={magia.nome}
      aoFechar={() => { setEscolhendoCirculo(false); aoFechar(); }}
      grande
      rodape={
        podeEditar && (
          <>
            {magia.localCustom && (
              <button type="button" className="botao perigo mini" onClick={() => { aoRemoverCustom(magia.id); aoFechar(); }}>
                <Icone nome="apagar" tamanho={14} /> Apagar
              </button>
            )}
            <span className="espaco" />
            <button type="button" className="botao" onClick={acionarConjurar}>
              <Icone nome="magia" tamanho={16} /> Conjurar
            </button>
          </>
        )
      }
    >
      <p className="suave" style={{ marginTop: "-.4rem" }}>
        {nomeNivel(nivel)} · {magia.escola}
        {magia.concentracao ? " · Concentração" : ""}
        {magia.ritual ? " · Ritual" : ""}
      </p>

      {podeEditar && (
        <div className="chips" style={{ margin: ".7rem 0" }}>
          <button type="button" className={`chip ${conhecida ? "ativo" : ""}`} onClick={() => aoAlternarConhecida(magia.id)}>
            {conhecida ? "✓ Conhecida" : "+ Conhecida"}
          </button>
          {nivel > 0 && (
            <button type="button" className={`chip ${preparada ? "ativo" : ""}`} onClick={() => aoAlternarPreparada(magia.id)}>
              {preparada ? "★ Preparada" : "Preparar"}
            </button>
          )}
        </div>
      )}

      {escolhendoCirculo && (
        <div className="sheet-conjurar-box">
          <strong>Escolha o círculo para conjurar:</strong>
          <div className="chips" style={{ marginTop: ".45rem" }}>
            {circulosDisponiveis.map((c) => (
              <button
                key={c.circulo}
                type="button"
                className="botao mini"
                disabled={c.livres <= 0}
                onClick={() => {
                  aoConjurar(magia, c.circulo, false);
                  setEscolhendoCirculo(false);
                  aoFechar();
                }}
              >
                {c.circulo}º ({c.livres}/{c.max}) {c.circulo > nivel ? "↑" : ""}
              </button>
            ))}
            {magia.ritual && (
              <button
                type="button"
                className="botao sec mini"
                onClick={() => {
                  aoConjurar(magia, 0, true);
                  setEscolhendoCirculo(false);
                  aoFechar();
                }}
              >
                Ritual (0 espaço)
              </button>
            )}
          </div>
          {circulosDisponiveis.length === 0 && !magia.ritual && (
            <p className="suave-min" style={{ marginTop: ".4rem" }}>Nenhum espaço configurado para {nivel}º círculo ou acima.</p>
          )}
        </div>
      )}

      <div className="ficha-magia">
        <div className="leitura"><small className="suave">Tempo</small><p>{magia.tempo || "—"}</p></div>
        <div className="leitura"><small className="suave">Alcance</small><p>{magia.alcance || "—"}</p></div>
        <div className="leitura"><small className="suave">Componentes</small><p>{magia.componentes || "—"}{magia.material ? ` (${magia.material})` : ""}</p></div>
        <div className="leitura"><small className="suave">Duração</small><p>{magia.duracao || "—"}</p></div>
        {magia.resistencia && <div className="leitura"><small className="suave">Resistência</small><p>{magia.resistencia}</p></div>}
        {magia.ataque && <div className="leitura"><small className="suave">Ataque</small><p>{magia.ataque}</p></div>}
      </div>

      {magia.resumo && <p>{magia.resumo}</p>}
      {magia.escala?.length > 0 && magia.escala.map((e, i) => <p key={i} className="escala">{e}</p>)}
      {magia.niveisSuperiores?.length > 0 && (
        <div className="escala"><strong>Em níveis superiores:</strong> {magia.niveisSuperiores.join(" ")}</div>
      )}
      {magia.texto?.length > 0 && (
        <details className="texto-original">
          <summary>Texto completo (EN)</summary>
          {magia.texto.map((t, i) => <p key={i}>{t}</p>)}
        </details>
      )}
    </Modal>
  );
}
