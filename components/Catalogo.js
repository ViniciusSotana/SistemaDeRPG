"use client";
// Tela genérica de "lista + janela de edição", usada por NPCs, Locais, Itens e Anotações.
// Cada tela só descreve seus campos; a lógica de buscar, criar, editar e apagar fica aqui.
import { useMemo, useState } from "react";
import Topo from "./Topo";
import ImagemCampo from "./ImagemCampo";
import { api, useColecao, useJogadores, useSessao } from "../lib/cliente";

export default function Catalogo({
  colecao,
  icone,
  titulo,
  campos,
  campoTitulo = "nome",
  subtitulo = () => "",
  etiquetas = () => [],
  podeCriar = (s) => s.mestre,
  ordenar = (a, b) => String(a[campoTitulo] || "").localeCompare(String(b[campoTitulo] || ""), "pt-BR"),
  novoPadrao = {},
  textoVazio = "Nada por aqui ainda.",
  filtros = [], // [{ chave, rotulo, opcoes?, abas? }] — caixas de seleção (ou abas) acima da lista
  agruparPor = null, // campo usado para separar a lista em seções (ex.: "regiao")
  ordemGrupos = [], // ordem preferida das seções
  navegarPorGrupo = false, // true = primeiro mostra só as seções; ao clicar, mostra o que tem dentro
}) {
  const sessao = useSessao();
  const jogadores = useJogadores();
  const { itens, erro, recarregar } = useColecao(colecao, { ativo: !!sessao });
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(null); // item sendo visto/editado
  const [escolhas, setEscolhas] = useState({}); // valores escolhidos nos filtros
  const [secao, setSecao] = useState(null); // seção aberta (modo navegarPorGrupo)

  const termo = busca.trim().toLowerCase();
  const camposBusca = useMemo(
    () => [campoTitulo, ...campos.filter((c) => !c.soMestre || sessao?.mestre).map((c) => c.chave)],
    [campoTitulo, campos, sessao?.mestre]
  );
  const lista = useMemo(() => (itens || [])
    .filter((i) => !termo || camposBusca.some((ch) => String(i[ch] ?? "").toLowerCase().includes(termo)))
    .filter((i) => filtros.every((f) => !escolhas[f.chave] || i[f.chave] === escolhas[f.chave]))
    .filter((i) => !escolhas._vis || (escolhas._vis === "sim") === !!i.visivel)
    .sort(ordenar), [itens, termo, camposBusca, filtros, escolhas, ordenar]);

  if (!sessao) return <main className="centro"><p className="suave">Carregando…</p></main>;

  const nomeJogador = (id) => jogadores.find((j) => j.id === id)?.nome || "";
  const temVisivel = campos.some((c) => c.chave === "visivel");
  // Opções de cada filtro: as fixas (se informadas) ou os valores que existem na lista.
  const opcoesDe = (f) => f.opcoes || [...new Set((itens || []).map((i) => i[f.chave]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
  const escolher = (chave, valor) => setEscolhas((e) => ({ ...e, [chave]: valor }));

  const cartao = (i) => {
    const sub = subtitulo(i, { nomeJogador }, sessao);
    return (
      <button key={i.id} className={`cartao item ${i.geral ? "geral" : ""} ${i.imagem ? "com-imagem" : ""}`} onClick={() => setAberto(i)}>
        {i.imagem && <img className="miniatura" src={i.imagem} alt="" loading="lazy" />}
        <strong>{i[campoTitulo] || "(sem título)"}</strong>
        {sub && <small>{sub}</small>}
        <span className="etiquetas">
          {etiquetas(i, sessao).filter(Boolean).map((e) => <span key={e} className="etiqueta">{e}</span>)}
        </span>
      </button>
    );
  };

  return (
    <main className="painel">
      <Topo icone={icone} titulo={titulo} sessao={sessao}>
        {podeCriar(sessao) && (
          <button className="botao" onClick={() => setAberto({ ...novoPadrao, ...(secao && agruparPor ? { [agruparPor]: secao } : {}), _novo: true, _podeEditar: true })}>
            + Novo
          </button>
        )}
      </Topo>

      <div className="filtros">
        <input className="campo busca" placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {filtros.filter((f) => !f.abas).map((f) => opcoesDe(f).length > 0 && (
          <select key={f.chave} className="campo" value={escolhas[f.chave] || ""} onChange={(e) => escolher(f.chave, e.target.value)}>
            <option value="">{f.rotulo}: todos</option>
            {opcoesDe(f).map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        ))}
        {sessao.mestre && temVisivel && (
          <select className="campo" value={escolhas._vis || ""} onChange={(e) => escolher("_vis", e.target.value)}>
            <option value="">Visibilidade: todos</option>
            <option value="sim">Visíveis aos jogadores</option>
            <option value="nao">Ocultos</option>
          </select>
        )}
      </div>
      {filtros.filter((f) => f.abas).map((f) => (
        <div key={f.chave} className="abas" role="tablist">
          {["", ...opcoesDe(f)].map((v) => {
            const qtd = (itens || []).filter((i) => !v || i[f.chave] === v).length;
            return (
              <button key={v || "todos"} role="tab" className={`aba ${(escolhas[f.chave] || "") === v ? "ativa" : ""}`} onClick={() => escolher(f.chave, v)}>
                {v || "Todos"} <small>{qtd}</small>
              </button>
            );
          })}
        </div>
      ))}
      {itens && itens.length > 0 && !(navegarPorGrupo && !secao && !termo) && <p className="suave-min contagem">{lista.length} de {itens.length}</p>}
      {erro && <p className="erro">{erro}</p>}
      {itens === null && <p className="suave">Carregando…</p>}
      {itens && lista.length === 0 && <p className="vazio">{termo ? "Nada encontrado." : textoVazio}</p>}

      {navegarPorGrupo && agruparPor && !termo ? (
        secao ? (
          <SecaoAberta
            nome={secao}
            itens={lista.filter((i) => (i[agruparPor] || "Sem seção") === secao)}
            voltar={() => setSecao(null)}
            cartao={cartao}
            abrir={setAberto}
            mestre={sessao.mestre}
          />
        ) : (
          <div className="lista secoes">
            {grupos(lista, agruparPor, ordemGrupos).map(([nome, doGrupo]) => {
              const geral = doGrupo.find((i) => i.geral);
              return (
                <button key={nome} className={`cartao secao ${geral?.imagem ? "com-imagem" : ""}`} onClick={() => setSecao(nome)}>
                  {geral?.imagem && <img className="miniatura" src={geral.imagem} alt="" loading="lazy" />}
                  <strong>{nome}</strong>
                  {geral?.descricao && <small>{resumo(geral.descricao)}</small>}
                  <span className="etiquetas">
                    <span className="etiqueta">{doGrupo.filter((i) => !i.geral).length} lugares</span>
                    {sessao.mestre && doGrupo.some((i) => !i.visivel) && <span className="etiqueta">{doGrupo.filter((i) => !i.visivel).length} ocultos</span>}
                  </span>
                </button>
              );
            })}
          </div>
        )
      ) : agruparPor ? (
        grupos(lista, agruparPor, ordemGrupos).map(([nome, doGrupo]) => (
          <details key={nome} className="grupo" open={!!termo || Object.values(escolhas).some(Boolean) || !sessao.mestre}>
            <summary>
              <span>{nome}</span>
              <small className="suave-min">{doGrupo.length}</small>
            </summary>
            <div className="lista">{doGrupo.map(cartao)}</div>
          </details>
        ))
      ) : (
        <div className="lista">{lista.map(cartao)}</div>
      )}

      {aberto && (
        <Janela
          item={aberto}
          campos={campos}
          campoTitulo={campoTitulo}
          sessao={sessao}
          jogadores={jogadores}
          colecao={colecao}
          fechar={() => setAberto(null)}
          aoSalvar={() => { setAberto(null); recarregar(); }}
        />
      )}
    </main>
  );
}

const resumo = (t, n = 110) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t);

// Conteúdo de uma seção aberta: a visão geral vira um cabeçalho e os lugares aparecem como cartões.
function SecaoAberta({ nome, itens, voltar, cartao, abrir, mestre }) {
  const geral = itens.find((i) => i.geral);
  const lugares = itens.filter((i) => i !== geral);
  return (
    <section>
      <button className="voltar link-voltar" onClick={voltar}>← Todas as seções</button>
      <div className={`secao-topo ${geral?.imagem ? "com-imagem" : ""}`}>
        {geral?.imagem && <img className="secao-imagem" src={geral.imagem} alt="" />}
        <h2>{nome}</h2>
        {geral && <p className="secao-desc">{geral.descricao}</p>}
        {geral && mestre && (
          <button className="botao sec" onClick={() => abrir(geral)}>Editar visão geral{!geral.visivel ? " (oculta)" : ""}</button>
        )}
      </div>
      {lugares.length === 0 ? <p className="vazio">Nenhum lugar conhecido aqui ainda.</p> : <div className="lista">{lugares.map(cartao)}</div>}
    </section>
  );
}

// Separa a lista em seções, na ordem pedida (seções desconhecidas vão para o fim).
function grupos(lista, campo, ordem) {
  const mapa = new Map();
  for (const i of lista) {
    const g = i[campo] || "Sem seção";
    if (!mapa.has(g)) mapa.set(g, []);
    mapa.get(g).push(i);
  }
  const pos = (g) => (ordem.indexOf(g) < 0 ? 999 : ordem.indexOf(g));
  return [...mapa.entries()].sort((a, b) => pos(a[0]) - pos(b[0]) || a[0].localeCompare(b[0], "pt-BR"));
}

function Janela({ item, campos, campoTitulo, sessao, jogadores, colecao, fechar, aoSalvar }) {
  const [dados, setDados] = useState(item);
  const [erro, setErro] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const editavel = item._podeEditar;
  const visiveis = campos.filter((c) => (!c.soMestre || sessao.mestre) && (!c.mostrarSe || c.mostrarSe(dados)));

  const mudar = (chave, valor) => setDados((d) => ({ ...d, [chave]: valor }));

  async function salvar() {
    if (!String(dados[campoTitulo] || "").trim()) return setErro("Preencha o campo principal.");
    setSalvando(true);
    try {
      const { _novo, ...corpo } = dados;
      if (item._novo) await api(`/api/dados/${colecao}`, "POST", corpo);
      else await api(`/api/dados/${colecao}/${item.id}`, "PUT", corpo);
      aoSalvar();
    } catch (e) {
      setErro(e.message);
      setSalvando(false);
    }
  }

  // Atalho do mestre: salva e libera para os jogadores de uma vez.
  async function revelar() {
    setSalvando(true);
    try {
      const { _novo, ...corpo } = dados;
      await api(`/api/dados/${colecao}/${item.id}`, "PUT", { ...corpo, visivel: true });
      aoSalvar();
    } catch (e) {
      setErro(e.message);
      setSalvando(false);
    }
  }
  const podeRevelar = editavel && sessao.mestre && !item._novo && !item.visivel && campos.some((c) => c.chave === "visivel");

  async function apagar() {
    if (!confirmando) return setConfirmando(true);
    try {
      await api(`/api/dados/${colecao}/${item.id}`, "DELETE");
      aoSalvar();
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <div className="fundo" onClick={fechar}>
      <div className="caixa grande" onClick={(e) => e.stopPropagation()}>
        {editavel ? (
          <div className="formulario">
            {visiveis.map((c) => (
              <Campo key={c.chave} campo={c} valor={dados[c.chave]} mudar={(v) => mudar(c.chave, v)} jogadores={jogadores} />
            ))}
          </div>
        ) : (
          <Leitura item={item} campos={visiveis} campoTitulo={campoTitulo} jogadores={jogadores} />
        )}

        {erro && <p className="erro">{erro}</p>}
        <div className="linha">
          {editavel && !item._novo && (
            <button className="botao perigo" onClick={apagar}>{confirmando ? "Tem certeza?" : "Apagar"}</button>
          )}
          <span className="espaco" />
          <button className="botao sec" onClick={fechar}>{editavel ? "Cancelar" : "Fechar"}</button>
          {podeRevelar && <button className="botao revelar" onClick={revelar} disabled={salvando} title="Salva e mostra aos jogadores na hora">👁 Revelar agora</button>}
          {editavel && <button className="botao" onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>}
        </div>
      </div>
    </div>
  );
}

// Um campo do formulário, de acordo com o tipo.
export function Campo({ campo, valor, mudar, jogadores = [] }) {
  const { tipo = "texto", rotulo, opcoes = [], dica } = campo;
  if (tipo === "imagem") {
    return (
      <div className="rotulo largo">
        <ImagemCampo valor={valor} mudar={mudar} rotulo={rotulo} />
      </div>
    );
  }
  if (tipo === "marcar") {
    return (
      <label className="marcar">
        <input type="checkbox" checked={!!valor} onChange={(e) => mudar(e.target.checked)} />
        {rotulo}
        {dica && <small className="suave-min"> — {dica}</small>}
      </label>
    );
  }
  let entrada;
  if (tipo === "area") {
    entrada = <textarea className="campo" rows={campo.linhas || 4} value={valor || ""} onChange={(e) => mudar(e.target.value)} />;
  } else if (tipo === "select" || tipo === "jogador") {
    const lista = tipo === "jogador" ? jogadores.map((j) => ({ valor: j.id, rotulo: j.nome })) : opcoes.map((o) => (typeof o === "string" ? { valor: o, rotulo: o } : o));
    entrada = (
      <select className="campo" value={valor || ""} onChange={(e) => mudar(e.target.value)}>
        <option value="">{tipo === "jogador" ? "— ninguém —" : "—"}</option>
        {lista.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
      </select>
    );
  } else {
    entrada = (
      <input
        className="campo"
        type={tipo === "numero" ? "number" : "text"}
        value={valor ?? ""}
        onChange={(e) => mudar(tipo === "numero" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
      />
    );
  }
  return (
    <label className={`rotulo ${campo.largo ? "largo" : ""}`}>
      <span>{rotulo}</span>
      {entrada}
    </label>
  );
}

// Visualização somente leitura (para quem não pode editar).
function Leitura({ item, campos, campoTitulo, jogadores }) {
  const valorDe = (c) => {
    const v = item[c.chave];
    if (c.tipo === "jogador") return jogadores.find((j) => j.id === v)?.nome;
    if (c.tipo === "marcar") return v && !["visivel", "geral"].includes(c.chave) ? "Sim" : null;
    return v;
  };
  return (
    <div>
      {item.imagem && <img className="imagem-leitura" src={item.imagem} alt="" />}
      <h2>{item[campoTitulo]}</h2>
      {campos.filter((c) => c.chave !== campoTitulo && c.tipo !== "imagem").map((c) => {
        const v = valorDe(c);
        if (v === undefined || v === null || v === "") return null;
        return (
          <div key={c.chave} className="leitura">
            <span className="suave">{c.rotulo}</span>
            <p>{v}</p>
          </div>
        );
      })}
    </div>
  );
}
