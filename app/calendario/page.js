"use client";
// Calendário Baroviano: data atual da campanha, fase da lua de cada dia e eventos marcados.
// Jogadores veem a data, a lua e os eventos liberados; o mestre avança o tempo e anota eventos.
import { useCallback, useEffect, useState } from "react";
import Topo from "../../components/Topo";
import Lua from "../../components/Lua";
import { api, useEventos, useSessao } from "../../lib/cliente";
import {
  LUAS, PERIODOS, FASES, diaAbsoluto, diasAte, diasPorLua, faseDaLua, formatarData, somarDias,
} from "../../lib/calendario";

export default function Calendario() {
  const sessao = useSessao();
  const [estado, setEstado] = useState(null);
  const [vista, setVista] = useState(null); // { ano, lua } da página do calendário que está aberta
  const [selecionado, setSelecionado] = useState(null); // dia clicado
  const [erro, setErro] = useState("");

  const carregar = useCallback(() => api("/api/calendario").then((e) => {
    setEstado(e);
    setVista((v) => v || { ano: e.ano, lua: e.lua });
  }).catch((x) => setErro(x.message)), []);
  useEffect(() => { if (sessao) carregar(); }, [sessao, carregar]);
  useEventos((ev) => { if (ev.colecao === "calendario" || ev.tipo === "reconectado") carregar(); }, !!sessao);

  if (!sessao || !estado || !vista) return <main className="centro"><p className="suave">{erro || "Carregando…"}</p></main>;

  const mestre = sessao.mestre;
  const n = diasPorLua(estado);
  const hoje = { ano: estado.ano, lua: estado.lua, dia: estado.dia };
  const faseHoje = faseDaLua(estado.dia, n);
  const periodo = PERIODOS.find((x) => x.id === estado.periodo) || PERIODOS[1];
  const diasEmBarovia = estado.chegada ? diaAbsoluto(hoje, n) - diaAbsoluto(estado.chegada, n) + 1 : null;
  const proxCheia = diasAte(estado, 4);
  const proxNova = diasAte(estado, 0);

  async function salvar(mudancas) {
    try {
      const novo = await api("/api/calendario", "PUT", { ...estado, ...mudancas });
      setEstado(novo);
    } catch (x) {
      setErro(x.message);
    }
  }

  const irPara = (data) => salvar({ ...data });
  const avancarDias = (k) => irPara(somarDias(hoje, k, n));
  function avancarPeriodo() {
    const i = PERIODOS.findIndex((x) => x.id === estado.periodo);
    if (i === PERIODOS.length - 1) salvar({ ...somarDias(hoje, 1, n), periodo: PERIODOS[0].id });
    else salvar({ periodo: PERIODOS[i + 1].id });
  }

  // Navegação entre luas
  const mudarVista = (k) => {
    let { ano, lua } = vista;
    lua += k;
    if (lua < 1) { lua = 12; ano--; }
    if (lua > 12) { lua = 1; ano++; }
    setVista({ ano, lua });
    setSelecionado(null);
  };
  const eventosDoDia = (d) => estado.eventos.filter((e) => e.ano === vista.ano && e.lua === vista.lua && e.dia === d);
  const ehHoje = (d) => vista.ano === estado.ano && vista.lua === estado.lua && d === estado.dia;

  return (
    <main className="painel calendario">
      <Topo icone="📅" titulo="Calendário" sessao={sessao} />
      {erro && <p className="erro">{erro}</p>}

      {/* Hoje */}
      <section className="secao hoje">
        <Lua p={faseHoje.p} tamanho={120} titulo={faseHoje.nome} />
        <div className="hoje-info">
          <span className="suave">Hoje em Baróvia</span>
          <h2>{formatarData(hoje)}</h2>
          <p className="hoje-linha">
            <span>{periodo.icone} {periodo.nome}</span>
            <span>· {faseHoje.icone} {faseHoje.nome}</span>
            {diasEmBarovia > 0 && <span>· Dia {diasEmBarovia} em Baróvia</span>}
          </p>
          {faseHoje.jogadores && <p className="nota-lua">{faseHoje.jogadores}</p>}
          {mestre && estado.notasLuaMestre?.[faseHoje.indice] && <p className="nota-lua mestre">🔒 {estado.notasLuaMestre[faseHoje.indice]}</p>}
          <p className="suave-min">
            {faseHoje.indice !== 4 && proxCheia && <>🌕 Próxima lua cheia em {proxCheia} {proxCheia === 1 ? "dia" : "dias"}. </>}
            {faseHoje.indice !== 0 && proxNova && <>🌑 Próxima lua nova em {proxNova} {proxNova === 1 ? "dia" : "dias"}.</>}
          </p>
        </div>
      </section>

      {/* Controles do mestre */}
      {mestre && (
        <section className="secao controles-tempo">
          <div className="linha esquerda">
            <button className="botao sec" onClick={() => avancarDias(-1)}>◀ Dia anterior</button>
            <button className="botao" onClick={() => avancarDias(1)}>Próximo dia ▶</button>
            <button className="botao sec" onClick={avancarPeriodo} title="Passa para o próximo período do dia">⏩ Avançar período</button>
          </div>
          <div className="chips periodos">
            {PERIODOS.map((x) => (
              <button key={x.id} className={`chip ${x.id === estado.periodo ? "ativo" : ""}`} onClick={() => salvar({ periodo: x.id })}>
                {x.icone} {x.nome}
              </button>
            ))}
          </div>
          <details className="ajustes">
            <summary>Ajustes do calendário</summary>
            <AjustesData estado={estado} salvar={salvar} />
          </details>
        </section>
      )}

      {/* Página da lua */}
      <section className="secao">
        <div className="nav-lua">
          <button className="botao sec" onClick={() => mudarVista(-1)}>‹</button>
          <h2>{LUAS[vista.lua - 1]} de {vista.ano}</h2>
          <button className="botao sec" onClick={() => mudarVista(1)}>›</button>
        </div>
        {(vista.ano !== estado.ano || vista.lua !== estado.lua) && (
          <p className="centralizado"><button className="link" onClick={() => setVista({ ano: estado.ano, lua: estado.lua })}>Voltar para a lua atual</button></p>
        )}
        <div className="grade-dias">
          {Array.from({ length: n }, (_, i) => i + 1).map((d) => {
            const fase = faseDaLua(d, n);
            const evs = eventosDoDia(d);
            const passado = diaAbsoluto({ ...vista, dia: d }, n) < diaAbsoluto(hoje, n);
            return (
              <button key={d} className={`dia ${ehHoje(d) ? "hoje" : ""} ${passado ? "passado" : ""} ${selecionado === d ? "selecionado" : ""} ${fase.indice === 4 ? "cheia" : ""}`}
                onClick={() => setSelecionado(selecionado === d ? null : d)} title={fase.nome}>
                <span className="num">{d}</span>
                <Lua p={fase.p} tamanho={28} titulo={fase.nome} />
                {evs.length > 0 && <span className="marcas">{evs.map((e) => <i key={e.id} className={e.visivel ? "" : "oculta"} />)}</span>}
              </button>
            );
          })}
        </div>
        <p className="legenda suave-min">
          {FASES.map((f, i) => <span key={i}>{f.icone} {f.nome}</span>)}
        </p>
      </section>

      {selecionado && (
        <DiaDetalhe
          data={{ ...vista, dia: selecionado }}
          n={n}
          estado={estado}
          mestre={mestre}
          salvar={salvar}
          irPara={irPara}
          fechar={() => setSelecionado(null)}
        />
      )}
    </main>
  );
}

// Painel com detalhes do dia clicado (e, para o mestre, criar/editar eventos).
function DiaDetalhe({ data, n, estado, mestre, salvar, irPara, fechar }) {
  const fase = faseDaLua(data.dia, n);
  const eventos = estado.eventos.filter((e) => e.ano === data.ano && e.lua === data.lua && e.dia === data.dia);
  const [novo, setNovo] = useState({ titulo: "", descricao: "", visivel: false });

  const adicionar = () => {
    if (!novo.titulo.trim()) return;
    salvar({ eventos: [...estado.eventos, { ...novo, ...data }] });
    setNovo({ titulo: "", descricao: "", visivel: false });
  };
  const alterar = (id, mud) => salvar({ eventos: estado.eventos.map((e) => (e.id === id ? { ...e, ...mud } : e)) });
  const remover = (id) => salvar({ eventos: estado.eventos.filter((e) => e.id !== id) });

  return (
    <section className="secao dia-detalhe">
      <div className="dia-topo">
        <Lua p={fase.p} tamanho={64} titulo={fase.nome} />
        <div>
          <h2>{formatarData(data)}</h2>
          <p className="suave-min">{fase.icone} {fase.nome}</p>
        </div>
        <span className="espaco" />
        {mestre && <button className="botao sec" onClick={() => irPara(data)}>Definir como hoje</button>}
        <button className="botao sec" onClick={fechar}>✕</button>
      </div>

      {eventos.length === 0 && <p className="suave-min">Nada marcado neste dia.</p>}
      <ul className="eventos">
        {eventos.map((e) => (
          <li key={e.id} className={e.visivel ? "" : "oculto"}>
            <strong>{e.titulo}</strong>
            {mestre && !e.visivel && <span className="etiqueta">só o mestre vê</span>}
            {e.descricao && <p>{e.descricao}</p>}
            {mestre && (
              <div className="linha esquerda">
                <button className="botao sec" onClick={() => alterar(e.id, { visivel: !e.visivel })}>{e.visivel ? "🙈 Esconder" : "👁 Mostrar aos jogadores"}</button>
                <button className="botao perigo" onClick={() => remover(e.id)}>Apagar</button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {mestre && (
        <div className="novo-evento">
          <h3>Novo evento</h3>
          <input className="campo" placeholder="Título (ex.: Festival do Sol Flamejante)" value={novo.titulo} onChange={(e) => setNovo({ ...novo, titulo: e.target.value })} />
          <textarea className="campo" rows={3} placeholder="Descrição (opcional)" value={novo.descricao} onChange={(e) => setNovo({ ...novo, descricao: e.target.value })} />
          <label className="marcar"><input type="checkbox" checked={novo.visivel} onChange={(e) => setNovo({ ...novo, visivel: e.target.checked })} /> Visível para os jogadores</label>
          <div className="linha esquerda"><button className="botao" onClick={adicionar}>+ Adicionar evento</button></div>
        </div>
      )}
    </section>
  );
}

// Ajustes do mestre: definir a data, marcar a chegada a Baróvia e a duração das luas.
function AjustesData({ estado, salvar }) {
  const [d, setD] = useState({ ano: estado.ano, lua: estado.lua, dia: estado.dia, diasPorLua: estado.diasPorLua });
  useEffect(() => setD({ ano: estado.ano, lua: estado.lua, dia: estado.dia, diasPorLua: estado.diasPorLua }), [estado.ano, estado.lua, estado.dia, estado.diasPorLua]);
  return (
    <div className="grade-campos">
      <label className="rotulo"><span>Ano</span><input className="campo" type="number" value={d.ano} onChange={(e) => setD({ ...d, ano: e.target.value })} /></label>
      <label className="rotulo"><span>Lua</span>
        <select className="campo" value={d.lua} onChange={(e) => setD({ ...d, lua: Number(e.target.value) })}>
          {LUAS.map((l, i) => <option key={l} value={i + 1}>{l}</option>)}
        </select>
      </label>
      <label className="rotulo"><span>Dia</span><input className="campo" type="number" min="1" max={d.diasPorLua} value={d.dia} onChange={(e) => setD({ ...d, dia: e.target.value })} /></label>
      <label className="rotulo"><span>Dias em cada lua</span><input className="campo" type="number" min="8" max="40" value={d.diasPorLua} onChange={(e) => setD({ ...d, diasPorLua: e.target.value })} /></label>
      <div className="linha esquerda largo">
        <button className="botao" onClick={() => salvar({ ano: +d.ano, lua: +d.lua, dia: +d.dia, diasPorLua: +d.diasPorLua })}>Salvar data</button>
        <button className="botao sec" onClick={() => salvar({ chegada: { ano: estado.ano, lua: estado.lua, dia: estado.dia } })}>
          Marcar hoje como chegada a Baróvia
        </button>
        {estado.chegada && <span className="suave-min">Chegada: {formatarData(estado.chegada)}</span>}
      </div>
      <p className="suave-min largo">
        O livro diz que cada lua começa na primeira noite de lua cheia, mas não diz quantos dias ela dura. O padrão aqui é 28 (quatro semanas);
        um ciclo lunar real tem cerca de 29 ou 30.
      </p>
    </div>
  );
}
