"use client";
import Link from "next/link";
import Icone from "../Icone";
import { bonusProficiencia, comSinal, modificador } from "../../lib/cliente";

export default function CabecalhoCombate({
  f,
  podeEditar,
  salvoEstado,
  aoAbrirVida,
  aoRolarIniciativa,
  aoAbrirCondicoes,
  aoAbrirMenu,
  aoLimparConc,
  modoDados = "fisico",
  aoAlternarModoDados,
}) {
  const pvMax = Math.max(1, Number(f.pvMax) || 1);
  const pvAtual = Math.max(0, Number(f.pvAtual) || 0);
  const pvTemp = Math.max(0, Number(f.pvTemp) || 0);
  const pct = Math.min(100, Math.round((pvAtual / pvMax) * 100));
  const emZero = f.pvAtual !== "" && f.pvAtual != null && Number(f.pvAtual) <= 0;
  const bonusIni = modificador(f.atributos?.des) + (Number(f.iniciativaBonus) || 0);
  const qtdCond = (f.condicoes?.length || 0) + (Number(f.exaustao) > 0 ? 1 : 0);
  const buffs = f.buffs || [];

  return (
    <header className="ficha-hud">
      <div className="ficha-hud-linha1">
        <Link href="/fichas" className="hud-btn-icon" aria-label="Voltar para fichas">
          <Icone nome="voltar" tamanho={20} />
        </Link>
        <div className="ficha-hud-titulo">
          <strong>{f.nome || "Personagem"}</strong>
          <small>
            {[f.classe, f.subclasse, f.nivel ? `Nv ${f.nivel}` : ""].filter(Boolean).join(" · ") || "Sem classe"}
          </small>
        </div>
        <span
          className={`hud-sync ${salvoEstado === "salvando" ? "is-salvando" : salvoEstado === "erro" ? "is-erro" : ""}`}
          title={salvoEstado === "salvando" ? "Salvando…" : salvoEstado === "erro" ? "Erro ao salvar" : "Sincronizado"}
        >
          {salvoEstado === "salvando" ? "…" : salvoEstado === "erro" ? "!" : "✓"}
        </span>
        <button type="button" className="hud-btn-icon" onClick={aoAbrirMenu} aria-label="Opções da ficha">
          <Icone nome="menu" tamanho={18} />
        </button>
      </div>

      <div className="ficha-hud-blocos">
        <button
          type="button"
          className={`hud-bloco hud-pv ${emZero ? "is-morte" : pct <= 30 ? "is-baixo" : ""}`}
          onClick={aoAbrirVida}
          disabled={!podeEditar && !emZero}
        >
          {!emZero && <span className="hud-pv-barra" style={{ width: `${pct}%` }} />}
          <span className="hud-bloco-rotulo">
            <Icone nome={emZero ? "morte" : "pv"} tamanho={13} /> {emZero ? "Morte" : "PV"}
          </span>
          <strong className="hud-bloco-valor">
            {emZero
              ? `${f.mortes?.sucessos || 0}/3 ✓ · ${f.mortes?.falhas || 0}/3 ✕`
              : <>{pvAtual}<small>/{pvMax}</small>{pvTemp > 0 && <em className="hud-temp">+{pvTemp}</em>}</>}
          </strong>
        </button>

        <div className="hud-bloco">
          <span className="hud-bloco-rotulo"><Icone nome="ca" tamanho={13} /> CA</span>
          <strong className="hud-bloco-valor">{f.ca ?? 10}</strong>
        </div>

        <button type="button" className="hud-bloco clicavel" onClick={aoRolarIniciativa}>
          <span className="hud-bloco-rotulo"><Icone nome="iniciativa" tamanho={13} /> Inic</span>
          <strong className="hud-bloco-valor">{comSinal(bonusIni)}</strong>
        </button>

        <button type="button" className={`hud-bloco clicavel ${qtdCond > 0 ? "is-cond" : ""}`} onClick={aoAbrirCondicoes}>
          <span className="hud-bloco-rotulo">
            <Icone nome={qtdCond > 0 ? "alerta" : "deslocamento"} tamanho={13} /> {qtdCond > 0 ? "Cond." : "Desl."}
          </span>
          <strong className="hud-bloco-valor">{qtdCond > 0 ? qtdCond : (f.deslocamento || "9 m")}</strong>
        </button>
      </div>

      <div className="hud-atributos" aria-label="Atributos principais sempre visíveis">
        {["for", "des", "con", "int", "sab", "car"].map((id) => (
          <div className="hud-atributo" key={id}>
            <span>{id.toUpperCase()}</span>
            <strong>{comSinal(modificador(f.atributos?.[id]))}</strong>
          </div>
        ))}
      </div>
      <div className="hud-resumo-secundario">
        <span>Prof. <b>{comSinal(bonusProficiencia(f.nivel))}</b></span>
        <span>Desl. <b>{f.deslocamento || "9 m"}</b></span>
        <span>Percepção <b>{10 + modificador(f.atributos?.sab) + bonusProficiencia(f.nivel) * (Number(f.pericias?.percepcao) || 0)}</b></span>
        <button type="button" className={`hud-modo-dados ${modoDados === "fisico" ? "ativo" : ""}`} onClick={aoAlternarModoDados} title="Alternar entre dados físicos e rolagem digital">
          <Icone nome="dado" tamanho={13}/>{modoDados === "fisico" ? "Dado na mesa" : "Dado digital"}
        </button>
      </div>
      {f.ataques?.length > 0 && (() => {
        const principal = f.ataques.find((a) => a.principal) || f.ataques[0];
        return <div className="hud-ataque-principal" aria-label="Ataque principal">
          <span><Icone nome="combate" tamanho={14}/> {principal.nome || "Ataque principal"}</span>
          <b>{principal.bonus === "" || principal.bonus == null ? "Bônus não definido" : `${comSinal(Number(principal.bonus) || 0)} para acertar`}</b>
          {principal.dano && <small>{principal.dano}{principal.tipoDano ? ` · ${principal.tipoDano}` : ""}</small>}
        </div>;
      })()}

      {(f.concentracao || buffs.length > 0) && (
        <div className="ficha-hud-pills">
          {f.concentracao && (
            <span className="hud-pill is-conc">
              <Icone nome="concentracao" tamanho={13} /> <b>{f.concentracao}</b>
              {podeEditar && (
                <button type="button" className="conc-fechar" onClick={aoLimparConc} aria-label="Encerrar concentração">
                  <Icone nome="fechar" tamanho={13} />
                </button>
              )}
            </span>
          )}
          {buffs.slice(0, 4).map((b) => (
            <span key={b.id} className={`hud-pill ${b.tipo === "aura" ? "is-aura" : "is-buff"}`}>
              <Icone nome={b.tipo === "aura" ? "inspiracao" : "pvTemp"} tamanho={12} /> {b.nome}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}
