"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Topo from "../../components/Topo";
import { api, useColecao, useJogadores, useSessao } from "../../lib/cliente";
import { CONDICOES, fichaNova } from "../../lib/dnd";

export default function Fichas() {
  const sessao = useSessao();
  const jogadores = useJogadores();
  const { itens, erro } = useColecao("fichas", { ativo: !!sessao });
  const router = useRouter();
  const [criando, setCriando] = useState(false);

  if (!sessao) return <main className="centro"><p className="suave">Carregando…</p></main>;

  async function criar() {
    setCriando(true);
    const nova = await api("/api/dados/fichas", "POST", fichaNova(sessao.mestre ? "" : sessao.quem));
    router.push(`/fichas/${nova.id}`);
  }

  const nomeJogador = (id) => jogadores.find((j) => j.id === id)?.nome;
  // Minhas fichas primeiro, depois as do grupo.
  const lista = [...(itens || [])].sort((a, b) => (b.dono === sessao.quem) - (a.dono === sessao.quem) || a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <main className="painel">
      <Topo icone="📜" titulo="Fichas" sessao={sessao}>
        <button className="botao" onClick={criar} disabled={criando}>+ Nova ficha</button>
      </Topo>
      {erro && <p className="erro">{erro}</p>}
      {itens && lista.length === 0 && <p className="vazio">Nenhuma ficha criada ainda.</p>}
      <div className="lista">
        {lista.map((f) => {
          const pct = Math.max(0, Math.min(100, (Number(f.pvAtual) / Math.max(1, Number(f.pvMax))) * 100));
          return (
            <Link key={f.id} href={`/fichas/${f.id}`} className={`cartao item ${f.imagem ? "com-imagem" : ""}`}>
              {f.imagem && <img className="miniatura retrato-mini" src={f.imagem} alt="" loading="lazy" />}
              <strong>{f.nome}</strong>
              <small>{[f.raca, f.classe && `${f.classe} ${f.nivel}`].filter(Boolean).join(" · ") || "—"}</small>
              <small>{nomeJogador(f.dono) ? `de ${nomeJogador(f.dono)}` : "do mestre"}</small>
              <div className="barra" title={`${f.pvAtual}/${f.pvMax} PV`}><span style={{ width: `${pct}%` }} /></div>
              <span className="etiquetas">
                <span className="etiqueta">CA {f.ca}</span>
                <span className="etiqueta">PV {f.pvAtual}/{f.pvMax}</span>
                {f.dono === sessao.quem && <span className="etiqueta destaque">sua</span>}
                {CONDICOES.filter((c) => (f.condicoes || []).includes(c.id)).map((c) => (
                  <span key={c.id} className="etiqueta condicao-tag" title={c.nome}>{c.icone} {c.nome}</span>
                ))}
                {Number(f.exaustao) > 0 && <span className="etiqueta condicao-tag">😩 Exaustão {f.exaustao}</span>}
              </span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
