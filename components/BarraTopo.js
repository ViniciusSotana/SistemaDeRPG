"use client";
// Barra fixa no topo: marca da mesa (volta ao início) e o seletor de tema.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Dado from "./Dado";
import { TEMAS, aplicarTema, temaPadrao } from "../lib/temas";

export default function BarraTopo() {
  const [tema, setTema] = useState(temaPadrao);
  const [aberto, setAberto] = useState(false);
  const caixa = useRef(null);

  useEffect(() => { setTema(aplicarTema(document.documentElement.dataset.tema || temaPadrao)); }, []);

  // Fecha o menu ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!aberto) return;
    const fora = (e) => { if (!caixa.current?.contains(e.target)) setAberto(false); };
    const esc = (e) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", fora); document.removeEventListener("keydown", esc); };
  }, [aberto]);

  const atual = TEMAS.find((t) => t.id === tema) || TEMAS[0];
  return (
    <header className="barra-topo">
      <Link href="/" className="marca" aria-label="Início">
        <Dado tamanho={30} valor={20} titulo="Mesa de Baróvia" />
        <span>Mesa de Baróvia</span>
      </Link>
      <div className="menu-tema" ref={caixa}>
        <button className="botao-tema" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} aria-haspopup="true">
          <span className="amostra">{atual.amostra.map((c) => <i key={c} style={{ background: c }} />)}</span>
          <span className="nome-tema">{atual.nome}</span>
        </button>
        {aberto && (
          <div className="lista-temas" role="menu">
            {TEMAS.map((t) => (
              <button key={t.id} role="menuitemradio" aria-checked={t.id === tema} className={`opcao-tema ${t.id === tema ? "ativo" : ""}`}
                onClick={() => { setTema(aplicarTema(t.id)); setAberto(false); }}>
                <span className="amostra grande">{t.amostra.map((c) => <i key={c} style={{ background: c }} />)}</span>
                <span>
                  <strong>{t.nome}</strong>
                  <small>{t.descricao}</small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
