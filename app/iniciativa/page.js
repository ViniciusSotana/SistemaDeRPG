"use client";
// Controle de combate (só o mestre).
// pvTemp, alerta de Concentração, notaPublica vs notaMestre, inimigos ocultos por padrão,
// pular NPCs caídos e confirmação em 2 toques para encerrar.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Topo from "../../components/Topo";
import Icone from "../../components/Icone";
import Modal from "../../components/Modal";
import EscudoMestreModal from "../../components/EscudoMestreModal";
import RelogiosWidget from "../../components/RelogiosWidget";
import SolicitacoesMestre from "../../components/SolicitacoesMestre";
import PainelEvolucaoMestre from "../../components/progressao/PainelEvolucaoMestre";
import { abrirMusicaCombate } from "../../components/SoundboardModal";
import { api, comSinal, modificador, useAtraso, useEventos, useSessao } from "../../lib/cliente";
import { CONDICOES } from "../../lib/dnd";

const porIniciativa = (a, b) => (Number(b.iniciativa) || 0) - (Number(a.iniciativa) || 0) || (Number(b.bonus) || 0) - (Number(a.bonus) || 0);
const idLocal = () => Math.random().toString(36).slice(2, 10);

export default function Iniciativa() {
  const sessao = useSessao({ soMestre: true });
  const [estado, setEstado] = useState(null);
  const [erro, setErro] = useState("");
  const [novo, setNovo] = useState({ nome: "", bonus: 0, pvMax: "", ca: "", qtd: 1 });
  const [npcs, setNpcs] = useState([]);
  const [npcEscolhido, setNpcEscolhido] = useState("");
  const [ajustes, setAjustes] = useState({});
  const [pularCaidos, setPularCaidos] = useState(true);
  const [confirmarEncerrar, setConfirmarEncerrar] = useState(false);
  const [alertaConc, setAlertaConc] = useState(null);
  const [modalAnuncio, setModalAnuncio] = useState(false);
  const [modalEscudo, setModalEscudo] = useState(false);
  const [modalEvolucao, setModalEvolucao] = useState(false);
  const [anuncio, setAnuncio] = useState({ titulo: "", mensagem: "" });
  const timerEnc = useRef(null);
  const avancarRef = useRef(null);

  useEffect(() => () => clearTimeout(timerEnc.current), []);

  useEffect(() => {
    function atalhos(e) {
      const alvo = e.target;
      const digitando = alvo && (alvo.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(alvo.tagName));
      if (digitando || !e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); avancarRef.current?.(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); avancarRef.current?.(-1); }
      if (e.key.toLowerCase() === "s") { e.preventDefault(); abrirMusicaCombate(); }
    }
    window.addEventListener("keydown", atalhos);
    return () => window.removeEventListener("keydown", atalhos);
  }, []);

  useEffect(() => {
    if (!sessao) return;
    api("/api/iniciativa").then(setEstado).catch((e) => setErro(e.message));
    api("/api/dados/npcs").then(setNpcs).catch(() => {});
  }, [sessao]);

  // Tempo real: se um jogador mudar PV/pvTemp/concentração/condições na ficha, o combate acompanha.
  useEventos(async (ev) => {
    if (ev.colecao === "iniciativa") {
      // Se um jogador enviou iniciativa via POST, recarrega se não estiver editando.
      const remoto = await api("/api/iniciativa").catch(() => null);
      if (remoto) setEstado(remoto);
      return;
    }
    if (ev.colecao !== "fichas") return;
    const fichas = await api("/api/dados/fichas").catch(() => null);
    if (!fichas) return;
    setEstado((atual) => {
      if (!atual) return atual;
      let mudou = false;
      const combatentes = atual.combatentes.map((c) => {
        const f = c.fichaId && fichas.find((x) => x.id === c.fichaId);
        if (!f) return c;
        const estadosFicha = f.condicoes || [];
        const pvTemp = Number(f.pvTemp) || 0;
        const conc = f.concentracao || "";
        const exaustao = Number(f.exaustao) || 0;
        const mortes = f.mortes || { sucessos: 0, falhas: 0 };
        const igual =
          Number(f.pvAtual) === Number(c.pv) &&
          Number(f.pvMax) === Number(c.pvMax) &&
          pvTemp === (Number(c.pvTemp) || 0) &&
          conc === (c.concentracao || "") &&
          exaustao === (Number(c.exaustao) || 0) &&
          JSON.stringify(mortes) === JSON.stringify(c.mortes || { sucessos: 0, falhas: 0 }) &&
          JSON.stringify(estadosFicha) === JSON.stringify(c.estados || []);
        if (igual) return c;
        mudou = true;
        return { ...c, pv: Number(f.pvAtual) || 0, pvMax: Number(f.pvMax) || c.pvMax, pvTemp, concentracao: conc, estados: estadosFicha, exaustao, mortes };
      });
      if (!mudou) return atual;
      const novoEst = { ...atual, combatentes };
      salvarDepois(novoEst);
      return novoEst;
    });
  }, !!sessao);

  const salvarDepois = useAtraso((e) => api("/api/iniciativa", "PUT", e).catch((x) => setErro(x.message)), 350);

  function atualizar(mudar) {
    setEstado((atual) => {
      const novoEstado = mudar(structuredClone(atual));
      salvarDepois(novoEstado);
      return novoEstado;
    });
  }

  if (!sessao || !estado) return <main className="centro"><p className="suave">{erro || "Carregando…"}</p></main>;

  const lista = estado.combatentes;
  const qtdOcultos = lista.filter((c) => c.oculto).length;

  function adicionar(combatentes) {
    atualizar((e) => {
      const atualNaVez = e.combatentes[e.turno]?.id;
      e.combatentes.push(...combatentes);
      e.combatentes.sort(porIniciativa);
      const pos = e.combatentes.findIndex((c) => c.id === atualNaVez);
      e.turno = pos >= 0 ? pos : 0;
      return e;
    });
  }

  function criarCombatente(base, i, total) {
    const bonus = Number(base.bonus) || 0;
    const pv = base.pvMax === "" || base.pvMax == null ? "" : Number(base.pvMax);
    const tipo = base.tipo || "npc";
    return {
      id: idLocal(),
      nome: total > 1 ? `${base.nome} ${i + 1}` : base.nome,
      tipo,
      dono: base.dono || "",
      bonus,
      // A iniciativa é informada a partir do dado físico da mesa; o mestre registra o total.
      iniciativa: base.iniciativa === undefined || base.iniciativa === "" ? "" : Number(base.iniciativa),
      pv, pvMax: pv, pvTemp: Number(base.pvTemp) || 0,
      ca: base.ca,
      concentracao: base.concentracao || "",
      notaPublica: "",
      notaMestre: "",
      estados: base.estados || [],
      oculto: tipo !== "pj", // inimigos entram ocultos por padrão!
      fichaId: base.fichaId,
    };
  }

  function adicionarManual() {
    if (!novo.nome.trim()) return;
    const qtd = Math.max(1, Math.min(20, Number(novo.qtd) || 1));
    adicionar(Array.from({ length: qtd }, (_, i) => criarCombatente(novo, i, qtd)));
    setNovo({ nome: "", bonus: 0, iniciativa: "", pvMax: "", ca: "", qtd: 1 });
  }

  function adicionarNpc() {
    const n = npcs.find((x) => x.id === npcEscolhido);
    if (!n) return;
    const qtd = Math.max(1, Math.min(20, Number(novo.qtd) || 1));
    adicionar(Array.from({ length: qtd }, (_, i) => criarCombatente({ nome: n.nome, pvMax: n.pv ?? "", ca: n.ca ?? "", bonus: 0 }, i, qtd)));
    setNpcEscolhido("");
  }

  async function adicionarPersonagens() {
    const fichas = await api("/api/dados/fichas");
    const jaNaMesa = new Set(lista.map((c) => c.fichaId).filter(Boolean));
    const novos = fichas.filter((f) => f.dono && !jaNaMesa.has(f.id)).map((f) => ({
      ...criarCombatente({
        nome: f.nome,
        bonus: modificador(f.atributos?.des) + (Number(f.iniciativaBonus) || 0),
        ca: f.ca,
        pvMax: f.pvMax,
        pvTemp: f.pvTemp,
        concentracao: f.concentracao,
        tipo: "pj",
        dono: f.dono,
        fichaId: f.id,
        estados: f.condicoes || [],
      }, 0, 1),
      pv: Number(f.pvAtual) || 0,
    }));
    if (novos.length) adicionar(novos);
  }

  // Avança turno pulando NPCs caídos (nunca pula PJ caído!)
  const avancar = (passo) => atualizar((e) => {
    if (!e.combatentes.length) return e;
    let tentativas = 0;
    let t = e.turno;
    do {
      t += passo;
      if (t >= e.combatentes.length) { t = 0; e.rodada += 1; }
      if (t < 0) {
        if (e.rodada <= 1) { t = 0; break; }
        t = e.combatentes.length - 1;
        e.rodada -= 1;
      }
      tentativas++;
      const c = e.combatentes[t];
      if (!pularCaidos || c.tipo === "pj" || c.pv === "" || Number(c.pv) > 0) break;
    } while (tentativas < e.combatentes.length);
    e.turno = t;
    return e;
  });
  avancarRef.current = avancar;

  const ordenar = () => atualizar((e) => {
    const atual = e.combatentes[e.turno]?.id;
    e.combatentes.sort(porIniciativa);
    e.turno = Math.max(0, e.combatentes.findIndex((c) => c.id === atual));
    return e;
  });

  function pedirEncerrar() {
    if (!confirmarEncerrar) {
      setConfirmarEncerrar(true);
      clearTimeout(timerEnc.current);
      timerEnc.current = setTimeout(() => setConfirmarEncerrar(false), 4000);
      return;
    }
    setConfirmarEncerrar(false);
    clearTimeout(timerEnc.current);
    atualizar(() => ({ rodada: 1, turno: 0, mostrar: false, ativo: false, combatentes: [] }));
  }

  const revelarTodos = () => atualizar((e) => {
    e.combatentes.forEach((c) => { c.oculto = false; });
    return e;
  });

  const alternarMostrar = () => atualizar((e) => ({ ...e, mostrar: !e.mostrar }));
  const alternarAtivo = () => atualizar((e) => ({ ...e, ativo: !e.ativo }));

  const mudar = (id, campo, valor) => atualizar((e) => {
    const c = e.combatentes.find((x) => x.id === id);
    if (c) c[campo] = valor;
    return e;
  });

  function alternarEstado(c, id) {
    const atual = c.estados || [];
    const novos = atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id];
    mudar(c.id, "estados", novos);
    if (c.fichaId) api(`/api/dados/fichas/${c.fichaId}`, "PATCH", { condicoes: novos }).catch(() => {});
  }

  function remover(id) {
    atualizar((e) => {
      const pos = e.combatentes.findIndex((c) => c.id === id);
      e.combatentes.splice(pos, 1);
      if (pos < e.turno) e.turno -= 1;
      if (e.turno >= e.combatentes.length) e.turno = 0;
      return e;
    });
  }

  function aplicarPv(c, sinal, mult = 1) {
    const bruto = Math.abs(Number(ajustes[c.id]) || 0);
    const n = mult === 0.5 ? Math.floor(bruto / 2) : Math.round(bruto * mult);
    if (!n || c.pv === "") return;
    let pvTemp = Number(c.pvTemp) || 0;
    let pv = Number(c.pv) || 0;
    const max = Number(c.pvMax) || Infinity;

    if (sinal < 0) {
      const absorvido = Math.min(pvTemp, n);
      pvTemp -= absorvido;
      const resto = n - absorvido;
      pv = Math.max(0, pv - resto);
      // Alerta de concentração (vale mesmo se absorvido por pvTemp, regra 5e!)
      if (c.concentracao) {
        const cd = Math.max(10, Math.floor(n / 2));
        setAlertaConc({ id: c.id, fichaId: c.fichaId, nome: c.nome, magia: c.concentracao, cd });
      }
    } else {
      pv = Math.min(max, pv + n);
    }

    atualizar((e) => {
      const alvo = e.combatentes.find((x) => x.id === c.id);
      if (alvo) { alvo.pv = pv; alvo.pvTemp = pvTemp; }
      return e;
    });
    setAjustes((a) => ({ ...a, [c.id]: "" }));
    if (c.fichaId) {
      api(`/api/dados/fichas/${c.fichaId}`, "PATCH", { pvAtual: pv, pvTemp }).catch(() => {});
    }
  }

  function perderConcentracao(alerta) {
    mudar(alerta.id, "concentracao", "");
    if (alerta.fichaId) api(`/api/dados/fichas/${alerta.fichaId}`, "PATCH", { concentracao: "" }).catch(() => {});
    setAlertaConc(null);
  }

  return (
    <main className="painel painel-iniciativa">
      <Topo icone="🎲" titulo="Iniciativa" sessao={sessao}>
        <button type="button" className="botao sec mini" onClick={abrirMusicaCombate} title="Abrir músicas e cenas de combate">
          <Icone nome="som" tamanho={15} /> Som + música
        </button>
        <button type="button" className="botao sec mini" onClick={() => setModalEvolucao(true)} title="Conduzir a evolução de nível dos personagens">
          <Icone nome="inspiracao" tamanho={15} /> Evolução
        </button>
        <button type="button" className="botao sec mini" onClick={() => setModalEscudo(true)}>
          <Icone nome="ca" tamanho={15} /> Escudo 5e
        </button>
        <button type="button" className="botao sec mini" onClick={() => setModalAnuncio(true)}>
          <Icone nome="alerta" tamanho={15} /> Anunciar
        </button>
        <Link href="/combate" className="botao sec" target="_blank">Ver como jogadores</Link>
        {lista.length > 0 && (
          <button className={`botao ${confirmarEncerrar ? "perigo" : "sec"}`} onClick={pedirEncerrar}>
            {confirmarEncerrar ? "Confirmar encerramento?" : "Encerrar combate"}
          </button>
        )}
      </Topo>

      {alertaConc && (
        <section className="secao brilho-critico iniciativa-alerta" style={{ borderColor: "var(--alerta)" }}>
          <div className="linha esquerda" style={{ marginTop: 0 }}>
            <Icone nome="concentracao" tamanho={22} />
            <strong>{alertaConc.nome}</strong> precisa testar <b>CON CD {alertaConc.cd}</b> ({alertaConc.magia})
            <span className="espaco" />
            <button className="botao perigo mini" onClick={() => perderConcentracao(alertaConc)}>Perdeu concentração</button>
            <button className="botao sec mini" onClick={() => setAlertaConc(null)}>Manteve</button>
          </div>
        </section>
      )}

      <label className={`mostrar-jogadores iniciativa-visibilidade ${estado.mostrar ? "ligado" : ""}`}>
        <input type="checkbox" checked={!!estado.mostrar} onChange={alternarMostrar} />
        <span>
          <strong>{estado.mostrar ? "Combate visível para os jogadores" : "Combate escondido dos jogadores"}</strong>
          <small>Eles veem ordem, turno, notas públicas e estado qualitativo dos inimigos — nunca PV nem notas do mestre.</small>
        </span>
      </label>
      <SolicitacoesMestre />
      <RelogiosWidget ehMestre={true} />
      {erro && <p className="erro">{erro}</p>}

      <section className="secao iniciativa-resumo">
        <div className="turnos">
          <div><span className="suave">Rodada</span><b className="rodada-num">{estado.rodada}</b></div>
          <label className="marcar" style={{ gridColumn: "auto" }}>
            <input type="checkbox" checked={pularCaidos} onChange={(e) => setPularCaidos(e.target.checked)} />
            Pular NPCs caídos
          </label>
          <div className="linha">
            <button className={`botao ${estado.ativo ? "perigo" : ""}`} onClick={alternarAtivo} disabled={!lista.length}>{estado.ativo ? "Pausar combate" : "Iniciar combate"}</button>
            <button className="botao sec" onClick={() => avancar(-1)} disabled={!lista.length || !estado.ativo}>◀ Voltar</button>
            <button className="botao" onClick={() => avancar(1)} disabled={!lista.length || !estado.ativo}>Próximo turno ▶</button>
          </div>
        </div>
        {lista[estado.turno] && <p className="vez">Vez de <b>{lista[estado.turno].nome}</b></p>}
        <p className="atalhos-mestre">Atalhos: <kbd>Alt</kbd> + <kbd>→</kbd> próximo turno · <kbd>Alt</kbd> + <kbd>←</kbd> voltar · <kbd>Alt</kbd> + <kbd>S</kbd> sons rápidos</p>
      </section>

      <section className="secao iniciativa-combatentes">
        {lista.length === 0 && <p className="vazio">Nenhum combatente. Adicione abaixo para começar.</p>}
        {lista.length > 0 && (
          <>
            <div className="linha esquerda" style={{ marginTop: 0 }}>
              <button className="botao sec mini" onClick={ordenar}>Reordenar por iniciativa</button>
              {qtdOcultos > 0 && (
                <button className="botao revelar mini" onClick={revelarTodos}>
                  <Icone nome="olho" tamanho={16} /> Revelar todos ({qtdOcultos})
                </button>
              )}
            </div>
            <ol className="combate">
              {lista.map((c, i) => {
                const pct = c.pv === "" || !c.pvMax ? null : Math.max(0, Math.min(100, (c.pv / c.pvMax) * 100));
                const pvTemp = Number(c.pvTemp) || 0;
                return (
                  <li key={c.id} className={`combatente ${i === estado.turno ? "vez-atual" : ""} ${c.pv === 0 ? "caido" : ""} ${c.tipo}`}>
                    <input className="campo ini" type="number" title="Iniciativa" value={c.iniciativa}
                      onChange={(e) => mudar(c.id, "iniciativa", Number(e.target.value))} />
                    <div className="info">
                      <input className="campo nome" value={c.nome} onChange={(e) => mudar(c.id, "nome", e.target.value)} />
                      <small className="suave-min">
                        {c.tipo === "pj" ? "personagem" : "NPC"} · bônus {comSinal(Number(c.bonus) || 0)}
                        {c.ca !== "" && c.ca != null ? ` · CA ${c.ca}` : ""}
                        {c.oculto ? " · oculto" : ""}
                      </small>
                      {pct !== null && <div className="barra"><span style={{ width: `${pct}%` }} /></div>}
                      <div className="chips pequenos">
                        {(c.estados || []).map((id) => {
                          const cond = CONDICOES.find((x) => x.id === id);
                          return cond && (
                            <button key={id} className="chip ativo" onClick={() => alternarEstado(c, id)} title={`${cond.efeitos.join(" ")} (clique para remover)`}>
                              {cond.nome} ✕
                            </button>
                          );
                        })}
                        <select className="campo add-condicao" value="" onChange={(e) => e.target.value && alternarEstado(c, e.target.value)}>
                          <option value="">+ condição</option>
                          {CONDICOES.filter((x) => !(c.estados || []).includes(x.id)).map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                        </select>
                      </div>
                      <div className="grade-campos" style={{ gap: ".35rem", marginTop: ".25rem" }}>
                        <input className="campo cond" placeholder="Concentrando em…" value={c.concentracao || ""}
                          onChange={(e) => {
                            mudar(c.id, "concentracao", e.target.value);
                            if (c.fichaId) api(`/api/dados/fichas/${c.fichaId}`, "PATCH", { concentracao: e.target.value }).catch(() => {});
                          }} />
                        <input className="campo cond" placeholder="Nota pública (jogadores veem)" value={c.notaPublica || ""}
                          onChange={(e) => mudar(c.id, "notaPublica", e.target.value)} />
                        <input className="campo cond" style={{ borderStyle: "dashed" }} placeholder="Nota do mestre (secreta)" value={c.notaMestre || ""}
                          onChange={(e) => mudar(c.id, "notaMestre", e.target.value)} />
                      </div>
                    </div>
                    <div className="vida">
                      {c.pv !== "" ? (
                        <b>
                          {c.pv}/{c.pvMax}
                          {pvTemp > 0 && <span style={{ color: "var(--magia)", fontSize: ".85em" }}> (+{pvTemp})</span>}
                        </b>
                      ) : <span className="suave-min">sem PV</span>}
                      {c.pv !== "" && (
                        <div className="ajuste">
                          <input className="campo" type="number" min="0" placeholder="qtd" value={ajustes[c.id] || ""}
                            onChange={(e) => setAjustes((a) => ({ ...a, [c.id]: e.target.value }))}
                            onKeyDown={(e) => e.key === "Enter" && aplicarPv(c, -1)} />
                          <button className="botao perigo" onClick={() => aplicarPv(c, -1)} title="Dano">−</button>
                          <button className="botao sec mini" onClick={() => aplicarPv(c, -1, 0.5)} title="Metade do dano (resistência)">½</button>
                          <button className="botao sec mini" onClick={() => aplicarPv(c, -1, 2)} title="Dobro do dano (vulnerabilidade)">2×</button>
                          <button className="botao" onClick={() => aplicarPv(c, 1)} title="Cura">+</button>
                        </div>
                      )}
                    </div>
                    <div className="acoes-combatente">
                      <button className={`botao sec ${c.oculto ? "apagado" : ""}`} onClick={() => mudar(c.id, "oculto", !c.oculto)}
                        title={c.oculto ? "Oculto (clique para mostrar)" : "Visível (clique para esconder)"}>
                        <Icone nome={c.oculto ? "olhoOff" : "olho"} tamanho={16} />
                      </button>
                      <button className="botao sec" onClick={() => remover(c.id)} title="Remover">
                        <Icone nome="fechar" tamanho={16} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>

      <section className="secao iniciativa-adicionar">
        <h2>Adicionar ao combate</h2>
        <div className="linha esquerda">
          <button className="botao" onClick={adicionarPersonagens}>+ Personagens dos jogadores</button>
        </div>
        <p className="suave-min">Inimigos entram ocultos por padrão. Use os dados físicos e informe o total da iniciativa após somar o bônus.</p>

        <div className="grade-campos">
          <label className="rotulo largo"><span>Nome</span>
            <input className="campo" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && adicionarManual()} placeholder="Ex.: Lobo" />
          </label>
          <label className="rotulo"><span>Bônus de iniciativa</span>
            <input className="campo" type="number" value={novo.bonus} onChange={(e) => setNovo({ ...novo, bonus: e.target.value })} />
          </label>
          <label className="rotulo"><span>Iniciativa total (dado físico + bônus)</span>
            <input className="campo" type="number" value={novo.iniciativa ?? ""} onChange={(e) => setNovo({ ...novo, iniciativa: e.target.value })} placeholder="Informe após rolar" />
          </label>
          <label className="rotulo"><span>PV</span>
            <input className="campo" type="number" value={novo.pvMax} onChange={(e) => setNovo({ ...novo, pvMax: e.target.value })} />
          </label>
          <label className="rotulo"><span>CA</span>
            <input className="campo" type="number" value={novo.ca} onChange={(e) => setNovo({ ...novo, ca: e.target.value })} />
          </label>
          <label className="rotulo"><span>Quantidade</span>
            <input className="campo" type="number" min="1" max="20" value={novo.qtd} onChange={(e) => setNovo({ ...novo, qtd: e.target.value })} />
          </label>
        </div>
        <div className="linha esquerda">
          <button className="botao" onClick={adicionarManual}>+ Adicionar (oculto)</button>
          {npcs.length > 0 && (
            <>
              <span className="suave-min">ou do cadastro:</span>
              <select className="campo curto" value={npcEscolhido} onChange={(e) => setNpcEscolhido(e.target.value)}>
                <option value="">Escolha um NPC…</option>
                {npcs.map((n) => <option key={n.id} value={n.id}>{n.nome}</option>)}
              </select>
              <button className="botao sec" onClick={adicionarNpc} disabled={!npcEscolhido}>+ NPC (oculto)</button>
            </>
          )}
        </div>
      </section>

      <EscudoMestreModal aberto={modalEscudo} aoFechar={() => setModalEscudo(false)} />
      <PainelEvolucaoMestre aberto={modalEvolucao} aoFechar={() => setModalEvolucao(false)} combateAtivo={!!estado.ativo} />

      <Modal
        aberto={modalAnuncio}
        titulo="Anunciar para a Mesa"
        aoFechar={() => setModalAnuncio(false)}
        rodape={
          <>
            <button type="button" className="botao sec" onClick={() => setModalAnuncio(false)}>Cancelar</button>
            <button
              type="button"
              className="botao"
              onClick={async () => {
                if (!anuncio.titulo.trim() && !anuncio.mensagem.trim()) return;
                await api("/api/anuncio", "POST", { tipo: "aviso", ...anuncio }).catch((e) => setErro(e.message));
                setAnuncio({ titulo: "", mensagem: "" });
                setModalAnuncio(false);
              }}
            >
              Enviar para todos
            </button>
          </>
        }
      >
        <div className="formulario">
          <label className="rotulo largo"><span>Título</span><input className="campo" value={anuncio.titulo} onChange={(e) => setAnuncio({ ...anuncio, titulo: e.target.value })} placeholder="Ex.: Algo surge nas sombras…" /></label>
          <label className="rotulo largo"><span>Mensagem</span><textarea className="campo" rows={3} value={anuncio.mensagem} onChange={(e) => setAnuncio({ ...anuncio, mensagem: e.target.value })} placeholder="Aviso importante para todos os jogadores!" /></label>
        </div>
      </Modal>
    </main>
  );
}
