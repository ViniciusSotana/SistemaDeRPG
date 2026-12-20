"use client";
import { useState } from "react";
import Icone from "../Icone";
import { ATRIBUTOS, PERICIAS } from "../../lib/dnd";
import { bonusProficiencia, comSinal, modificador } from "../../lib/cliente";

const SIMBOLO_PROF = ["○", "●", "★"];

export default function AbaAtributos({
  f,
  podeEditar,
  modoRolagem,
  aoMudarModo,
  usarInsp,
  aoAlternarUsarInsp,
  aoAlternarInspiracao,
  aoRolarD20,
  aoAlterar,
}) {
  const [editando, setEditando] = useState(false);
  const [busca, setBusca] = useState("");

  const prof = bonusProficiencia(f.nivel);
  const mod = (atr) => modificador(f.atributos?.[atr]);
  const passiva = (id, atr) => 10 + mod(atr) + prof * (Number(f.pericias?.[id]) || 0);
  const termo = busca.trim().toLowerCase();
  const periciasFiltradas = PERICIAS.filter((p) => !termo || p.nome.toLowerCase().includes(termo));

  return (
    <div className="ficha-aba-conteudo">
      {/* Card exclusivo de Inspiração (fica só aqui na aba Atributos!) */}
      <button
        type="button"
        disabled={!podeEditar}
        onClick={aoAlternarInspiracao}
        className={`card-inspiracao ${f.inspiracao ? "is-ativa" : ""}`}
      >
        <span className="insp-icone"><Icone nome="inspiracao" tamanho={22} /></span>
        <span className="insp-texto">
          <strong>{f.inspiracao ? "Inspiração Heroica ATIVA" : "Inspiração Heroica"}</strong>
          <small>{f.inspiracao ? "Você tem vantagem em um ataque, teste ou resistência (toque para consumir/remover)." : "Toque quando o mestre conceder Inspiração."}</small>
        </span>
      </button>

      <div className="barra-modo-rolagem">
        {[["normal", "Normal"], ["vantagem", "▲ Vant"], ["desvantagem", "▼ Desv"]].map(([k, label]) => (
          <button key={k} type="button" className={`chip ${modoRolagem === k ? "ativo" : ""}`} onClick={() => aoMudarModo(k)}>
            {label}
          </button>
        ))}
        {f.inspiracao && podeEditar && (
          <button type="button" className={`chip ${usarInsp ? "ativo is-insp-chip" : ""}`} onClick={aoAlternarUsarInsp}>
            <Icone nome="inspiracao" tamanho={14} /> Usar Insp.
          </button>
        )}
        {podeEditar && (
          <>
            <span className="espaco" />
            <button type="button" className={`chip ${editando ? "ativo" : ""}`} onClick={() => setEditando((v) => !v)}>
              <Icone nome={editando ? "aberto" : "trancado"} tamanho={13} /> {editando ? "Editando" : "Editar"}
            </button>
          </>
        )}
      </div>

      {/* Passivas no topo */}
      <div className="passivas-grid">
        <div className="passiva-card"><small>Percepção</small><strong>{passiva("percepcao", "sab")}</strong></div>
        <div className="passiva-card"><small>Investigação</small><strong>{passiva("investigacao", "int")}</strong></div>
        <div className="passiva-card"><small>Intuição</small><strong>{passiva("intuicao", "sab")}</strong></div>
        <div className="passiva-card"><small>Prof.</small><strong>{comSinal(prof)}</strong></div>
      </div>

      {/* Atributos 3x2 */}
      <section className="secao">
        <h2>Atributos</h2>
        <div className="atributos">
          {ATRIBUTOS.map((a) => {
            const val = f.atributos?.[a.id] ?? 10;
            const m = mod(a.id);
            return (
              <div key={a.id} className="atributo-card">
                <small>{a.nome}</small>
                {editando ? (
                  <input
                    className="campo"
                    type="number"
                    min="1"
                    max="30"
                    value={val}
                    onChange={(e) => aoAlterar("atributos", { ...f.atributos, [a.id]: Number(e.target.value) })}
                  />
                ) : (
                  <button type="button" className="atributo-mod" onClick={() => aoRolarD20(a.nome, m, "teste", a.id)}>
                    {comSinal(m)}
                  </button>
                )}
                <span>{editando ? comSinal(m) : val}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Resistências 2x3 */}
      <section className="secao">
        <h2>Testes de Resistência</h2>
        <div className="resistencias-grid">
          {ATRIBUTOS.map((a) => {
            const ativo = !!f.resistencias?.[a.id];
            const total = mod(a.id) + (ativo ? prof : 0);
            return (
              <div key={a.id} className="res-card">
                {editando && (
                  <button
                    type="button"
                    className="prof"
                    onClick={() => aoAlterar("resistencias", { ...f.resistencias, [a.id]: !ativo })}
                    aria-label={`Proficiência em resistência de ${a.nome}`}
                  >
                    {ativo ? "●" : "○"}
                  </button>
                )}
                <button type="button" className="res-btn" onClick={() => aoRolarD20(`Res. ${a.nome}`, total, "resistencia", a.id)}>
                  <span className="res-dot">{ativo ? "●" : "○"}</span>
                  <span>{a.nome.slice(0, 3).toUpperCase()}</span>
                  <b>{comSinal(total)}</b>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Perícias */}
      <section className="secao">
        <div className="secao-cab">
          <h2>Perícias</h2>
          <input className="campo curto" style={{ maxWidth: "150px", minHeight: "36px" }} placeholder="Filtrar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <ul className="pericias-lista">
          {periciasFiltradas.map((p) => {
            const nivelProf = Number(f.pericias?.[p.id]) || 0;
            const total = mod(p.atr) + prof * nivelProf;
            return (
              <li key={p.id} className="pericia-item">
                {editando && (
                  <button
                    type="button"
                    className="prof"
                    onClick={() => aoAlterar("pericias", { ...f.pericias, [p.id]: (nivelProf + 1) % 3 })}
                    title="Alternar: nada / proficiente / especialista"
                  >
                    {SIMBOLO_PROF[nivelProf]}
                  </button>
                )}
                <button type="button" className="pericia-btn" onClick={() => aoRolarD20(p.nome, total, "teste", p.atr)}>
                  {!editando && <span className={`pericia-simb ${nivelProf > 0 ? "ativa" : ""}`}>{SIMBOLO_PROF[nivelProf]}</span>}
                  <span className="pericia-nome">{p.nome} <small>({p.atr.toUpperCase()})</small></span>
                  <b>{comSinal(total)}</b>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
