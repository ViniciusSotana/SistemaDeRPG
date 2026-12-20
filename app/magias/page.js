"use client";
// Grimório: todas as magias do SRD (truques ao 5º círculo) com busca e filtros,
// e marcação de magias CONHECIDAS e PREPARADAS por personagem (fica salvo na ficha).
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Topo from "../../components/Topo";
import { api, useColecao, useSessao } from "../../lib/cliente";
import { CLASSES_CONJURADORAS, ESCOLAS, nomeNivel } from "../../lib/dnd";

const NIVEIS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function Magias() {
  const sessao = useSessao();
  const [magias, setMagias] = useState(null);
  const { itens: fichas } = useColecao("fichas", { ativo: !!sessao });
  const [erro, setErro] = useState("");

  // Filtros
  const [busca, setBusca] = useState("");
  const [classe, setClasse] = useState("");
  const [niveis, setNiveis] = useState([]); // vazio = todos
  const [escola, setEscola] = useState("");
  const [extras, setExtras] = useState({ concentracao: false, ritual: false });
  const [personagemId, setPersonagemId] = useState("");
  const [mostrar, setMostrar] = useState("todas"); // todas | conhecidas | preparadas
  const [aberta, setAberta] = useState(null);
  const [nova, setNova] = useState(null);

  const carregarMagias = useCallback(() => api("/api/magias").then(setMagias).catch((e) => setErro(e.message)), []);
  useEffect(() => { if (sessao) carregarMagias(); }, [sessao, carregarMagias]);

  // Personagem inicial: o da URL (?personagem=…) ou a primeira ficha do jogador.
  useEffect(() => {
    if (!sessao || !fichas || personagemId) return;
    const daUrl = new URLSearchParams(window.location.search).get("personagem");
    const inicial = fichas.find((f) => f.id === daUrl) || (!sessao.mestre && fichas.find((f) => f.dono === sessao.quem));
    if (inicial) escolherPersonagem(inicial.id, fichas);
  }, [sessao, fichas]); // eslint-disable-line react-hooks/exhaustive-deps

  const personagem = fichas?.find((f) => f.id === personagemId) || null;
  const podeMarcar = !!personagem?._podeEditar;
  const conhecidas = new Set(personagem?.magiasConhecidas || []);
  const preparadas = new Set(personagem?.magiasPreparadas || []);

  function escolherPersonagem(id, lista = fichas) {
    setPersonagemId(id);
    const f = lista?.find((x) => x.id === id);
    // Já filtra pela classe do personagem, se for uma classe conjuradora conhecida.
    const c = f && CLASSES_CONJURADORAS.find((x) => semAcento(f.classe || "").includes(semAcento(x)));
    setClasse(c || "");
    if (!id) setMostrar("todas");
  }

  async function alternar(campo, magiaId) {
    if (!podeMarcar) return;
    const atual = personagem[campo] || [];
    const removendo = atual.includes(magiaId);
    const novo = removendo ? atual.filter((x) => x !== magiaId) : [...atual, magiaId];
    const corpo = { [campo]: novo };
    // Preparar uma magia também a marca como conhecida.
    if (campo === "magiasPreparadas" && !removendo && !conhecidas.has(magiaId)) {
      corpo.magiasConhecidas = [...(personagem.magiasConhecidas || []), magiaId];
    }
    // Desmarcar de conhecidas também remove de preparadas (evita estado órfão).
    if (campo === "magiasConhecidas" && removendo && preparadas.has(magiaId)) {
      corpo.magiasPreparadas = (personagem.magiasPreparadas || []).filter((x) => x !== magiaId);
    }
    try {
      await api(`/api/dados/fichas/${personagem.id}`, "PATCH", corpo);
    } catch (e) {
      setErro(e.message);
    }
  }

  const termo = semAcento(busca.trim());
  const lista = useMemo(() => (magias || []).filter((m) =>
    (!termo || semAcento(`${m.nome} ${m.nomeEn || ""} ${m.resumo || ""}`).includes(termo)) &&
    (!classe || (m.classes || []).includes(classe)) &&
    (!niveis.length || niveis.includes(Number(m.nivel))) &&
    (!escola || m.escola === escola) &&
    (!extras.concentracao || m.concentracao) &&
    (!extras.ritual || m.ritual) &&
    (mostrar === "todas" || (mostrar === "conhecidas" ? conhecidas.has(m.id) : preparadas.has(m.id)))
  ), [magias, termo, classe, niveis, escola, extras, mostrar, personagem]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!sessao || !magias) return <main className="centro"><p className="suave">{erro || "Carregando grimório…"}</p></main>;

  const alternarNivel = (n) => setNiveis((v) => (v.includes(n) ? v.filter((x) => x !== n) : [...v, n]));
  const limpar = () => { setBusca(""); setNiveis([]); setEscola(""); setExtras({ concentracao: false, ritual: false }); setMostrar("todas"); setClasse(""); };

  return (
    <main className="painel grimorio">
      <Topo icone="✨" titulo="Magias" sessao={sessao}>
        {sessao.mestre && <button className="botao" onClick={() => setNova({})}>+ Magia personalizada</button>}
      </Topo>
      {erro && <p className="erro">{erro}</p>}

      {/* Personagem */}
      <section className="secao personagem-magias">
        <label className="rotulo">
          <span>Personagem</span>
          <select className="campo" value={personagemId} onChange={(e) => escolherPersonagem(e.target.value)}>
            <option value="">— nenhum (só consultar) —</option>
            {(fichas || []).map((f) => <option key={f.id} value={f.id}>{f.nome}{f.classe ? ` (${f.classe} ${f.nivel || ""})` : ""}</option>)}
          </select>
        </label>
        {personagem && (
          <div className="abas">
            {[["todas", `Todas`], ["conhecidas", `★ Conhecidas ${conhecidas.size}`], ["preparadas", `✓ Preparadas ${preparadas.size}`]].map(([v, r]) => (
              <button key={v} className={`aba ${mostrar === v ? "ativa" : ""}`} onClick={() => setMostrar(v)}>{r}</button>
            ))}
            <Link href={`/fichas/${personagem.id}`} className="botao sec">Abrir ficha</Link>
          </div>
        )}
        {personagem && !podeMarcar && <p className="suave-min">Você está vendo as magias de outro personagem (somente leitura).</p>}
      </section>

      {/* Filtros */}
      <div className="filtros">
        <input className="campo busca" placeholder="Buscar magia (português ou inglês)…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className="campo" value={classe} onChange={(e) => setClasse(e.target.value)}>
          <option value="">Classe: todas</option>
          {CLASSES_CONJURADORAS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="campo" value={escola} onChange={(e) => setEscola(e.target.value)}>
          <option value="">Escola: todas</option>
          {ESCOLAS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="abas">
        <button className={`aba ${!niveis.length ? "ativa" : ""}`} onClick={() => setNiveis([])}>Todos os níveis</button>
        {NIVEIS.map((n) => (
          <button key={n} className={`aba ${niveis.includes(n) ? "ativa" : ""}`} onClick={() => alternarNivel(n)}>{n === 0 ? "Truques" : `${n}º`}</button>
        ))}
        <button className={`aba ${extras.concentracao ? "ativa" : ""}`} onClick={() => setExtras((e) => ({ ...e, concentracao: !e.concentracao }))}>Concentração</button>
        <button className={`aba ${extras.ritual ? "ativa" : ""}`} onClick={() => setExtras((e) => ({ ...e, ritual: !e.ritual }))}>Ritual</button>
      </div>
      <p className="suave-min contagem">
        {lista.length} de {magias.length} magias
        {(busca || niveis.length || escola || classe || extras.concentracao || extras.ritual || mostrar !== "todas") && <> · <button className="link" onClick={limpar}>limpar filtros</button></>}
      </p>

      {lista.length === 0 && <p className="vazio">Nenhuma magia encontrada com esses filtros.</p>}
      {NIVEIS.concat(lista.some((m) => Number(m.nivel) > 5) ? [6, 7, 8, 9] : []).map((n) => {
        const doNivel = lista.filter((m) => Number(m.nivel) === n);
        if (!doNivel.length) return null;
        return (
          <section key={n}>
            <h2 className="titulo-nivel">{n === 0 ? "Truques" : `${n}º círculo`} <small className="suave-min">{doNivel.length}</small></h2>
            <div className="lista magias">
              {doNivel.map((m) => (
                <article key={m.id} className={`cartao magia ${preparadas.has(m.id) ? "preparada" : conhecidas.has(m.id) ? "conhecida" : ""}`}>
                  <button className="magia-corpo" onClick={() => setAberta(m)}>
                    <strong>{m.nome}</strong>
                    {m.nomeEn && <small className="nome-en">{m.nomeEn}</small>}
                    <small>{[m.escola, m.tempo, m.alcance].filter(Boolean).join(" · ")}</small>
                    <span className="etiquetas">
                      {m.concentracao && <span className="etiqueta" title="Concentração">C</span>}
                      {m.ritual && <span className="etiqueta" title="Ritual">R</span>}
                      {m.personalizada && <span className="etiqueta destaque">personalizada</span>}
                    </span>
                  </button>
                  {personagem && (
                    <div className="marcar-magia">
                      <button className={`chip ${conhecidas.has(m.id) ? "ativo" : ""}`} disabled={!podeMarcar} onClick={() => alternar("magiasConhecidas", m.id)}>★ Conhecida</button>
                      {m.nivel > 0 && (
                        <button className={`chip ${preparadas.has(m.id) ? "ativo" : ""}`} disabled={!podeMarcar} onClick={() => alternar("magiasPreparadas", m.id)}>✓ Preparada</button>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        );
      })}

      <p className="suave-min creditos">
        Magias do <em>System Reference Document 5.1</em>, da Wizards of the Coast, licenciado sob Creative Commons Attribution 4.0 (CC-BY-4.0).
        Nomes e resumos em português adaptados para este app. Magias de outros livros podem ser cadastradas pelo mestre como personalizadas.
      </p>

      {aberta && <DetalheMagia m={aberta} fechar={() => setAberta(null)} mestre={sessao.mestre} editar={() => { setNova(aberta); setAberta(null); }} />}
      {nova && <EditorMagia magia={nova} fechar={() => setNova(null)} salvo={() => { setNova(null); carregarMagias(); }} />}
    </main>
  );
}

function DetalheMagia({ m, fechar, mestre, editar }) {
  const linha = (rotulo, valor) => valor ? <div className="leitura"><span className="suave">{rotulo}</span><p>{valor}</p></div> : null;
  return (
    <div className="fundo" onClick={fechar}>
      <div className="caixa grande" onClick={(e) => e.stopPropagation()}>
        <h2>{m.nome}</h2>
        <p className="suave-min">{m.nomeEn ? `${m.nomeEn} · ` : ""}{nomeNivel(m.nivel)} de {m.escola}{m.ritual ? " (ritual)" : ""}</p>
        <div className="ficha-magia">
          {linha("Tempo de conjuração", m.tempo)}
          {linha("Alcance", m.alcance)}
          {linha("Componentes", m.componentes + (m.material ? ` (${m.material})` : ""))}
          {linha("Duração", m.duracao)}
          {linha("Ataque", m.ataque)}
          {linha("Resistência", m.resistencia)}
          {linha("Área", m.area)}
          {linha("Classes", (m.classes || []).join(", "))}
        </div>
        {linha("Resumo", m.resumo)}
        {m.escala?.map((e) => <p key={e} className="escala">📈 {e}</p>)}
        {m.texto && (
          <details className="texto-original">
            <summary>Texto oficial completo (inglês)</summary>
            {m.texto.map((t, i) => <p key={i}>{t}</p>)}
            {m.niveisSuperiores?.map((t, i) => <p key={`n${i}`}><em>At Higher Levels.</em> {t}</p>)}
          </details>
        )}
        <div className="linha">
          {mestre && m.personalizada && <button className="botao sec" onClick={editar}>Editar</button>}
          <span className="espaco" />
          <button className="botao sec" onClick={fechar}>Fechar</button>
        </div>
      </div>
    </div>
  );
}

// Cadastro de magia personalizada (só o mestre).
function EditorMagia({ magia, fechar, salvo }) {
  const [d, setD] = useState({ nivel: 1, escola: "Evocação", classes: [], tempo: "1 ação", alcance: "", componentes: "V, S", duracao: "Instantânea", concentracao: false, ritual: false, resumo: "", ...magia });
  const [erro, setErro] = useState("");
  const mudar = (k, v) => setD((x) => ({ ...x, [k]: v }));
  async function salvar() {
    if (!String(d.nome || "").trim()) return setErro("Dê um nome à magia.");
    const { personalizada, _podeEditar, ...corpo } = d;
    try {
      if (d.id) await api(`/api/dados/magias/${d.id}`, "PUT", corpo);
      else await api("/api/dados/magias", "POST", corpo);
      salvo();
    } catch (e) { setErro(e.message); }
  }
  async function apagar() {
    await api(`/api/dados/magias/${d.id}`, "DELETE").catch(() => {});
    salvo();
  }
  const campo = (k, r, props = {}) => <label className="rotulo"><span>{r}</span><input className="campo" value={d[k] ?? ""} onChange={(e) => mudar(k, e.target.value)} {...props} /></label>;
  return (
    <div className="fundo" onClick={fechar}>
      <div className="caixa grande" onClick={(e) => e.stopPropagation()}>
        <h2>{d.id ? "Editar magia" : "Nova magia personalizada"}</h2>
        <div className="formulario">
          <label className="rotulo largo"><span>Nome</span><input className="campo" value={d.nome || ""} onChange={(e) => mudar("nome", e.target.value)} /></label>
          <label className="rotulo"><span>Nível</span>
            <select className="campo" value={d.nivel} onChange={(e) => mudar("nivel", Number(e.target.value))}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <option key={n} value={n}>{nomeNivel(n)}</option>)}
            </select>
          </label>
          <label className="rotulo"><span>Escola</span>
            <select className="campo" value={d.escola} onChange={(e) => mudar("escola", e.target.value)}>{ESCOLAS.map((x) => <option key={x}>{x}</option>)}</select>
          </label>
          {campo("tempo", "Tempo de conjuração")}
          {campo("alcance", "Alcance")}
          {campo("componentes", "Componentes")}
          {campo("duracao", "Duração")}
          <div className="rotulo largo"><span>Classes</span>
            <div className="chips">
              {CLASSES_CONJURADORAS.map((c) => (
                <button key={c} type="button" className={`chip ${d.classes.includes(c) ? "ativo" : ""}`}
                  onClick={() => mudar("classes", d.classes.includes(c) ? d.classes.filter((x) => x !== c) : [...d.classes, c])}>{c}</button>
              ))}
            </div>
          </div>
          <label className="marcar"><input type="checkbox" checked={d.concentracao} onChange={(e) => mudar("concentracao", e.target.checked)} /> Concentração</label>
          <label className="marcar"><input type="checkbox" checked={d.ritual} onChange={(e) => mudar("ritual", e.target.checked)} /> Ritual</label>
          <label className="rotulo largo"><span>Descrição</span><textarea className="campo" rows={6} value={d.resumo} onChange={(e) => mudar("resumo", e.target.value)} /></label>
        </div>
        {erro && <p className="erro">{erro}</p>}
        <div className="linha">
          {d.id && <button className="botao perigo" onClick={apagar}>Apagar</button>}
          <span className="espaco" />
          <button className="botao sec" onClick={fechar}>Cancelar</button>
          <button className="botao" onClick={salvar}>Salvar</button>
        </div>
      </div>
    </div>
  );
}
