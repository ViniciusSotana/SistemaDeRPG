"use client";
// Gerador de encontros (só o mestre).
// Consome /api/encontros (server-only) para manter tabelas e criaturas fora do bundle dos jogadores.
import { useEffect, useState } from "react";
import Topo from "../../components/Topo";
import { api, rolar, useSessao } from "../../lib/cliente";

const NOMES_ND = { 0.125: "1/8", 0.25: "1/4", 0.5: "1/2" };
const nd = (cr) => NOMES_ND[cr] ?? String(cr);
const COR = ["#6fbf73", "#d9c24a", "#e08a3a", "#e05a5a"];
const idLocal = () => Math.random().toString(36).slice(2, 10);

function ListaCriaturas({ grupo }) {
  return (
    <ul className="enc-lista">
      {grupo.map((g) => (
        <li key={g.c.id}>
          <b>{g.qtd}× {g.qtd > 1 ? g.c.plural : g.c.nome}</b>
          {g.c.en && <span className="suave-min"> ({g.c.en})</span>}
          <span className="enc-meta">ND {nd(g.c.cr)} · {g.c.xp} XP · CA {g.c.ca} · PV {g.c.pv}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Encontros() {
  const sessao = useSessao({ soMestre: true });
  const [meta, setMeta] = useState(null);
  const [aba, setAba] = useState("xp");
  const [nivel, setNivel] = useState(3);
  const [jogadores, setJogadores] = useState(4);
  const [dificuldade, setDificuldade] = useState(1);
  const [ambiente, setAmbiente] = useState("dia");
  const [resultado, setResultado] = useState(null);
  const [aviso, setAviso] = useState("");
  const [fichasInfo, setFichasInfo] = useState("");
  const [enviado, setEnviado] = useState("");
  const [ocupado, setOcupado] = useState(false);

  // Tabela do livro
  const [periodo, setPeriodo] = useState("dia");
  const [local, setLocal] = useState("estrada");
  const [teste, setTeste] = useState(null);
  const [linha, setLinha] = useState(null);
  const [avaliacao, setAvaliacao] = useState(null);

  useEffect(() => {
    if (!sessao?.mestre) return;
    api("/api/encontros").then(setMeta).catch((e) => setAviso(e.message));
  }, [sessao]);

  useEffect(() => { setEnviado(""); }, [resultado, linha]);

  if (!sessao || !meta) return <main className="centro"><p className="suave">{aviso || "Carregando…"}</p></main>;

  const n = Math.min(20, Math.max(1, Number(nivel) || 1));
  const qtd = Math.min(12, Math.max(1, Number(jogadores) || 1));
  const lim = (meta.LIMITES_XP[n - 1] || meta.LIMITES_XP[0]).map((x) => x * qtd);

  async function usarMesa() {
    try {
      const fichas = (await api("/api/dados/fichas")).filter((f) => f.dono);
      if (!fichas.length) return setFichasInfo("Nenhuma ficha de jogador encontrada.");
      const niveis = fichas.map((f) => Number(f.nivel) || 1);
      const media = Math.round(niveis.reduce((a, b) => a + b, 0) / niveis.length);
      setNivel(media); setJogadores(fichas.length);
      setFichasInfo(niveis.every((x) => x === niveis[0])
        ? `${fichas.length} fichas, todas no nível ${niveis[0]}.`
        : `${fichas.length} fichas, níveis ${niveis.join(", ")} (usei a média, ${media}).`);
    } catch (e) { setFichasInfo(e.message); }
  }

  async function gerar() {
    setAviso(""); setOcupado(true);
    try {
      const d = await api("/api/encontros", "POST", { modo: "gerar", nivel: n, jogadores: qtd, dificuldade, ambiente });
      if (!d.resultado) setAviso("Não achei criaturas que fechem essa dificuldade nesse ambiente. Tente outra dificuldade ou \"Qualquer lugar\".");
      setResultado(d.resultado);
    } catch (e) { setAviso(e.message); }
    finally { setOcupado(false); }
  }

  // Manda as criaturas para o controle de combate, já ocultas para evitar spoiler acidental.
  async function enviarParaIniciativa(grupo) {
    try {
      const estado = await api("/api/iniciativa");
      const novos = [];
      for (const g of grupo) {
        for (let i = 0; i < g.qtd; i++) {
          const bonus = Number(g.c.des) || 0;
          novos.push({
            id: idLocal(),
            nome: g.qtd > 1 ? `${g.c.nome} ${i + 1}` : g.c.nome,
            tipo: "npc",
            bonus,
            iniciativa: rolar(20) + bonus,
            pv: g.c.pv,
            pvMax: g.c.pv,
            pvTemp: 0,
            ca: g.c.ca,
            oculto: true,
            notaPublica: "",
            notaMestre: "",
            condicoes: "",
            estados: [],
          });
        }
      }
      const vezId = estado.combatentes[estado.turno]?.id;
      const todos = [...estado.combatentes, ...novos].sort(
        (a, b) => (Number(b.iniciativa) || 0) - (Number(a.iniciativa) || 0) || (Number(b.bonus) || 0) - (Number(a.bonus) || 0)
      );
      const pos = todos.findIndex((c) => c.id === vezId);
      await api("/api/iniciativa", "PUT", { ...estado, combatentes: todos, turno: pos >= 0 ? pos : 0 });
      setEnviado(`${novos.length} criatura(s) enviadas para a Iniciativa (ocultas até você revelar).`);
    } catch (e) { setEnviado("Erro: " + e.message); }
  }

  function verificar() {
    const min = local === "estrada" ? 18 : 15;
    const r = rolar(20);
    setTeste({ d20: r, min, ocorre: r >= min });
    setLinha(null);
    setAvaliacao(null);
  }

  async function rolarTabela() {
    setAviso(""); setOcupado(true);
    try {
      const d = await api("/api/encontros", "POST", { modo: "tabela", periodo, nivel: n, jogadores: qtd });
      setLinha(d.linha);
      setAvaliacao(d.avaliacao);
    } catch (e) { setAviso(e.message); }
    finally { setOcupado(false); }
  }

  const dif = resultado ? resultado.dificuldade : null;

  return (
    <main className="painel enc">
      <Topo icone="🎲" titulo="Encontros" sessao={sessao} />

      <div className="abas" role="tablist">
        <button role="tab" aria-selected={aba === "xp"} className={`aba ${aba === "xp" ? "ativa" : ""}`} onClick={() => setAba("xp")}>Montar por nível</button>
        <button role="tab" aria-selected={aba === "livro"} className={`aba ${aba === "livro" ? "ativa" : ""}`} onClick={() => setAba("livro")}>Tabela de Baróvia</button>
      </div>

      {aba === "xp" && (
        <>
          <section className="secao">
            <h2>Seu grupo</h2>
            <div className="grade-campos">
              <label className="rotulo"><span>Nível dos jogadores (1 a 20)</span>
                <input className="campo" type="number" min="1" max="20" value={nivel} onChange={(e) => setNivel(e.target.value)} />
              </label>
              <label className="rotulo"><span>Quantidade de jogadores</span>
                <input className="campo" type="number" min="1" max="12" value={jogadores} onChange={(e) => setJogadores(e.target.value)} />
              </label>
              <label className="rotulo"><span>Onde estão</span>
                <select className="campo" value={ambiente} onChange={(e) => setAmbiente(e.target.value)}>
                  {meta.AMBIENTES.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
                </select>
              </label>
            </div>
            <div className="linha" style={{ marginTop: ".6rem" }}>
              <button className="botao sec" onClick={usarMesa}>Usar as fichas da mesa</button>
              {fichasInfo && <span className="suave-min">{fichasInfo}</span>}
            </div>

            <h2 style={{ marginTop: "1rem" }}>Dificuldade</h2>
            <div className="enc-dif">
              {meta.DIFICULDADES.map((d) => (
                <button key={d.id} className={`botao sec ${dificuldade === d.id ? "ativa" : ""}`} style={dificuldade === d.id ? { borderColor: COR[d.id], boxShadow: `0 0 0 1px ${COR[d.id]}` } : undefined}
                  onClick={() => setDificuldade(d.id)}>
                  <b style={{ color: COR[d.id] }}>{d.nome}</b>
                  <small>{lim[d.id]} XP</small>
                </button>
              ))}
            </div>
            <p className="suave-min">{meta.DIFICULDADES[dificuldade].dica} Os XP acima são o orçamento do grupo todo para cada dificuldade.</p>

            <button className="botao" disabled={ocupado} onClick={gerar}>{ocupado ? "Gerando…" : "🎲 Gerar encontro"}</button>
            {aviso && <p className="erro">{aviso}</p>}
          </section>

          {resultado && (
            <section className="secao enc-resultado" style={{ borderColor: dif >= 0 ? COR[dif] : undefined }}>
              <div className="enc-cab">
                <h2>Encontro sugerido</h2>
                <span className="enc-selo" style={{ background: dif >= 0 ? COR[dif] : "var(--borda)" }}>{dif >= 0 ? meta.DIFICULDADES[dif].nome : "Muito fácil"}</span>
              </div>
              <ListaCriaturas grupo={resultado.grupo} />
              <p className="suave-min">
                XP das criaturas: {resultado.bruto} × {resultado.mult} (multiplicador por {resultado.total} criatura{resultado.total > 1 ? "s" : ""}) = <b>{resultado.ajustado} XP ajustado</b>.
                {" "}Cada jogador ganha {Math.floor(resultado.bruto / qtd)} XP se vencerem.
              </p>
              <div className="linha">
                <button className="botao" disabled={ocupado} onClick={gerar}>🎲 Gerar outro</button>
                <button className="botao sec" onClick={() => enviarParaIniciativa(resultado.grupo)}>⚔️ Enviar para a Iniciativa (oculto)</button>
              </div>
              {enviado && <p className="suave-min" role="status">{enviado}</p>}
            </section>
          )}
        </>
      )}

      {aba === "livro" && (
        <>
          <section className="secao">
            <h2>Encontros aleatórios de Baróvia</h2>
            <p className="suave-min">Pelo livro: a cada 30 minutos na estrada ou no ermo, role um d20. Na estrada, 18 ou mais traz um encontro; no ermo, 15 ou mais. Depois role d12 + d8 na tabela do dia ou da noite.</p>
            <div className="grade-campos">
              <label className="rotulo"><span>Quando</span>
                <select className="campo" value={periodo} onChange={(e) => { setPeriodo(e.target.value); setLinha(null); setAvaliacao(null); }}>
                  <option value="dia">De dia</option><option value="noite">À noite</option>
                </select>
              </label>
              <label className="rotulo"><span>Onde</span>
                <select className="campo" value={local} onChange={(e) => { setLocal(e.target.value); setTeste(null); setLinha(null); setAvaliacao(null); }}>
                  <option value="estrada">Na estrada (18+)</option><option value="ermo">No ermo (15+)</option>
                </select>
              </label>
            </div>
            <div className="linha" style={{ marginTop: ".6rem" }}>
              <button className="botao" onClick={verificar}>🎲 Verificar (30 min)</button>
              <button className="botao sec" disabled={ocupado} onClick={rolarTabela}>Já tem encontro: rolar na tabela</button>
            </div>
            {teste && (
              <p role="status" style={{ marginTop: ".6rem" }}>
                d20 = <b>{teste.d20}</b> — {teste.ocorre ? <b style={{ color: "var(--alerta)" }}>há um encontro!</b> : <span className="suave">nada acontece desta vez (precisava de {teste.min}+).</span>}
                {teste.ocorre && !linha && <> <button className="botao" onClick={rolarTabela}>Rolar na tabela</button></>}
              </p>
            )}
          </section>

          {linha && (
            <section className="secao enc-resultado">
              <div className="enc-cab">
                <h2>{linha.nome}</h2>
                <span className="enc-selo" style={{ background: "var(--destaque)", color: "var(--destaque-texto)" }}>d12+d8 = {linha.rolagem}</span>
              </div>
              {linha.criaturas.length > 0 && <ListaCriaturas grupo={linha.criaturas} />}
              {linha.nota && <p>{linha.nota}</p>}
              {avaliacao && (
                <p className="suave-min">
                  Para {qtd} jogador(es) no nível {n}: {avaliacao.ajustado} XP ajustado — {avaliacao.dificuldade >= 0 ? meta.DIFICULDADES[avaliacao.dificuldade].nome : "muito fácil"}. Ajuste o nível e a quantidade na outra aba.
                </p>
              )}
              <div className="linha">
                <button className="botao" disabled={ocupado} onClick={rolarTabela}>🎲 Rolar de novo</button>
                {linha.criaturas.length > 0 && <button className="botao sec" onClick={() => enviarParaIniciativa(linha.criaturas)}>⚔️ Enviar para a Iniciativa (oculto)</button>}
              </div>
              {enviado && <p className="suave-min" role="status">{enviado}</p>}
            </section>
          )}
        </>
      )}
    </main>
  );
}
