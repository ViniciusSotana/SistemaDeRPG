"use client";
// Barra fixa no topo: marca da mesa, links desktop, badge de Mestre, indicador de som e seletor de tema.
// Fica oculta dentro da ficha (/fichas/[id]) para modo tela limpa.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Dado from "./Dado";
import Icone from "./Icone";
import { useSessaoContext } from "./SessaoProvider";
import { TEMAS, aplicarTema, temaPadrao } from "../lib/temas";

export default function BarraTopo() {
  const { sessao } = useSessaoContext();
  const caminho = usePathname() || "/";
  const [tema, setTema] = useState(temaPadrao);
  const [aberto, setAberto] = useState(false);
  const [somAtivo, setSomAtivo] = useState(false);
  const caixa = useRef(null);

  useEffect(() => {
    const salvo = document.documentElement.dataset.tema || temaPadrao;
    setTema(salvo);
    aplicarTema(salvo);
  }, []);

  useEffect(() => {
    const onSom = (e) => setSomAtivo(!!e.detail?.tocando);
    window.addEventListener("mesa-som-status", onSom);
    return () => window.removeEventListener("mesa-som-status", onSom);
  }, []);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e) => { if (!caixa.current?.contains(e.target)) setAberto(false); };
    const esc = (e) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", fora); document.removeEventListener("keydown", esc); };
  }, [aberto]);

  if (/^\/fichas\/[^/]+/.test(caminho)) return null;

  const ativo = (r) => (r === "/" ? caminho === "/" : caminho.startsWith(r));
  const atual = TEMAS.find((t) => t.id === tema) || TEMAS[0];
  return (
    <header className="barra-topo">
      <Link href="/" className="marca" aria-label="Início">
        <Dado tamanho={30} valor={20} titulo="Mesa de Baróvia" />
        <span>Mesa de Baróvia</span>
      </Link>

      {sessao && (
        <nav className="nav-desktop" aria-label="Atalhos">
          <Link href="/fichas" className={ativo("/fichas") ? "ativo" : ""}>Fichas</Link>
          <Link href={sessao.mestre ? "/iniciativa" : "/combate"} className={ativo(sessao.mestre ? "/iniciativa" : "/combate") ? "ativo" : ""}>
            {sessao.mestre ? "Iniciativa" : "Combate"}
          </Link>
          <Link href="/magias" className={ativo("/magias") ? "ativo" : ""}>Magias</Link>
          <Link href="/mapa" className={ativo("/mapa") ? "ativo" : ""}>Mapa</Link>
          <Link href="/wiki" className={ativo("/wiki") ? "ativo" : ""}>Wiki</Link>
          <Link href="/calendario" className={ativo("/calendario") ? "ativo" : ""}>Calendário</Link>
          {sessao.mestre && <Link href="/som" className={ativo("/som") ? "ativo" : ""}>Som</Link>}
        </nav>
      )}

      <div className="barra-topo-acoes">
        {sessao && somAtivo && (
          <button
            type="button"
            className="hud-btn-icon is-som-ativo"
            onClick={() => window.dispatchEvent(new CustomEvent("abrir-mini-player"))}
            title="Som da mesa tocando"
            aria-label="Controle de som da mesa"
          >
            <Icone nome="ondas" tamanho={18} />
          </button>
        )}
        {sessao?.mestre && (
          <span className="badge-mestre" title="Você está conduzindo a mesa">
            <Icone nome="coroa" tamanho={14} /> <span>Mestre</span>
          </span>
        )}
        <div className="menu-tema" ref={caixa}>
          <button className="botao-tema" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} aria-haspopup="true" aria-label="Trocar tema visual">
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
      </div>
    </header>
  );
}
