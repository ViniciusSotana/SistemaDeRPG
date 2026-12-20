"use client";
// Barra de navegação no rodapé (mobile): Ficha, Combate, Magias, Mapa e Mais (bottom-sheet).
// Fica oculta dentro da ficha (/fichas/[id]) para manter a tela 100% limpa.
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSessaoContext } from "./SessaoProvider";
import Icone from "./Icone";
import Modal from "./Modal";

export default function NavInferior() {
  const { sessao, sair } = useSessaoContext();
  const caminho = usePathname() || "/";
  const [maisAberto, setMaisAberto] = useState(false);

  if (!sessao) return null;
  if (/^\/fichas\/[^/]+/.test(caminho)) return null;

  const mestre = sessao.mestre;
  const itens = [
    { rota: "/fichas", icone: "ficha", nome: "Fichas" },
    mestre ? { rota: "/iniciativa", icone: "dado", nome: "Iniciativa" } : { rota: "/combate", icone: "combate", nome: "Combate" },
    { rota: "/magias", icone: "magia", nome: "Magias" },
    { rota: "/mapa", icone: "mapa", nome: "Mapa" },
  ];
  const extras = [
    { rota: "/", icone: "inicio", nome: "Início" },
    { rota: "/wiki", icone: "diario", nome: "Wiki" },
    { rota: "/calendario", icone: "calendario", nome: "Calendário" },
    { rota: "/anotacoes", icone: "diario", nome: "Anotações" },
    ...(mestre ? [
      { rota: "/npcs", icone: "npc", nome: "NPCs" },
      { rota: "/locais", icone: "local", nome: "Locais" },
      { rota: "/itens", icone: "mochila", nome: "Itens" },
      { rota: "/som", icone: "som", nome: "Mesa de Som" },
      { rota: "/encontros", icone: "encontros", nome: "Encontros" },
    ] : []),
  ];

  const ativo = (r) => (r === "/" ? caminho === "/" : caminho.startsWith(r));
  return (
    <>
      <nav className="nav-inferior" aria-label="Navegação principal">
        {itens.map((i) => (
          <Link key={i.rota} href={i.rota} className={ativo(i.rota) ? "ativo" : ""} aria-current={ativo(i.rota) ? "page" : undefined}>
            <span className="icone-nav" aria-hidden="true"><Icone nome={i.icone} tamanho={22} /></span>
            <span>{i.nome}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setMaisAberto(true)} aria-label="Mais módulos">
          <span className="icone-nav" aria-hidden="true"><Icone nome="mais" tamanho={22} /></span>
          <span>Mais</span>
        </button>
      </nav>

      <Modal aberto={maisAberto} titulo="Navegar pela Mesa" aoFechar={() => setMaisAberto(false)}>
        <div className="mais-grade">
          {extras.map((e) => (
            <Link key={e.rota} href={e.rota} className="mais-item" onClick={() => setMaisAberto(false)}>
              <Icone nome={e.icone} tamanho={20} />
              <span>{e.nome}</span>
            </Link>
          ))}
        </div>
        <div className="linha" style={{ marginTop: "1rem" }}>
          <button type="button" className="botao sec" onClick={() => { setMaisAberto(false); sair(); }}>Trocar pessoa</button>
        </div>
      </Modal>
    </>
  );
}
