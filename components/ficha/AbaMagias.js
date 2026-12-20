"use client";
import { useEffect, useMemo, useState } from "react";
import Icone from "../Icone";
import Modal from "../Modal";
import SheetMagia from "./SheetMagia";
import { api, bonusProficiencia, comSinal, modificador } from "../../lib/cliente";
import {
  ATRIBUTOS, CLASSES_CONJURADORAS, ESCOLAS, atributoConjuracaoPadrao, ehPreparador, espacosPorClasse, limitePreparadas, nomeNivel,
} from "../../lib/dnd";
import { guiaDaClasse, magiasSemprePreparadas, semAcento } from "../../lib/subclasses";

export default function AbaMagias({
  f,
  podeEditar,
  aoAlterar,
  aoSalvarVarios,
  aoRolarD20,
  aoAviso,
}) {
  const [catalogo, setCatalogo] = useState(null);
  const [subAba, setSubAba] = useState("prontas"); // prontas | todas | grimorio
  const [busca, setBusca] = useState("");
  const [filtroTag, setFiltroTag] = useState("");
  const [soMinhaClasse, setSoMinhaClasse] = useState(true);
  const [aberta, setAberta] = useState(null);
  const [configEspacos, setConfigEspacos] = useState(false);
  const [modalCustom, setModalCustom] = useState(null);

  useEffect(() => {
    api("/api/magias").then(setCatalogo).catch(() => {});
  }, []);

  const todasMagias = useMemo(() => {
    const extras = (f.magiasCustom || []).map((m) => ({ ...m, localCustom: true }));
    return [...(catalogo || []), ...extras];
  }, [catalogo, f.magiasCustom]);

  const prof = bonusProficiencia(f.nivel);
  const atrConj = f.conjuracao?.atributo || atributoConjuracaoPadrao(f.classe) || "int";
  const modConj = modificador(f.atributos?.[atrConj]);
  const cdMagia = 8 + prof + modConj + (Number(f.conjuracao?.bonusCd) || 0);
  const atkMagia = prof + modConj + (Number(f.conjuracao?.bonusAtaque) || 0);
  const preparador = ehPreparador(f.classe);
  const limPrep = limitePreparadas(f.classe, f.nivel, modConj);

  const guia = guiaDaClasse(f.classe);
  const subInfo = useMemo(
    () => magiasSemprePreparadas(f.classe, f.subclasse, f.nivel),
    [f.classe, f.subclasse, f.nivel]
  );
  const classeMatch = CLASSES_CONJURADORAS.find((c) => semAcento(f.classe).includes(semAcento(c))) || "";

  const conhecidas = new Set(f.magiasConhecidas || []);
  const preparadas = new Set(f.magiasPreparadas || []);
  const ehBruxo = semAcento(f.classe).includes("bruxo");

  function alternarConhecida(id) {
    if (!podeEditar) return;
    const novaCon = new Set(f.magiasConhecidas || []);
    const novaPrep = new Set(f.magiasPreparadas || []);
    if (novaCon.has(id)) {
      novaCon.delete(id);
      novaPrep.delete(id);
    } else {
      novaCon.add(id);
    }
    aoSalvarVarios({ magiasConhecidas: [...novaCon], magiasPreparadas: [...novaPrep] });
  }

  function alternarPreparada(id) {
    if (!podeEditar) return;
    const novaCon = new Set(f.magiasConhecidas || []);
    const novaPrep = new Set(f.magiasPreparadas || []);
    if (novaPrep.has(id)) {
      novaPrep.delete(id);
    } else {
      novaPrep.add(id);
      novaCon.add(id);
    }
    aoSalvarVarios({ magiasConhecidas: [...novaCon], magiasPreparadas: [...novaPrep] });
  }

  function preencherEspacos() {
    const info = espacosPorClasse(f.classe, f.nivel);
    if (!info) return aoAviso("Classe não conjuradora ou não reconhecida.");
    const novos = {};
    for (const [c, max] of Object.entries(info.max)) {
      novos[c] = { max, gastos: f.espacos?.[c]?.gastos || 0 };
    }
    aoAlterar("espacos", novos);
  }

  function alternarPip(circulo, pipIdx) {
    if (!podeEditar) return;
    const e = f.espacos?.[circulo] || { max: 0, gastos: 0 };
    const gastos = Number(e.gastos) || 0;
    const novo = pipIdx < gastos ? pipIdx : pipIdx + 1;
    aoAlterar("espacos", {
      ...f.espacos,
      [circulo]: { ...e, gastos: Math.max(0, Math.min(Number(e.max) || 0, novo)) },
    });
  }

  function conjurar(magia, circulo, comoRitual) {
    const mudancas = {};
    let msg = `Conjurou ${magia.nome}`;
    if (!comoRitual && circulo > 0) {
      const e = f.espacos?.[circulo];
      if (e && (Number(e.gastos) || 0) < (Number(e.max) || 0)) {
        mudancas.espacos = {
          ...f.espacos,
          [circulo]: { ...e, gastos: (Number(e.gastos) || 0) + 1 },
        };
        msg += ` (${circulo}º círculo)`;
      }
    } else if (comoRitual) {
      msg += " (Ritual)";
    }
    if (magia.concentracao) {
      if (f.concentracao && f.concentracao !== magia.nome) {
        msg += ` · substituiu concentração em ${f.concentracao}`;
      }
      mudancas.concentracao = magia.nome;
    }
    if (Object.keys(mudancas).length) aoSalvarVarios(mudancas);
    aoAviso(msg);
    if (magia.ataque) {
      aoRolarD20(`Magia: ${magia.nome}`, atkMagia, "ataque", null, null);
    }
  }

  function salvarCustom() {
    if (!modalCustom?.nome?.trim()) return;
    const id = `custom-${Math.random().toString(36).slice(2, 9)}`;
    const nova = {
      id,
      nome: modalCustom.nome.trim(),
      nivel: Math.max(0, Math.min(9, Number(modalCustom.nivel) || 0)),
      escola: modalCustom.escola || "Evocação",
      tempo: modalCustom.tempo || "1 ação",
      alcance: modalCustom.alcance || "18 m",
      componentes: modalCustom.componentes || "V, S",
      duracao: modalCustom.duracao || "Instantânea",
      concentracao: !!modalCustom.concentracao,
      ritual: !!modalCustom.ritual,
      resumo: modalCustom.resumo || "",
      localCustom: true,
    };
    const novoCon = [...new Set([...(f.magiasConhecidas || []), id])];
    const novoPrep = nova.nivel > 0 && preparador
      ? [...new Set([...(f.magiasPreparadas || []), id])]
      : (f.magiasPreparadas || []);
    aoSalvarVarios({
      magiasCustom: [...(f.magiasCustom || []), nova],
      magiasConhecidas: novoCon,
      magiasPreparadas: novoPrep,
    });
    setModalCustom(null);
  }

  function removerCustom(id) {
    aoSalvarVarios({
      magiasCustom: (f.magiasCustom || []).filter((m) => m.id !== id),
      magiasConhecidas: (f.magiasConhecidas || []).filter((x) => x !== id),
      magiasPreparadas: (f.magiasPreparadas || []).filter((x) => x !== id),
    });
  }

  const termo = semAcento(busca.trim());
  const filtradas = useMemo(() => {
    return todasMagias.filter((m) => {
      const nivel = Number(m.nivel) || 0;
      const ehSempre = subInfo.ids.has(m.id);
      const ehCon = conhecidas.has(m.id) || ehSempre;
      const ehPrep = preparadas.has(m.id) || ehSempre;
      if (subAba === "prontas") {
        if (nivel === 0 ? !ehCon : (preparador ? !ehPrep : !ehCon)) return false;
      } else if (subAba === "todas") {
        if (!ehCon && !ehPrep) return false;
      } else if (subAba === "grimorio" && soMinhaClasse && classeMatch && !ehSempre) {
        if (!(m.classes || []).includes(classeMatch)) return false;
      }
      if (filtroTag === "conc" && !m.concentracao) return false;
      if (filtroTag === "ritual" && !m.ritual) return false;
      if (termo && !semAcento(`${m.nome} ${m.nomeEn || ""} ${m.resumo || ""}`).includes(termo)) return false;
      return true;
    });
  }, [todasMagias, subAba, filtroTag, termo, f.magiasConhecidas, f.magiasPreparadas, preparador, subInfo, soMinhaClasse, classeMatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const agrupadas = useMemo(() => {
    const mapa = new Map();
    for (const m of filtradas) {
      const n = Number(m.nivel) || 0;
      if (!mapa.has(n)) mapa.set(n, []);
      mapa.get(n).push(m);
    }
    return [...mapa.entries()].sort((a, b) => a[0] - b[0]);
  }, [filtradas]);

  const circulosAtivos = Object.entries(f.espacos || {})
    .filter(([, e]) => Number(e?.max) > 0)
    .sort((a, b) => Number(a[0]) - Number(b[0]));

  // Magias de juramento/subclasse NÃO contam no limite de preparadas!
  const qtdPreparadas = [...preparadas].filter((id) => {
    if (subInfo.ids.has(id)) return false;
    const m = todasMagias.find((x) => x.id === id);
    return !m || Number(m.nivel) > 0;
  }).length;

  return (
    <div className="ficha-aba-conteudo">
      {/* Guia rápido da classe e subclasse */}
      {(guia || subInfo.subclasse) && (
        <details className="secao guia-conjuracao">
          <summary>
            <Icone nome="diario" tamanho={16} /> {guia ? guia.titulo : f.classe}
            {subInfo.subclasse && <span className="etiqueta destaque" style={{ marginLeft: ".4rem" }}>{subInfo.subclasse.nome}</span>}
          </summary>
          {guia && <p className="suave-min" style={{ marginTop: ".5rem", lineHeight: 1.5 }}>{guia.resumo}</p>}
          {subInfo.subclasse?.notas?.length > 0 && (
            <ul className="suave-min" style={{ marginTop: ".4rem", paddingLeft: "1.1rem" }}>
              {subInfo.subclasse.notas.map((n, i) => <li key={i}>{n}</li>)}
            </ul>
          )}
        </details>
      )}

      {/* Cabeçalho mágico */}
      <div className="passivas-grid">
        <label className="passiva-card" style={{ cursor: podeEditar ? "pointer" : "default" }}>
          <small>Atributo</small>
          <select
            className="select-invisivel"
            disabled={!podeEditar}
            value={atrConj}
            onChange={(e) => aoAlterar("conjuracao", { ...f.conjuracao, atributo: e.target.value })}
          >
            {ATRIBUTOS.filter((a) => ["int", "sab", "car"].includes(a.id)).map((a) => (
              <option key={a.id} value={a.id}>{a.id.toUpperCase()}</option>
            ))}
          </select>
        </label>
        <div className="passiva-card">
          <small>CD Magia</small>
          <strong>{cdMagia}</strong>
        </div>
        <button type="button" className="passiva-card clicavel" onClick={() => aoRolarD20("Ataque Mágico", atkMagia, "ataque")}>
          <small>Ataque</small>
          <strong>{comSinal(atkMagia)}</strong>
        </button>
        {preparador && limPrep ? (
          <div className="passiva-card">
            <small>Preparadas</small>
            <strong>{qtdPreparadas}/{limPrep}</strong>
          </div>
        ) : (
          <div className="passiva-card">
            <small>Conhecidas</small>
            <strong>{conhecidas.size}</strong>
          </div>
        )}
      </div>

      {/* Espaços de magia */}
      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="magia" tamanho={18} /> {ehBruxo ? "Magia de Pacto" : "Espaços de Magia"}</h2>
          {podeEditar && (
            <button type="button" className="botao sec mini" onClick={() => setConfigEspacos((v) => !v)}>
              {configEspacos ? "Fechar" : "Configurar"}
            </button>
          )}
        </div>
        {circulosAtivos.length === 0 ? (
          <div className="linha esquerda" style={{ marginTop: 0 }}>
            <span className="suave-min">Nenhum espaço configurado.</span>
            {podeEditar && <button type="button" className="botao sec mini" onClick={preencherEspacos}>Preencher pela classe</button>}
          </div>
        ) : (
          <div className="espacos">
            {circulosAtivos.map(([c, e]) => (
              <div key={c} className="espaco-linha">
                <span className="espaco-nome"><b>{c}º</b> <small className="suave-min">({(e.max || 0) - (e.gastos || 0)}/{e.max})</small></span>
                <div className="espaco-pips">
                  {Array.from({ length: Number(e.max) || 0 }, (_, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={!podeEditar}
                      className={`pip ${i < (Number(e.gastos) || 0) ? "gasto" : ""}`}
                      onClick={() => alternarPip(c, i)}
                      aria-label={`Espaço de ${c}º círculo ${i + 1}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        {configEspacos && podeEditar && (
          <div style={{ marginTop: ".8rem" }}>
            <button type="button" className="botao sec mini" onClick={preencherEspacos} style={{ marginBottom: ".5rem" }}>
              Auto-preencher por {f.classe || "classe"} Nv {f.nivel || 1}
            </button>
            <div className="espacos-config">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
                <label key={c} className="rotulo">
                  <span>{c}º</span>
                  <input
                    className="campo"
                    type="number"
                    min="0"
                    max="9"
                    value={f.espacos?.[c]?.max || 0}
                    onChange={(ev) => aoAlterar("espacos", {
                      ...f.espacos,
                      [c]: { max: Math.max(0, Number(ev.target.value) || 0), gastos: f.espacos?.[c]?.gastos || 0 },
                    })}
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Sub-abas + filtros */}
      <div className="barra-modo-rolagem">
        {[["prontas", "Prontas"], ["todas", "Minhas"], ["grimorio", "+ Grimório"]].map(([k, n]) => (
          <button key={k} type="button" className={`chip ${subAba === k ? "ativo" : ""}`} onClick={() => setSubAba(k)}>{n}</button>
        ))}
        {podeEditar && (
          <>
            <span className="espaco" />
            <button type="button" className="chip" onClick={() => setModalCustom({ nivel: 0, escola: "Evocação" })}>
              <Icone nome="maisUm" tamanho={13} /> Custom
            </button>
          </>
        )}
      </div>

      <div className="filtros-magias-ficha">
        <input className="campo" placeholder="Buscar magia…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {subAba === "grimorio" && classeMatch && (
          <button type="button" className={`chip ${soMinhaClasse ? "ativo" : ""}`} onClick={() => setSoMinhaClasse((v) => !v)}>
            {classeMatch}
          </button>
        )}
        <button type="button" className={`chip ${filtroTag === "conc" ? "ativo" : ""}`} onClick={() => setFiltroTag(filtroTag === "conc" ? "" : "conc")}>C</button>
        <button type="button" className={`chip ${filtroTag === "ritual" ? "ativo" : ""}`} onClick={() => setFiltroTag(filtroTag === "ritual" ? "" : "ritual")}>R</button>
      </div>

      {!catalogo ? (
        <p className="suave-min" style={{ padding: "1rem 0" }}>Carregando grimório…</p>
      ) : agrupadas.length === 0 ? (
        <p className="vazio">
          {subAba === "prontas"
            ? "Nenhuma magia pronta ainda. Toque em “+ Grimório” para adicionar (ou defina sua subclasse na aba Perfil)."
            : "Nenhuma magia encontrada."}
        </p>
      ) : (
        agrupadas.map(([nivel, lista]) => (
          <div key={nivel} className="grupo-magias-ficha">
            <h3 className="titulo-nivel">{nomeNivel(nivel)}</h3>
            <div className="lista-magias-ficha">
              {lista.slice(0, subAba === "grimorio" && !termo && !soMinhaClasse ? 50 : 200).map((m) => {
                const ehSempre = subInfo.ids.has(m.id);
                return (
                  <div key={m.id} className={`card-magia-ficha ${ehSempre || preparadas.has(m.id) ? "is-prep" : conhecidas.has(m.id) ? "is-con" : ""}`}>
                    <button type="button" className="card-magia-corpo" onClick={() => setAberta(m)}>
                      <strong>
                        {m.nome}
                        {ehSempre && <span className="etiqueta destaque" style={{ marginLeft: ".35rem" }}>{subInfo.rotulo || "Subclasse"}</span>}
                      </strong>
                      <small>
                        {m.tempo} · {m.alcance}
                        {m.concentracao ? " · C" : ""}
                        {m.ritual ? " · R" : ""}
                      </small>
                    </button>
                    {subAba === "grimorio" ? (
                      <button
                        type="button"
                        className={`botao mini ${ehSempre || conhecidas.has(m.id) ? "sec" : ""}`}
                        disabled={ehSempre}
                        onClick={() => alternarConhecida(m.id)}
                      >
                        {ehSempre || conhecidas.has(m.id) ? "✓" : "+"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="botao mini"
                        onClick={() => (nivel === 0 ? conjurar(m, 0, false) : setAberta(m))}
                      >
                        {nivel === 0 ? "Usar" : "Ver"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}

      <SheetMagia
        magia={aberta}
        conhecida={aberta ? conhecidas.has(aberta.id) || subInfo.ids.has(aberta.id) : false}
        preparada={aberta ? preparadas.has(aberta.id) || subInfo.ids.has(aberta.id) : false}
        podeEditar={podeEditar}
        espacos={f.espacos}
        aoFechar={() => setAberta(null)}
        aoAlternarConhecida={alternarConhecida}
        aoAlternarPreparada={alternarPreparada}
        aoConjurar={conjurar}
        aoRemoverCustom={removerCustom}
      />

      <Modal
        aberto={!!modalCustom}
        titulo="Magia Personalizada"
        aoFechar={() => setModalCustom(null)}
        rodape={
          <>
            <button type="button" className="botao sec" onClick={() => setModalCustom(null)}>Cancelar</button>
            <button type="button" className="botao" onClick={salvarCustom}>Adicionar</button>
          </>
        }
      >
        {modalCustom && (
          <div className="formulario">
            <label className="rotulo largo"><span>Nome</span><input className="campo" value={modalCustom.nome || ""} onChange={(e) => setModalCustom({ ...modalCustom, nome: e.target.value })} /></label>
            <label className="rotulo"><span>Nível</span><input className="campo" type="number" min="0" max="9" value={modalCustom.nivel ?? 0} onChange={(e) => setModalCustom({ ...modalCustom, nivel: e.target.value })} /></label>
            <label className="rotulo"><span>Escola</span>
              <select className="campo" value={modalCustom.escola || "Evocação"} onChange={(e) => setModalCustom({ ...modalCustom, escola: e.target.value })}>
                {ESCOLAS.map((esc) => <option key={esc} value={esc}>{esc}</option>)}
              </select>
            </label>
            <label className="rotulo"><span>Tempo</span><input className="campo" value={modalCustom.tempo || ""} onChange={(e) => setModalCustom({ ...modalCustom, tempo: e.target.value })} placeholder="1 ação" /></label>
            <label className="rotulo"><span>Alcance</span><input className="campo" value={modalCustom.alcance || ""} onChange={(e) => setModalCustom({ ...modalCustom, alcance: e.target.value })} placeholder="18 m" /></label>
            <label className="marcar"><input type="checkbox" checked={!!modalCustom.concentracao} onChange={(e) => setModalCustom({ ...modalCustom, concentracao: e.target.checked })} /> Concentração</label>
            <label className="marcar"><input type="checkbox" checked={!!modalCustom.ritual} onChange={(e) => setModalCustom({ ...modalCustom, ritual: e.target.checked })} /> Ritual</label>
            <label className="rotulo largo"><span>Resumo / Efeito</span><textarea className="campo" rows={3} value={modalCustom.resumo || ""} onChange={(e) => setModalCustom({ ...modalCustom, resumo: e.target.value })} /></label>
          </div>
        )}
      </Modal>
    </div>
  );
}
