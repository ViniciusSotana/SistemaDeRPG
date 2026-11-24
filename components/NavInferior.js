"use client";
// Barra de navegação no rodapé, só em telas pequenas (celular).
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "../lib/cliente";

export default function NavInferior() {
  const [sessao, setSessao] = useState(null);
  const caminho = usePathname() || "/";
  useEffect(() => {
    api("/api/sessao").then((s) => setSessao(s.quem ? s : null)).catch(() => {});
  }, [caminho]);
  if (!sessao) return null;

  const mestre = sessao.quem === "mestre";
  const itens = [
    { rota: "/", icone: "🏠", nome: "Início" },
    { rota: "/fichas", icone: "📜", nome: "Fichas" },
    mestre ? { rota: "/iniciativa", icone: "🎲", nome: "Iniciativa" } : { rota: "/combate", icone: "⚔️", nome: "Combate" },
    { rota: "/magias", icone: "✨", nome: "Magias" },
    { rota: "/calendario", icone: "🌙", nome: "Calendário" },
  ];
  const ativo = (r) => (r === "/" ? caminho === "/" : caminho.startsWith(r));
  return (
    <nav className="nav-inferior" aria-label="Navegação principal">
      {itens.map((i) => (
        <Link key={i.rota} href={i.rota} className={ativo(i.rota) ? "ativo" : ""} aria-current={ativo(i.rota) ? "page" : undefined}>
          <span className="icone-nav" aria-hidden="true">{i.icone}</span>
          <span>{i.nome}</span>
        </Link>
      ))}
    </nav>
  );
}
