"use client";
// Wiki de Conhecimento Unificada (/wiki):
// Tudo o que o Mestre já liberou para os jogadores (NPCs, Locais, Itens e Anotações) em um só lugar,
// com busca global instantânea.
import { useMemo, useState } from "react";
import Link from "next/link";
import Topo from "../../components/Topo";
import Icone from "../../components/Icone";
import Modal from "../../components/Modal";
import { useColecao, useSessao } from "../../lib/cliente";

const ABAS = [
  { id: "todos", nome: "Tudo", icone: "diario" },
  { id: "npcs", nome: "NPCs", icone: "npc" },
  { id: "locais", nome: "Locais", icone: "local" },
  { id: "itens", nome: "Itens", icone: "mochila" },
  { id: "anotacoes", nome: "Anotações", icone: "pena" },
];

export default function Wiki() {
  const sessao = useSessao();
  const { itens: npcs } = useColecao("npcs", { ativo: !!sessao });
  const { itens: locais } = useColecao("locais", { ativo: !!sessao });
  const { itens: itens } = useColecao("itens", { ativo: !!sessao });
  const { itens: anotacoes } = useColecao("anotacoes", { ativo: !!sessao });

  const [aba, setAba] = useState("todos");
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(null);

  const tudo = useMemo(() => {
    const mapear = (arr, tipo, rotulo, icone) =>
      (arr || []).map((x) => ({
        ...x,
        _tipo: tipo,
        _rotulo: rotulo,
        _icone: icone,
        _titulo: x.nome || x.titulo || "(sem título)",
        _sub: x.regiao || x.categoria || x.autorNome || "",
        _texto: x.descricao || x.texto || x.notas || x.resumo || "",
      }));
    return [
      ...mapear(npcs, "npcs", "NPC", "npc"),
      ...mapear(locais, "locais", "Local", "local"),
      ...mapear(itens, "itens", "Item", "mochila"),
      ...mapear(anotacoes, "anotacoes", "Anotação", "pena"),
    ];
  }, [npcs, locais, itens, anotacoes]);

  const termo = busca.trim().toLowerCase();
  const filtrado = useMemo(
    () =>
      tudo.filter(
        (x) =>
          (aba === "todos" || x._tipo === aba) &&
          (!termo || `${x._titulo} ${x._sub} ${x._texto}`.toLowerCase().includes(termo))
      ),
    [tudo, aba, termo]
  );

  if (!sessao) return <main className="centro"><p className="suave">Carregando…</p></main>;

  return (
    <main className="painel">
      <Topo icone="📖" titulo="Wiki da Mesa" sessao={sessao}>
        <Link href="/anotacoes" className="botao sec mini">
          <Icone nome="pena" tamanho={15} /> Minhas Anotações
        </Link>
      </Topo>

      <p className="suave" style={{ marginBottom: ".8rem" }}>
        Conhecimento descoberto pelo grupo: NPCs, lugares, itens e registros liberados pelo mestre.
      </p>

      <div className="filtros">
        <input
          className="campo busca"
          placeholder="Buscar em toda a Wiki (NPC, local, item, anotação)…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="abas" role="tablist">
        {ABAS.map((a) => {
          const qtd = a.id === "todos" ? tudo.length : tudo.filter((x) => x._tipo === a.id).length;
          return (
            <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} className={`aba ${aba === a.id ? "ativa" : ""}`} onClick={() => setAba(a.id)}>
              {a.nome} <small>{qtd}</small>
            </button>
          );
        })}
      </div>

      {filtrado.length === 0 ? (
        <p className="vazio">Nenhum registro encontrado ainda.</p>
      ) : (
        <div className="lista">
          {filtrado.map((item) => (
            <button
              key={`${item._tipo}-${item.id}`}
              type="button"
              className={`cartao item ${item.imagem ? "com-imagem" : ""}`}
              onClick={() => setAberto(item)}
            >
              {item.imagem && <img className="miniatura" src={item.imagem} alt={item._titulo} loading="lazy" />}
              <span className="etiquetas">
                <span className="etiqueta destaque">{item._rotulo}</span>
                {item._sub && <span className="etiqueta">{item._sub}</span>}
              </span>
              <strong>{item._titulo}</strong>
              {item._texto && <small>{item._texto.slice(0, 120)}{item._texto.length > 120 ? "…" : ""}</small>}
            </button>
          ))}
        </div>
      )}

      <Modal aberto={!!aberto} titulo={aberto?._titulo || ""} aoFechar={() => setAberto(null)} grande>
        {aberto && (
          <div>
            {aberto.imagem && <img src={aberto.imagem} alt={aberto._titulo} className="imagem-leitura" />}
            <div className="etiquetas" style={{ marginBottom: ".6rem" }}>
              <span className="etiqueta destaque">{aberto._rotulo}</span>
              {aberto._sub && <span className="etiqueta">{aberto._sub}</span>}
              {sessao.mestre && aberto.visivel === false && <span className="etiqueta">Oculto dos jogadores</span>}
            </div>
            {aberto._texto && <p style={{ whiteSpace: "pre-wrap" }}>{aberto._texto}</p>}
            {sessao.mestre && aberto.segredo && (
              <div className="condicao" style={{ marginTop: ".8rem", borderStyle: "dashed" }}>
                <strong>Segredo do Mestre</strong>
                <p style={{ whiteSpace: "pre-wrap", margin: ".3rem 0 0" }}>{aberto.segredo}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </main>
  );
}
