"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import HojeBarovia from "../components/HojeBarovia";
import D20Rolavel from "../components/D20Rolavel";
import Dado from "../components/Dado";

const MODULOS = [
  { icone: "📜", nome: "Fichas", rota: "/fichas", desc: "Fichas de personagem de D&D 5e", quem: "todos" },
  { icone: "🧛", nome: "NPCs", rota: "/npcs", desc: "Personagens e monstros da campanha", quem: "todos" },
  { icone: "🏰", nome: "Locais", rota: "/locais", desc: "Lugares de Barovia e arredores", quem: "todos" },
  { icone: "🎒", nome: "Itens", rota: "/itens", desc: "Armas, armaduras e itens gerais", quem: "todos" },
  { icone: "✨", nome: "Magias", rota: "/magias", desc: "Grimório: magias conhecidas e preparadas", quem: "todos" },
  { icone: "📅", nome: "Calendário", rota: "/calendario", desc: "Luas de Baróvia e eventos da campanha", quem: "todos" },
  { icone: "📖", nome: "Anotações", rota: "/anotacoes", desc: "Diário da campanha", quem: "todos" },
  { icone: "⚔️", nome: "Combate", rota: "/combate", desc: "Ordem de iniciativa e situação da luta", quem: "jogadores" },
  { icone: "🎲", nome: "Iniciativa", rota: "/iniciativa", desc: "Controle de combate", quem: "mestre" },
  { icone: "🐺", nome: "Encontros", rota: "/encontros", desc: "Gerador de encontros por nível e tabela de Baróvia", quem: "mestre" },
];

export default function Home() {
  const [sessao, setSessao] = useState(undefined);
  const [jogadores, setJogadores] = useState([]);
  const [pedindoPin, setPedindoPin] = useState(false);
  const [pin, setPin] = useState("");
  const [erro, setErro] = useState("");

  async function carregar() {
    const [s, j] = await Promise.all([
      fetch("/api/sessao").then((r) => r.json()),
      fetch("/api/jogadores").then((r) => r.json()),
    ]);
    setSessao(s.quem ? s : null);
    setJogadores(j);
  }

  useEffect(() => { carregar(); }, []);

  async function entrar(quem, pinDigitado) {
    setErro("");
    const r = await fetch("/api/sessao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quem, pin: pinDigitado }),
    });
    if (!r.ok) {
      const d = await r.json();
      setErro(d.erro || "Não foi possível entrar");
      return;
    }
    setPedindoPin(false);
    setPin("");
    carregar();
  }

  async function sair() {
    await fetch("/api/sessao", { method: "DELETE" });
    setSessao(null);
  }

  if (sessao === undefined) return <main className="centro"><p className="suave">Carregando…</p></main>;

  if (!sessao) {
    return (
      <main className="centro entrada">
        <Dado tamanho={96} valor={20} className="selo-entrada" titulo="Mesa de Baróvia" />
        <h1>Quem senta à mesa?</h1>
        <p className="suave">Maldição de Strahd. Escolha seu personagem para entrar em Baróvia.</p>
        <div className="grade fichas-entrada">
          {jogadores.map((j) => (
            <button key={j.id} className="cartao ficha-token" onClick={() => entrar(j.id)}>
              <span className="token" aria-hidden="true">{j.nome.trim().split(/\s+/).slice(0, 2).map((x) => x.charAt(0).toUpperCase()).join("")}</span>
              <strong>{j.nome}</strong>
            </button>
          ))}
          <button className="cartao ficha-token mestre" onClick={() => { setPedindoPin(true); setErro(""); }}>
            <span className="token" aria-hidden="true">♛</span>
            <strong>Mestre</strong>
          </button>
        </div>

        {pedindoPin && (
          <div className="fundo" onClick={() => setPedindoPin(false)}>
            <div className="caixa" onClick={(e) => e.stopPropagation()}>
              <h2>PIN do Mestre</h2>
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && entrar("mestre", pin)}
                placeholder="••••"
              />
              {erro && <p className="erro">{erro}</p>}
              <div className="linha">
                <button className="botao sec" onClick={() => setPedindoPin(false)}>Cancelar</button>
                <button className="botao" onClick={() => entrar("mestre", pin)}>Entrar</button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  const ehMestre = sessao.quem === "mestre";
  return (
    <main className="painel inicio">
      <section className="heroi">
        <div className="heroi-texto">
          <p className="suave">{ehMestre ? "Você conduz a mesa esta noite." : "As brumas se fecham atrás de você."}</p>
          <h1>{ehMestre ? "Mestre de Baróvia" : sessao.nome}</h1>
          <button className="botao sec" onClick={sair}>Trocar pessoa</button>
        </div>
        <D20Rolavel tamanho={150} />
      </section>
      <HojeBarovia />
      <nav className="modulos" aria-label="Módulos">
        {MODULOS.filter((m) => m.quem === "todos" || (m.quem === "mestre" ? ehMestre : !ehMestre)).map((m) => (
          <Link key={m.nome} href={m.rota} className="cartao modulo">
            <span className="medalhao" aria-hidden="true">{m.icone}</span>
            <span className="modulo-texto">
              <strong>{m.nome}</strong>
              <small>{m.desc}</small>
            </span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
