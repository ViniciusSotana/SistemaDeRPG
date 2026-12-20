"use client";
import { useState } from "react";
import Icone from "../Icone";
import Modal from "../Modal";
import { CONDICOES, EXAUSTAO } from "../../lib/dnd";
import { comSinal, modificador } from "../../lib/cliente";
import RecursosClasse from "./RecursosClasse";
import { recursosDaClasse, recuperarRecursosClasse } from "../../lib/recursos-classe";

const DVS = [6, 8, 10, 12];
const PRESETS_BUFFS = [
  { nome: "Aura de Proteção", efeito: "+Car nas resistências (3m)", tipo: "aura" },
  { nome: "Bênção", efeito: "+1d4 em ataques e resistências", tipo: "buff" },
  { nome: "Escudo da Fé", efeito: "+2 na CA", tipo: "buff" },
  { nome: "Velocidade", efeito: "+2 CA, desloc. x2, ação extra", tipo: "buff" },
  { nome: "Marca do Caçador", efeito: "+1d6 dano por acerto", tipo: "buff" },
  { nome: "Voto de Inimizade", efeito: "Vantagem contra o alvo", tipo: "buff" },
];

export default function AbaCombate({
  f,
  podeEditar,
  ehMestre,
  modoRolagem,
  aoMudarModo,
  usarInsp,
  aoAlternarUsarInsp,
  alertaConc,
  aoTestarConc,
  aoFecharConc,
  aoRolarD20,
  aoRolarDano,
  aoRolarMorte,
  aoAlterar,
  aoSalvarVarios,
  combateAtivo = false,
}) {
  const [editandoAtk, setEditandoAtk] = useState(null);
  const [modalDescanso, setModalDescanso] = useState(null); // "curto" | "longo" | null
  const [msgDv, setMsgDv] = useState("");
  const [novaHab, setNovaHab] = useState({ nome: "", max: 1, recarga: "longo" });
  const [mostrarCond, setMostrarCond] = useState(false);
  const [novoBuff, setNovoBuff] = useState({ nome: "", efeito: "", tipo: "buff" });
  const [qtdCuraMaos, setQtdCuraMaos] = useState(5);
  const [modalDadoVida, setModalDadoVida] = useState(false);
  const [resultadoDadoVida, setResultadoDadoVida] = useState("");

  const ehPaladino = String(f.classe || "").toLowerCase().includes("paladino");
  const curaMaosMax = Math.max(5, (Number(f.nivel) || 1) * 5);
  const curaMaosDisp = Math.max(0, curaMaosMax - (Number(f.curaMaosGastos) || 0));
  const buffs = f.buffs || [];

  function alternarBuffPreset(preset) {
    if (!podeEditar) return;
    const existe = buffs.find((b) => b.nome === preset.nome);
    if (existe) {
      aoAlterar("buffs", buffs.filter((b) => b.nome !== preset.nome));
    } else {
      aoAlterar("buffs", [...buffs, { ...preset, id: Math.random().toString(36).slice(2, 8) }]);
    }
  }

  function addBuffCustom() {
    if (!novoBuff.nome.trim()) return;
    aoAlterar("buffs", [...buffs, { ...novoBuff, id: Math.random().toString(36).slice(2, 8), nome: novoBuff.nome.trim() }]);
    setNovoBuff({ nome: "", efeito: "", tipo: "buff" });
  }

  function gastarCuraMaos() {
    const n = Math.max(1, Math.min(curaMaosDisp, Number(qtdCuraMaos) || 1));
    const aplicado = aoAlterar("curaMaosGastos", (Number(f.curaMaosGastos) || 0) + n);
    setMsgDv(aplicado === false
      ? `Solicitação enviada: gastar ${n} pontos de Cura pelas Mãos. O mestre confirma o gasto e aplica a cura no alvo correto.`
      : `Reserva registrada: ${n} pontos preparados para cura. O mestre aplica os PV no alvo correto.`);
  }

  const emZero = f.pvAtual !== "" && f.pvAtual != null && Number(f.pvAtual) <= 0;
  const ataques = f.ataques || [];
  const habilidades = f.habilidades || [];
  const dvTotal = Math.max(1, Number(f.dvTotal) || Number(f.nivel) || 1);
  const dvAtuais = Math.max(0, Math.min(dvTotal, Number(f.dvAtuais ?? dvTotal)));
  const dvTipo = Number(f.dvTipo) || 8;
  const modCon = modificador(f.atributos?.con);

  function salvarAtaque() {
    if (!editandoAtk?.nome?.trim()) return;
    const lista = [...ataques];
    if (editandoAtk._novo) {
      const { _novo, ...limpo } = editandoAtk;
      lista.push({ ...limpo, id: Math.random().toString(36).slice(2, 9) });
    } else {
      const pos = lista.findIndex((a) => (a.id && a.id === editandoAtk.id) || a === editandoAtk._orig);
      const { _orig, ...limpo } = editandoAtk;
      if (pos >= 0) lista[pos] = limpo;
    }
    aoAlterar("ataques", lista);
    setEditandoAtk(null);
  }

  function apagarAtaque(idx) {
    aoAlterar("ataques", ataques.filter((_, i) => i !== idx));
    setEditandoAtk(null);
  }

  function gastarDv() {
    if (!podeEditar || dvAtuais <= 0) return;
    setResultadoDadoVida("");
    setModalDadoVida(true);
  }

  function confirmarDadoVida() {
    const d = Number(resultadoDadoVida);
    if (!Number.isInteger(d) || d < 1 || d > dvTipo) return;
    const cura = Math.max(1, d + modCon);
    const pvMax = Math.max(1, Number(f.pvMax) || 1);
    const pvAntes = Math.max(0, Number(f.pvAtual) || 0);
    const pvDepois = Math.min(pvMax, pvAntes + cura);
    const mudancas = { dvAtuais: dvAtuais - 1, pvAtual: pvDepois };
    if (pvAntes === 0 && pvDepois > 0) mudancas.mortes = { sucessos: 0, falhas: 0 };
    const aplicado = aoSalvarVarios(mudancas);
    setMsgDv(aplicado === false
      ? `Dado físico: d${dvTipo} = ${d} ${comSinal(modCon)}. O gasto do dado e a cura de ${cura} PV aguardam aprovação do mestre.`
      : `Dado físico: d${dvTipo} = ${d} ${comSinal(modCon)} = +${cura} PV (${pvAntes} → ${pvDepois}).`);
    setModalDadoVida(false);
  }

  function concluirDescanso(tipo) {
    const habs = habilidades.map((h) =>
      tipo === "longo" || h.recarga === "curto" ? { ...h, gastos: 0 } : h
    );
    const mudancas = { habilidades: habs, recursosClasse: recuperarRecursosClasse(f, tipo) };
    const ehBruxo = String(f.classe || "").toLowerCase().includes("bruxo");
    if (tipo === "longo") {
      // Regra da casa: Descanso Longo NÃO recupera PV automaticamente.
      mudancas.espacosGastos = {};
      mudancas.dvAtuais = Math.min(dvTotal, dvAtuais + Math.max(1, Math.floor(dvTotal / 2)));
      mudancas.espacos = Object.fromEntries(
        Object.entries(f.espacos || {}).map(([k, v]) => [k, { ...v, gastos: 0 }])
      );
      mudancas.pvTemp = 0;
      mudancas.curaMaosGastos = 0;
    } else if (ehBruxo) {
      mudancas.espacos = Object.fromEntries(
        Object.entries(f.espacos || {}).map(([k, v]) => [k, { ...v, gastos: 0 }])
      );
    }
    aoSalvarVarios(mudancas);
    setModalDescanso(null);
    setMsgDv(tipo === "longo"
      ? "Descanso longo concluído: espaços e habilidades recuperados (PV não recuperados — regra da mesa)."
      : "Descanso curto concluído: habilidades de descanso curto recuperadas.");
  }

  function alternarPipHab(idx, pipIdx) {
    const lista = habilidades.map((h, i) => {
      if (i !== idx) return h;
      const gastos = Number(h.gastos) || 0;
      const novoGastos = pipIdx < gastos ? pipIdx : pipIdx + 1;
      return { ...h, gastos: Math.max(0, Math.min(Number(h.max) || 1, novoGastos)) };
    });
    aoAlterar("habilidades", lista);
  }

  function addHab() {
    if (!novaHab.nome.trim()) return;
    aoAlterar("habilidades", [...habilidades, {
      id: Math.random().toString(36).slice(2, 9),
      nome: novaHab.nome.trim(),
      max: Math.max(1, Number(novaHab.max) || 1),
      gastos: 0,
      recarga: novaHab.recarga,
    }]);
    setNovaHab({ nome: "", max: 1, recarga: "longo" });
  }

  const condAtivas = CONDICOES.filter((c) => (f.condicoes || []).includes(c.id));
  const temCondicaoAtiva = condAtivas.length > 0 || Number(f.exaustao) > 0;
  const recursosClasse = recursosDaClasse(f);
  const totalRecursos = recursosClasse.length + habilidades.length;

  const blocoCondicoesCorpo = (
    <>
      {condAtivas.length === 0 && !(Number(f.exaustao) > 0) && (
        <p className="suave-min">Nenhuma condição ativa.</p>
      )}
      {Number(f.exaustao) > 0 && (
        <p className="condicao" style={{ marginBottom: ".5rem" }}>
          <strong>Exaustão {f.exaustao}:</strong> {EXAUSTAO[f.exaustao] || ""}
        </p>
      )}
      {condAtivas.length > 0 && (
        <div className="condicoes-ativas">
          {condAtivas.map((c) => (
            <div key={c.id} className="condicao">
              <strong><Icone nome={c.id} tamanho={15} /> {c.nome}</strong>
              <ul>{c.efeitos.map((ef, i) => <li key={i}>{ef}</li>)}</ul>
            </div>
          ))}
        </div>
      )}
      {ehMestre && mostrarCond && (
        <div style={{ marginTop: ".8rem" }}>
          <div className="chips">
            {CONDICOES.map((c) => {
              const ativa = (f.condicoes || []).includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`chip ${ativa ? "ativo" : ""}`}
                  onClick={() => aoAlterar("condicoes", ativa ? f.condicoes.filter((x) => x !== c.id) : [...(f.condicoes || []), c.id])}
                >
                  <Icone nome={c.id} tamanho={14} /> {c.nome}
                </button>
              );
            })}
          </div>
          <label className="rotulo exaustao">
            <span>Nível de Exaustão (0 a 6)</span>
            <select className="campo" value={Number(f.exaustao) || 0} onChange={(e) => aoAlterar("exaustao", Number(e.target.value))}>
              {EXAUSTAO.map((t, i) => <option key={i} value={i}>{i} — {t}</option>)}
            </select>
          </label>
        </div>
      )}
    </>
  );

  return (
    <div className="ficha-aba-conteudo">
      {/* Barra rápida de Vantagem / Desvantagem / Inspiração */}
      <div className="barra-modo-rolagem" role="group" aria-label="Modo da próxima rolagem">
        {[["normal", "Normal"], ["vantagem", "▲ Vant"], ["desvantagem", "▼ Desv"]].map(([k, label]) => (
          <button key={k} type="button" className={`chip ${modoRolagem === k ? "ativo" : ""}`} onClick={() => aoMudarModo(k)}>
            {label}
          </button>
        ))}
        {f.inspiracao && podeEditar && (
          <button type="button" className={`chip ${usarInsp ? "ativo is-insp-chip" : ""}`} onClick={aoAlternarUsarInsp}>
            <Icone nome="inspiracao" tamanho={14} /> Insp.
          </button>
        )}
      </div>

      {/* Alerta imediato de Concentração após dano */}
      {alertaConc && (
        <div className="alerta-conc-card brilho-critico" role="alert">
          <div>
            <strong><Icone nome="concentracao" tamanho={16} /> Teste de Concentração!</strong>
            <small>{alertaConc.magia} · CD {alertaConc.cd} (dano: {alertaConc.dano})</small>
          </div>
          <div className="linha" style={{ marginTop: ".4rem" }}>
            <button type="button" className="botao" onClick={() => aoTestarConc(alertaConc.cd)}>
              <Icone nome="dado" tamanho={16} /> Rolar CON (CD {alertaConc.cd})
            </button>
            <button type="button" className="botao sec mini" onClick={aoFecharConc}>Ok</button>
          </div>
        </div>
      )}

      {/* Card automático de Testes contra a Morte quando PV === 0 */}
      {emZero && (
        <section className="secao card-morte brilho-falha">
          <div className="morte-topo">
            <h2><Icone nome="morte" tamanho={20} /> Testes contra a Morte</h2>
            <button type="button" className="botao" disabled={!podeEditar} onClick={aoRolarMorte}>
              <Icone nome="dado" tamanho={16} /> Rolar d20
            </button>
          </div>
          <div className="morte-grade">
            <div className="morte-linha">
              <span>Sucessos</span>
              <div className="morte-bolinhas">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={!podeEditar}
                    className={`morte-bolinha ok ${(f.mortes?.sucessos || 0) >= n ? "cheia" : ""}`}
                    onClick={() => aoAlterar("mortes", { ...f.mortes, sucessos: (f.mortes?.sucessos || 0) === n ? n - 1 : n })}
                    aria-label={`${n} sucesso${n > 1 ? "s" : ""}`}
                  />
                ))}
              </div>
            </div>
            <div className="morte-linha">
              <span>Falhas</span>
              <div className="morte-bolinhas">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={!podeEditar}
                    className={`morte-bolinha falha ${(f.mortes?.falhas || 0) >= n ? "cheia" : ""}`}
                    onClick={() => aoAlterar("mortes", { ...f.mortes, falhas: (f.mortes?.falhas || 0) === n ? n - 1 : n })}
                    aria-label={`${n} falha${n > 1 ? "s" : ""}`}
                  />
                ))}
              </div>
            </div>
          </div>
          {(f.mortes?.sucessos || 0) >= 3 && <p className="suave-min" style={{ color: "var(--sucesso)", marginTop: ".4rem" }}>Estabilizado com 0 PV.</p>}
          {(f.mortes?.falhas || 0) >= 3 && <p className="suave-min" style={{ color: "var(--perigo)", marginTop: ".4rem" }}>3 falhas acumuladas.</p>}
        </section>
      )}

      {/* Ataques */}
      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="combate" tamanho={18} /> Ataques</h2>
          {podeEditar && (
            <button type="button" className="botao sec mini" onClick={() => setEditandoAtk({ _novo: true, nome: "", bonus: 0, dano: "1d6", tipoDano: "", propriedades: "" })}>
              <Icone nome="maisUm" tamanho={15} /> Novo
            </button>
          )}
        </div>
        {ataques.length === 0 ? (
          <p className="suave-min">Nenhum ataque cadastrado. Adicione manualmente ou pela aba Mochila.</p>
        ) : (
          <div className="lista-ataques">
            {ataques.map((a, idx) => (
              <div key={a.id || idx} className="card-ataque">
                <div className="card-ataque-info">
                  <strong>{a.nome || "Ataque"}</strong>
                  <small>{[a.tipoDano, a.propriedades].filter(Boolean).join(" · ") || "Arma / ação"}</small>
                </div>
                <div className="card-ataque-botoes">
                  <button
                    type="button"
                    className="botao-ataque"
                    onClick={() => aoRolarD20(a.nome || "Ataque", Number(a.bonus) || 0, "ataque", null, a.dano)}
                  >
                    {comSinal(Number(a.bonus) || 0)}
                  </button>
                  {a.dano && (
                    <button
                      type="button"
                      className="botao-dano"
                      onClick={() => aoRolarDano(a.nome || "Dano", a.dano, false)}
                    >
                      {a.dano}
                    </button>
                  )}
                  {podeEditar && (
                    <button
                      type="button"
                      className="hud-btn-icon"
                      onClick={() => setEditandoAtk({ ...a, _orig: a })}
                      aria-label={`Editar ${a.nome}`}
                    >
                      <Icone nome="editar" tamanho={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Condições & Exaustão em destaque somente quando houver alguma ativa */}
      {temCondicaoAtiva && (
        <section className="secao condicoes com-condicao" id="secao-condicoes">
          <div className="secao-cab">
            <h2><Icone nome="alerta" tamanho={18} /> Condições &amp; Exaustão</h2>
            {ehMestre && (
              <button type="button" className="botao sec mini" onClick={() => setMostrarCond((v) => !v)}>
                {mostrarCond ? "Fechar" : "Editar"}
              </button>
            )}
          </div>
          {blocoCondicoesCorpo}
        </section>
      )}

      {/* Ações rápidas de Paladino (dropdown fechado por padrão) */}
      {ehPaladino && (
        <details className="secao ficha-dropdown">
          <summary className="ficha-dropdown-cab">
            <span className="ficha-dropdown-titulo">
              <Icone nome="inspiracao" tamanho={18} /> Paladino — Ações Divinas
            </span>
            <span className="ficha-dropdown-meta">
              <span className="ficha-dropdown-badge">Cura {curaMaosDisp}/{curaMaosMax}</span>
              <span className="ficha-dropdown-seta" aria-hidden="true">▾</span>
            </span>
          </summary>
          <div className="ficha-dropdown-corpo">
            <div className="linha esquerda" style={{ marginTop: 0 }}>
              <input className="campo curto" type="number" min="1" max={curaMaosMax} style={{ width: 68 }} value={qtdCuraMaos} onChange={(e) => setQtdCuraMaos(e.target.value)} />
              <button type="button" className="botao sec mini" disabled={!podeEditar || curaMaosDisp <= 0} onClick={gastarCuraMaos}>
                <Icone nome="pv" tamanho={14} /> Reservar cura (mestre aplica)
              </button>
              <button type="button" className="botao mini" onClick={() => aoRolarDano("Destruição Divina (1º)", "2d8", false)}>
                <Icone nome="evocacao" tamanho={14} /> Smite 2d8
              </button>
              <button type="button" className="botao sec mini" onClick={() => aoRolarDano("Smite vs Morto-Vivo (1º)", "3d8", false)}>
                3d8
              </button>
            </div>
          </div>
        </details>
      )}

      {/* Buffs & Auras Ativas (dropdown fechado por padrão) */}
      <details className="secao ficha-dropdown">
        <summary className="ficha-dropdown-cab">
          <span className="ficha-dropdown-titulo">
            <Icone nome="pvTemp" tamanho={18} /> Buffs &amp; Auras
          </span>
          <span className="ficha-dropdown-meta">
            <span className="ficha-dropdown-badge">
              {buffs.length > 0 ? `${buffs.length} ativo${buffs.length === 1 ? "" : "s"}` : "Nenhum"}
            </span>
            <span className="ficha-dropdown-seta" aria-hidden="true">▾</span>
          </span>
        </summary>
        <div className="ficha-dropdown-corpo">
          {buffs.length > 0 && (
            <div className="lista-buffs">
              {buffs.map((b) => (
                <div key={b.id} className={`card-buff ${b.tipo === "aura" ? "is-aura" : "is-buff"}`}>
                  <div>
                    <strong><Icone nome={b.tipo === "aura" ? "inspiracao" : "pvTemp"} tamanho={14} /> {b.nome}</strong>
                    {b.efeito && <small>{b.efeito}</small>}
                  </div>
                  {podeEditar && (
                    <button type="button" className="hud-btn-icon" onClick={() => aoAlterar("buffs", buffs.filter((x) => x.id !== b.id))} aria-label={`Remover ${b.nome}`}>
                      <Icone nome="fechar" tamanho={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {podeEditar && (
            <>
              <div className="chips pequenos">
                {PRESETS_BUFFS.map((p) => {
                  const ativo = buffs.some((b) => b.nome === p.nome);
                  return (
                    <button key={p.nome} type="button" className={`chip ${ativo ? "ativo" : ""}`} onClick={() => alternarBuffPreset(p)}>
                      {ativo ? "✓ " : "+ "}{p.nome}
                    </button>
                  );
                })}
              </div>
              <div className="hab-nova">
                <input className="campo" placeholder="Buff ou aura custom…" value={novoBuff.nome} onChange={(e) => setNovoBuff({ ...novoBuff, nome: e.target.value })} />
                <select className="campo curto" value={novoBuff.tipo} onChange={(e) => setNovoBuff({ ...novoBuff, tipo: e.target.value })}>
                  <option value="buff">Buff</option>
                  <option value="aura">Aura</option>
                </select>
                <button type="button" className="botao sec mini" onClick={addBuffCustom}>+</button>
              </div>
            </>
          )}
        </div>
      </details>

      {/* Dados de Vida & Descansos (dropdown fechado por padrão) */}
      <details className="secao ficha-dropdown">
        <summary className="ficha-dropdown-cab">
          <span className="ficha-dropdown-titulo">
            <Icone nome="descansoCurto" tamanho={18} /> Descanso &amp; Dados de Vida
          </span>
          <span className="ficha-dropdown-meta">
            <span className="ficha-dropdown-badge">{dvAtuais}/{dvTotal} d{dvTipo}</span>
            <span className="ficha-dropdown-seta" aria-hidden="true">▾</span>
          </span>
        </summary>
        <div className="ficha-dropdown-corpo">
          <div className="dv-dados" style={{ margin: ".1rem 0 .35rem" }}>
            {Array.from({ length: dvTotal }, (_, i) => (
              <span key={i} className={i < dvAtuais ? "dv-cheio" : "dv-gasto"} />
            ))}
          </div>
          <div className="linha esquerda" style={{ marginTop: 0 }}>
            <button type="button" className="botao" disabled={!podeEditar || dvAtuais <= 0} onClick={gastarDv}>
              <Icone nome="dado" tamanho={16} /> Gastar d{dvTipo} ({comSinal(modCon)})
            </button>
            <button type="button" className="botao sec" disabled={!podeEditar || combateAtivo} onClick={() => setModalDescanso("curto")}>
              <Icone nome="descansoCurto" tamanho={16} /> Curto
            </button>
            <button type="button" className="botao sec" disabled={!podeEditar || combateAtivo} onClick={() => setModalDescanso("longo")}>
              <Icone nome="descansoLongo" tamanho={16} /> Longo
            </button>
          </div>
          {msgDv && <p className="dv-msg">{msgDv}</p>}
        </div>
      </details>

      {/* Recursos & Habilidades (inclui RecursosClasse + usos customizados) */}
      <details className="secao ficha-dropdown">
        <summary className="ficha-dropdown-cab">
          <span className="ficha-dropdown-titulo">
            <Icone nome="inspiracao" tamanho={18} /> Recursos &amp; Habilidades
          </span>
          <span className="ficha-dropdown-meta">
            <span className="ficha-dropdown-badge">
              {totalRecursos} {totalRecursos === 1 ? "item" : "itens"}
            </span>
            <span className="ficha-dropdown-seta" aria-hidden="true">▾</span>
          </span>
        </summary>
        <div className="ficha-dropdown-corpo">
          <RecursosClasse ficha={f} podeEditar={podeEditar} aoAlterar={aoAlterar} />
          {habilidades.length > 0 && (
            <ul className="habilidades">
              {habilidades.map((h, i) => {
                const max = Math.max(1, Number(h.max) || 1);
                const gastos = Number(h.gastos) || 0;
                return (
                  <li key={h.id || i}>
                    <span>
                      <strong>{h.nome}</strong>
                      <small className="suave-min" style={{ marginLeft: ".4rem" }}>({h.recarga === "curto" ? "desc. curto" : "desc. longo"})</small>
                    </span>
                    <div className="espaco-pips">
                      {Array.from({ length: max }, (_, p) => (
                        <button
                          key={p}
                          type="button"
                          disabled={!podeEditar}
                          className={`pip ${p < gastos ? "gasto" : ""}`}
                          onClick={() => alternarPipHab(i, p)}
                          aria-label={`${h.nome} uso ${p + 1}`}
                        />
                      ))}
                      {podeEditar && (
                        <button type="button" className="hud-btn-icon" onClick={() => aoAlterar("habilidades", habilidades.filter((_, j) => j !== i))} aria-label={`Remover ${h.nome}`}>
                          <Icone nome="apagar" tamanho={14} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {podeEditar && (
            <div className="hab-nova">
              <input className="campo" placeholder="Ex.: Fúria, Retomar Fôlego…" value={novaHab.nome} onChange={(e) => setNovaHab({ ...novaHab, nome: e.target.value })} />
              <input className="campo" type="number" min="1" max="20" value={novaHab.max} onChange={(e) => setNovaHab({ ...novaHab, max: e.target.value })} aria-label="Usos máximos" />
              <select className="campo curto" value={novaHab.recarga} onChange={(e) => setNovaHab({ ...novaHab, recarga: e.target.value })}>
                <option value="curto">Desc. curto</option>
                <option value="longo">Desc. longo</option>
              </select>
              <button type="button" className="botao sec mini" onClick={addHab}>+</button>
            </div>
          )}
        </div>
      </details>

      {/* Condições & Exaustão em dropdown quando nenhuma estiver ativa */}
      {!temCondicaoAtiva && (
        <details className="secao ficha-dropdown" id="secao-condicoes">
          <summary className="ficha-dropdown-cab">
            <span className="ficha-dropdown-titulo">
              <Icone nome="alerta" tamanho={18} /> Condições &amp; Exaustão
            </span>
            <span className="ficha-dropdown-meta">
              <span className="ficha-dropdown-badge">Nenhuma</span>
              <span className="ficha-dropdown-seta" aria-hidden="true">▾</span>
            </span>
          </summary>
          <div className="ficha-dropdown-corpo">
            {ehMestre && (
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button type="button" className="botao sec mini" onClick={() => setMostrarCond((v) => !v)}>
                  {mostrarCond ? "Fechar edição" : "Editar condições"}
                </button>
              </div>
            )}
            {blocoCondicoesCorpo}
          </div>
        </details>
      )}

      {/* Modal editar ataque */}
      <Modal
        aberto={!!editandoAtk}
        titulo={editandoAtk?._novo ? "Novo Ataque" : "Editar Ataque"}
        aoFechar={() => setEditandoAtk(null)}
        rodape={
          <>
            {editandoAtk && !editandoAtk._novo && (
              <button type="button" className="botao perigo" onClick={() => apagarAtaque(ataques.indexOf(editandoAtk._orig))}>Apagar</button>
            )}
            <span className="espaco" />
            <button type="button" className="botao sec" onClick={() => setEditandoAtk(null)}>Cancelar</button>
            <button type="button" className="botao" onClick={salvarAtaque}>Salvar</button>
          </>
        }
      >
        {editandoAtk && (
          <div className="formulario">
            <label className="rotulo largo"><span>Nome</span><input className="campo" value={editandoAtk.nome || ""} onChange={(e) => setEditandoAtk({ ...editandoAtk, nome: e.target.value })} placeholder="Ex.: Rapieira" /></label>
            <label className="rotulo"><span>Bônus de acerto</span><input className="campo" type="number" value={editandoAtk.bonus ?? 0} onChange={(e) => setEditandoAtk({ ...editandoAtk, bonus: Number(e.target.value) })} /></label>
            <label className="rotulo"><span>Dano (ex.: 1d8+4)</span><input className="campo" value={editandoAtk.dano || ""} onChange={(e) => setEditandoAtk({ ...editandoAtk, dano: e.target.value })} /></label>
            <label className="rotulo"><span>Tipo de dano</span><input className="campo" value={editandoAtk.tipoDano || ""} onChange={(e) => setEditandoAtk({ ...editandoAtk, tipoDano: e.target.value })} placeholder="perfurante" /></label>
            <label className="rotulo"><span>Propriedades</span><input className="campo" value={editandoAtk.propriedades || ""} onChange={(e) => setEditandoAtk({ ...editandoAtk, propriedades: e.target.value })} placeholder="acuidade, leve" /></label>
          </div>
        )}
      </Modal>

      {/* Modal confirmação de descanso */}
      <Modal
        aberto={!!modalDescanso}
        titulo={modalDescanso === "longo" ? "Descanso Longo" : "Descanso Curto"}
        aoFechar={() => setModalDescanso(null)}
        rodape={
          <>
            <button type="button" className="botao sec" onClick={() => setModalDescanso(null)}>Cancelar</button>
            <button type="button" className="botao" disabled={combateAtivo} onClick={() => concluirDescanso(modalDescanso)}>Concluir</button>
          </>
        }
      >
        {combateAtivo && <p className="aviso">Descansos e gasto de Dados de Vida ficam indisponíveis enquanto o combate estiver ativo.</p>}
        {modalDescanso === "curto" ? (
          <p>Recupera habilidades de descanso curto (e espaços de pacto de Bruxo). Você tem <b>{dvAtuais}/{dvTotal} d{dvTipo}</b> para gastar.</p>
        ) : (
          <p>Recupera espaços de magia e usos de habilidade, além de até metade dos Dados de Vida gastos (mínimo 1). Limpa PV temporários. <b>Regra da mesa:</b> PV não são recuperados automaticamente no descanso longo.</p>
        )}
        <div className="dv-config">
          <label>Tipo de DV
            <select className="campo" value={dvTipo} onChange={(e) => aoAlterar("dvTipo", Number(e.target.value))}>
              {DVS.map((d) => <option key={d} value={d}>d{d}</option>)}
            </select>
          </label>
          <label>Total DV
            <input className="campo" type="number" min="1" max="20" value={dvTotal} onChange={(e) => aoAlterar("dvTotal", Math.max(1, Number(e.target.value) || 1))} />
          </label>
        </div>
      </Modal>

      <Modal
        aberto={modalDadoVida}
        titulo={`Dado de Vida — d${dvTipo}`}
        aoFechar={() => setModalDadoVida(false)}
        rodape={(
          <>
            <button type="button" className="botao sec" onClick={() => setModalDadoVida(false)}>Cancelar</button>
            <button type="button" className="botao" disabled={!Number.isInteger(Number(resultadoDadoVida)) || Number(resultadoDadoVida) < 1 || Number(resultadoDadoVida) > dvTipo} onClick={confirmarDadoVida}>Registrar resultado</button>
          </>
        )}
      >
        <p className="suave-min">Role o dado físico na mesa e informe o resultado. O aplicativo soma Constituição e registra o gasto do dado.</p>
        <label className="rotulo largo"><span>Resultado do d{dvTipo}</span><input className="campo input-dado-fisico" autoFocus inputMode="numeric" type="number" min="1" max={dvTipo} value={resultadoDadoVida} onChange={(e) => setResultadoDadoVida(e.target.value)} placeholder={`1–${dvTipo}`} onKeyDown={(e) => e.key === "Enter" && confirmarDadoVida()} /></label>
        <p className="suave-min">Constituição: {comSinal(modCon)} · Cura mínima: 1 PV.</p>
      </Modal>
    </div>
  );
}
