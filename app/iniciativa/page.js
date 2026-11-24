"use client";
// Controle de combate (só o mestre).
// Guarda a ordem de iniciativa, a rodada, de quem é a vez e os PV de cada combatente.
import Link from "next/link";
import { useEffect, useState } from "react";
import Topo from "../../components/Topo";
import { api, comSinal, modificador, rolar, useAtraso, useEventos, useSessao } from "../../lib/cliente";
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
  const [ajustes, setAjustes] = useState({}); // valor digitado de dano/cura por combatente

  useEffect(() => {
    if (!sessao) return;
    api("/api/iniciativa").then(setEstado).catch((e) => setErro(e.message));
    api("/api/dados/npcs").then(setNpcs).catch(() => {});
  }, [sessao]);

  // Tempo real: se um jogador mudar os PV na própria ficha, o combate acompanha.
  useEventos(async (ev) => {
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
        const igual = Number(f.pvAtual) === Number(c.pv) && JSON.stringify(estadosFicha) === JSON.stringify(c.estados || []);
        if (igual) return c;
        mudou = true;
        return { ...c, pv: Number(f.pvAtual) || 0, pvMax: Number(f.pvMax) || c.pvMax, estados: estadosFicha };
      });
      if (!mudou) return atual;
      const novo = { ...atual, combatentes };
      salvarDepois(novo);
      return novo;
    });
  }, !!sessao);

  const salvarDepois = useAtraso((e) => api("/api/iniciativa", "PUT", e).catch((x) => setErro(x.message)), 400);

  function atualizar(mudar) {
    setEstado((atual) => {
      const novoEstado = mudar(structuredClone(atual));
      salvarDepois(novoEstado);
      return novoEstado;
    });
  }

  if (!sessao || !estado) return <main className="centro"><p className="suave">{erro || "Carregando…"}</p></main>;

  const lista = estado.combatentes;

  // ----- Adicionar combatentes -----
  function adicionar(combatentes) {
    atualizar((e) => {
      const atualNaVez = e.combatentes[e.turno]?.id;
      e.combatentes.push(...combatentes);
      e.combatentes.sort(porIniciativa);
      // Mantém a vez com quem já estava jogando.
      const pos = e.combatentes.findIndex((c) => c.id === atualNaVez);
      e.turno = pos >= 0 ? pos : 0;
      return e;
    });
  }

  function criarCombatente(base, i, total) {
    const bonus = Number(base.bonus) || 0;
    const pv = base.pvMax === "" || base.pvMax == null ? "" : Number(base.pvMax);
    return {
      id: idLocal(),
      nome: total > 1 ? `${base.nome} ${i + 1}` : base.nome,
      tipo: base.tipo || "npc",
      bonus,
      iniciativa: rolar(20) + bonus,
      pv, pvMax: pv,
      ca: base.ca,
      condicoes: "",
      fichaId: base.fichaId,
    };
  }

  function adicionarManual() {
    if (!novo.nome.trim()) return;
    const qtd = Math.max(1, Math.min(20, Number(novo.qtd) || 1));
    adicionar(Array.from({ length: qtd }, (_, i) => criarCombatente(novo, i, qtd)));
    setNovo({ nome: "", bonus: 0, pvMax: "", ca: "", qtd: 1 });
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
      ...criarCombatente({ nome: f.nome, bonus: modificador(f.atributos?.des), ca: f.ca, pvMax: f.pvMax, tipo: "pj", fichaId: f.id }, 0, 1),
      pv: Number(f.pvAtual) || 0,
      estados: f.condicoes || [],
    }));
    if (novos.length) adicionar(novos);
  }

  // ----- Turnos -----
  const avancar = (passo) => atualizar((e) => {
    if (!e.combatentes.length) return e;
    let t = e.turno + passo;
    if (t >= e.combatentes.length) { t = 0; e.rodada += 1; }
    if (t < 0) {
      if (e.rodada <= 1) t = 0;
      else { t = e.combatentes.length - 1; e.rodada -= 1; }
    }
    e.turno = t;
    return e;
  });

  const ordenar = () => atualizar((e) => {
    const atual = e.combatentes[e.turno]?.id;
    e.combatentes.sort(porIniciativa);
    e.turno = Math.max(0, e.combatentes.findIndex((c) => c.id === atual));
    return e;
  });

  const encerrar = () => atualizar(() => ({ rodada: 1, turno: 0, mostrar: false, combatentes: [] }));
  const alternarMostrar = () => atualizar((e) => ({ ...e, mostrar: !e.mostrar }));

  // ----- Edição de cada combatente -----
  const mudar = (id, campo, valor) => atualizar((e) => {
    const c = e.combatentes.find((x) => x.id === id);
    if (c) c[campo] = valor;
    return e;
  });

  // Liga/desliga uma condição. Em personagens de jogador, atualiza a ficha também.
  function alternarEstado(c, id) {
    const atual = c.estados || [];
    const novos = atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id];
    mudar(c.id, "estados", novos);
    if (c.fichaId) api(`/api/dados/fichas/${c.fichaId}`, "PUT", { condicoes: novos }).catch(() => {});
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

  function aplicarPv(c, sinal) {
    const n = Math.abs(Number(ajustes[c.id]) || 0);
    if (!n || c.pv === "") return;
    const max = Number(c.pvMax) || Infinity;
    const pv = Math.max(0, Math.min(max, Number(c.pv) + sinal * n));
    mudar(c.id, "pv", pv);
    setAjustes((a) => ({ ...a, [c.id]: "" }));
    // Personagem de jogador: atualiza a ficha também, para o jogador ver no celular.
    if (c.fichaId) api(`/api/dados/fichas/${c.fichaId}`, "PUT", { pvAtual: pv }).catch(() => {});
  }

  return (
    <main className="painel">
      <Topo icone="🎲" titulo="Iniciativa" sessao={sessao}>
        <Link href="/combate" className="botao sec" target="_blank">Ver como os jogadores</Link>
        {lista.length > 0 && <button className="botao sec" onClick={encerrar}>Encerrar combate</button>}
      </Topo>

      <label className={`mostrar-jogadores ${estado.mostrar ? "ligado" : ""}`}>
        <input type="checkbox" checked={!!estado.mostrar} onChange={alternarMostrar} />
        <span>
          <strong>{estado.mostrar ? "👁 Combate visível para os jogadores" : "🙈 Combate escondido dos jogadores"}</strong>
          <small>Eles veem a ordem, de quem é a vez e se os inimigos estão ilesos, feridos ou muito feridos — nunca os números.</small>
        </span>
      </label>
      {erro && <p className="erro">{erro}</p>}

      <section className="secao">
        <div className="turnos">
          <div><span className="suave">Rodada</span><b className="rodada-num">{estado.rodada}</b></div>
          <div className="linha">
            <button className="botao sec" onClick={() => avancar(-1)} disabled={!lista.length}>◀ Voltar</button>
            <button className="botao" onClick={() => avancar(1)} disabled={!lista.length}>Próximo turno ▶</button>
          </div>
        </div>
        {lista[estado.turno] && <p className="vez">Vez de <b>{lista[estado.turno].nome}</b></p>}
      </section>

      <section className="secao">
        {lista.length === 0 && <p className="vazio">Nenhum combatente. Adicione abaixo para começar.</p>}
        {lista.length > 0 && (
          <>
            <div className="linha"><button className="botao sec" onClick={ordenar}>Reordenar por iniciativa</button></div>
            <ol className="combate">
              {lista.map((c, i) => {
                const pct = c.pv === "" || !c.pvMax ? null : Math.max(0, Math.min(100, (c.pv / c.pvMax) * 100));
                return (
                  <li key={c.id} className={`combatente ${i === estado.turno ? "vez-atual" : ""} ${c.pv === 0 ? "caido" : ""} ${c.tipo}`}>
                    <input className="campo ini" type="number" title="Iniciativa" value={c.iniciativa}
                      onChange={(e) => mudar(c.id, "iniciativa", Number(e.target.value))} />
                    <div className="info">
                      <input className="campo nome" value={c.nome} onChange={(e) => mudar(c.id, "nome", e.target.value)} />
                      <small className="suave-min">
                        {c.tipo === "pj" ? "personagem" : "NPC"} · bônus {comSinal(Number(c.bonus) || 0)}{c.ca !== "" && c.ca != null ? ` · CA ${c.ca}` : ""}
                      </small>
                      {pct !== null && <div className="barra"><span style={{ width: `${pct}%` }} /></div>}
                      <div className="chips pequenos">
                        {(c.estados || []).map((id) => {
                          const cond = CONDICOES.find((x) => x.id === id);
                          return cond && (
                            <button key={id} className="chip ativo" onClick={() => alternarEstado(c, id)} title={`${cond.efeitos.join(" ")} (clique para remover)`}>
                              {cond.icone} {cond.nome} ✕
                            </button>
                          );
                        })}
                        <select className="campo add-condicao" value="" onChange={(e) => e.target.value && alternarEstado(c, e.target.value)}>
                          <option value="">+ condição</option>
                          {CONDICOES.filter((x) => !(c.estados || []).includes(x.id)).map((x) => <option key={x.id} value={x.id}>{x.icone} {x.nome}</option>)}
                        </select>
                      </div>
                      <input className="campo cond" placeholder="Observações (concentração, alvo de magia…)" value={c.condicoes}
                        onChange={(e) => mudar(c.id, "condicoes", e.target.value)} />
                    </div>
                    <div className="vida">
                      {c.pv !== "" ? <b>{c.pv}/{c.pvMax}</b> : <span className="suave-min">sem PV</span>}
                      {c.pv !== "" && (
                        <div className="ajuste">
                          <input className="campo" type="number" min="0" placeholder="qtd" value={ajustes[c.id] || ""}
                            onChange={(e) => setAjustes((a) => ({ ...a, [c.id]: e.target.value }))} />
                          <button className="botao perigo" onClick={() => aplicarPv(c, -1)} title="Dano">−</button>
                          <button className="botao" onClick={() => aplicarPv(c, 1)} title="Cura">+</button>
                        </div>
                      )}
                    </div>
                    <div className="acoes-combatente">
                      <button className={`botao sec ${c.oculto ? "apagado" : ""}`} onClick={() => mudar(c.id, "oculto", !c.oculto)}
                        title={c.oculto ? "Escondido dos jogadores (clique para mostrar)" : "Visível para os jogadores (clique para esconder)"}>
                        {c.oculto ? "🙈" : "👁"}
                      </button>
                      <button className="botao sec" onClick={() => remover(c.id)} title="Remover">✕</button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>

      <section className="secao">
        <h2>Adicionar ao combate</h2>
        <div className="linha esquerda">
          <button className="botao" onClick={adicionarPersonagens}>+ Personagens dos jogadores</button>
        </div>
        <p className="suave-min">A iniciativa é rolada automaticamente (d20 + bônus). Você pode mudar o número depois.</p>

        <div className="grade-campos">
          <label className="rotulo largo"><span>Nome</span>
            <input className="campo" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && adicionarManual()} placeholder="Ex.: Lobo" />
          </label>
          <label className="rotulo"><span>Bônus de iniciativa</span>
            <input className="campo" type="number" value={novo.bonus} onChange={(e) => setNovo({ ...novo, bonus: e.target.value })} />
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
          <button className="botao" onClick={adicionarManual}>+ Adicionar</button>
          {npcs.length > 0 && (
            <>
              <span className="suave-min">ou do cadastro:</span>
              <select className="campo curto" value={npcEscolhido} onChange={(e) => setNpcEscolhido(e.target.value)}>
                <option value="">Escolha um NPC…</option>
                {npcs.map((n) => <option key={n.id} value={n.id}>{n.nome}</option>)}
              </select>
              <button className="botao sec" onClick={adicionarNpc} disabled={!npcEscolhido}>+ NPC</button>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
