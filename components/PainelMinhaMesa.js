"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useColecao, useEventos } from "../lib/cliente";
import Icone from "./Icone";

const ATRIBUTOS = ["for", "des", "con", "int", "sab", "car"];
const rotuloCondicao = (id) => String(id || "").replace(/-/g, " ").replace(/^./, (x) => x.toUpperCase());
const percentual = (atual, max) => Math.max(0, Math.min(100, Math.round((Number(atual || 0) / Math.max(1, Number(max || 1))) * 100)));
const mod = (valor) => Math.floor((Number(valor ?? 10) - 10) / 2);
const sinal = (valor) => `${Number(valor) >= 0 ? "+" : ""}${Number(valor) || 0}`;

function CartaoPersonagem({ personagem }) {
  const ataques = Array.isArray(personagem.ataques) ? personagem.ataques : [];
  const principal = ataques.find((a) => a.principal) || ataques[0];
  return (
    <article className="minha-mesa-personagem cartao">
      <div className="minha-mesa-personagem-topo">
        <div className="minha-mesa-avatar">
          {personagem.imagem
            ? <img src={personagem.imagem} alt={`Retrato de ${personagem.nome || "personagem"}`} loading="lazy" />
            : String(personagem.nome || "PJ").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
        </div>
        <div className="minha-mesa-identidade">
          <span className="sobrelinha">SEU PERSONAGEM</span>
          <h3>{personagem.nome || "Aventureiro"}</h3>
          <p>{[personagem.raca, personagem.classe, personagem.subclasse, `Nível ${personagem.nivel || 1}`].filter(Boolean).join(" · ")}</p>
        </div>
        <Link href={`/fichas/${personagem.id}`} className="botao mini">Abrir ficha <Icone nome="avancar" tamanho={14}/></Link>
      </div>
      <div className="minha-mesa-resumo">
        <div className="minha-mesa-pv">
          <div className="minha-mesa-pv-linha"><span>VIDA</span><strong>{Number(personagem.pvAtual) || 0}<small> / {Number(personagem.pvMax) || 1} PV</small></strong></div>
          <div className="minha-mesa-pv-trilho"><span style={{ width: `${percentual(personagem.pvAtual, personagem.pvMax)}%` }}/></div>
          {Number(personagem.pvTemp) > 0 && <small className="minha-mesa-temp">+{personagem.pvTemp} PV temporários</small>}
        </div>
        <div className="minha-mesa-defesa"><span>CA</span><strong>{personagem.ca ?? 10}</strong></div>
        <div className="minha-mesa-defesa"><span>INICIATIVA</span><strong>{sinal(mod(personagem.atributos?.des) + (Number(personagem.iniciativaBonus) || 0))}</strong></div>
      </div>
      <div className="minha-mesa-atributos">
        {ATRIBUTOS.map((id) => <div key={id}><span>{id.toUpperCase()}</span><strong>{sinal(mod(personagem.atributos?.[id]))}</strong></div>)}
      </div>
      {principal && <div className="minha-mesa-ataque"><span><Icone nome="combate" tamanho={14}/> {principal.nome || "Ataque principal"}</span><b>{principal.bonus === "" || principal.bonus == null ? "Bônus não definido" : sinal(principal.bonus)}</b><small>{principal.dano || "Dano não configurado"}</small></div>}
      {(personagem.condicoes?.length > 0 || Number(personagem.exaustao) > 0 || personagem.concentracao) && (
        <div className="minha-mesa-estados">
          {(personagem.condicoes || []).map((cond) => <span key={cond} className="minha-mesa-condicao">{rotuloCondicao(cond)}</span>)}
          {Number(personagem.exaustao) > 0 && <span className="minha-mesa-condicao">Exaustão {personagem.exaustao}</span>}
          {personagem.concentracao && <span className="minha-mesa-condicao is-concentracao">Concentração: {personagem.concentracao}</span>}
        </div>
      )}
      <div className="minha-mesa-acoes">
        <Link href={`/fichas/${personagem.id}`}><Icone nome="ficha" tamanho={16}/> Ficha completa</Link>
        <Link href="/mapa"><Icone nome="mapa" tamanho={16}/> Mapa revelado</Link>
        <Link href="/magias"><Icone nome="magia" tamanho={16}/> Grimório</Link>
      </div>
    </article>
  );
}

export default function PainelMinhaMesa({ sessao }) {
  const { itens: fichas, erro, recarregar } = useColecao("fichas", { ativo: !!sessao && !sessao.mestre, intervalo: 45000 });
  const [combate, setCombate] = useState(null);

  const carregarCombate = useCallback(async () => {
    try {
      const r = await fetch("/api/iniciativa?visao=jogador", { cache: "no-store" });
      if (r.ok) setCombate(await r.json());
      else setCombate(null);
    } catch { setCombate(null); }
  }, []);

  useEffect(() => { carregarCombate(); }, [carregarCombate]);
  useEffect(() => {
    if (sessao && !sessao.mestre) recarregar();
  }, [sessao?.quem, sessao?.mestre, recarregar]);
  useEventos((ev) => {
    if (ev.tipo === "turno" || ev.colecao === "iniciativa" || ev.colecao === "fichas" || ev.tipo === "reconectado") carregarCombate();
  }, !!sessao && !sessao.mestre);

  if (sessao?.mestre) return null;
  if (erro) return <section className="minha-mesa"><p className="erro">{erro}</p></section>;
  if (!Array.isArray(fichas)) return <section className="minha-mesa"><p className="suave">Preparando sua ficha…</p></section>;

  return (
    <section className="minha-mesa" aria-label="Minha Mesa">
      <div className="minha-mesa-cabecalho">
        <div>
          <p className="sobrelinha">SEU PAINEL DE SESSÃO</p>
          <h2>Minha Mesa</h2>
          <p className="suave">Tudo que você precisa consultar, sem interromper a partida.</p>
        </div>
        <Link className="botao sec mini" href="/fichas"><Icone nome="ficha" tamanho={15}/> Minhas fichas</Link>
      </div>

      {combate?.ativo && (() => {
        const combatenteVez = (combate.combatentes || []).find((c) => c.id === combate.vezId);
        const suaVez = !!combatenteVez && combatenteVez.tipo === "pj" && combatenteVez.dono === sessao.quem;
        return (
          <div className={`minha-mesa-combate ${suaVez ? "sua-vez" : ""}`} role="status">
            <div className="minha-mesa-combate-icone"><Icone nome="combate" tamanho={22}/></div>
            <div className="minha-mesa-combate-info">
              <strong>{suaVez ? "É sua vez!" : `Combate em andamento · Rodada ${combate.rodada}`}</strong>
              <span>{combatenteVez ? `Vez de ${combatenteVez.nome}` : "Acompanhe a iniciativa"}</span>
            </div>
            <Link href="/combate" className="botao mini">Ver combate</Link>
          </div>
        );
      })()}

      {!fichas.length ? (
        <div className="minha-mesa-vazio cartao">
          <Icone nome="ficha" tamanho={28}/>
          <strong>Sua ficha ainda não está vinculada</strong>
          <p>Peça ao mestre para associar uma ficha ao seu jogador.</p>
        </div>
      ) : (
        <div className="minha-mesa-lista">{fichas.map((personagem) => <CartaoPersonagem key={personagem.id} personagem={personagem}/>)}</div>
      )}
    </section>
  );
}
