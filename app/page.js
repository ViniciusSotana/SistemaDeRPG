"use client";
import Link from "next/link";
import { useState } from "react";
import HojeBarovia from "../components/HojeBarovia";
import PainelMinhaMesa from "../components/PainelMinhaMesa";
import D20Rolavel from "../components/D20Rolavel";
import Dado from "../components/Dado";
import Icone from "../components/Icone";
import Modal from "../components/Modal";
import { useSessaoContext } from "../components/SessaoProvider";

const MODULOS = [
  { icone: "ficha", nome: "Fichas", rota: "/fichas", desc: "Fichas rápidas de D&D 5e", quem: "todos" },
  { icone: "diario", nome: "Wiki da Mesa", rota: "/wiki", desc: "Tudo que o grupo já descobriu", quem: "todos" },
  { icone: "mapa", nome: "Mapa", rota: "/mapa", desc: "Mapa da região sob a névoa", quem: "todos" },
  { icone: "magia", nome: "Magias", rota: "/magias", desc: "Grimório: conhecidas e preparadas", quem: "todos" },
  { icone: "npc", nome: "NPCs", rota: "/npcs", desc: "Gerenciar personagens e criaturas", quem: "mestre" },
  { icone: "local", nome: "Locais", rota: "/locais", desc: "Gerenciar lugares e segredos", quem: "mestre" },
  { icone: "mochila", nome: "Itens", rota: "/itens", desc: "Gerenciar armas, armaduras e itens", quem: "mestre" },
  { icone: "calendario", nome: "Calendário", rota: "/calendario", desc: "Luas de Baróvia e eventos", quem: "todos" },
  { icone: "diario", nome: "Anotações", rota: "/anotacoes", desc: "Diário da campanha", quem: "todos" },
  { icone: "combate", nome: "Combate", rota: "/combate", desc: "Ordem de iniciativa da luta", quem: "jogadores" },
  { icone: "dado", nome: "Iniciativa", rota: "/iniciativa", desc: "Controle de combate", quem: "mestre" },
  { icone: "som", nome: "Mesa de Som", rota: "/som", desc: "Músicas, clima e efeitos da mesa", quem: "mestre" },
  { icone: "encontros", nome: "Encontros", rota: "/encontros", desc: "Gerador e tabelas de encontro", quem: "mestre" },
];

export default function Home() {
  const { sessao, carregando, jogadores, entrar: entrarSessao, sair } = useSessaoContext();
  const [pedindoPin, setPedindoPin] = useState(false);
  const [pin, setPin] = useState("");
  const [erro, setErro] = useState("");

  async function entrar(quem, pinDigitado) {
    setErro("");
    try {
      await entrarSessao(quem, pinDigitado);
      setPedindoPin(false);
      setPin("");
    } catch (e) {
      setErro(e.message || "Não foi possível entrar");
    }
  }

  if (carregando) return <main className="centro"><p className="suave">Carregando…</p></main>;

  if (!sessao) {
    return (
      <main className="centro entrada">
        <Dado tamanho={96} valor={20} className="selo-entrada" titulo="Mesa de Baróvia" />
        <h1>Quem senta à mesa?</h1>
        <p className="suave">Escolha seu personagem para entrar em Baróvia.</p>
        <div className="grade fichas-entrada">
          {jogadores.map((j) => (
            <button key={j.id} className="cartao ficha-token" onClick={() => entrar(j.id)}>
              <span className="token" aria-hidden="true">{j.nome.trim().split(/\s+/).slice(0, 2).map((x) => x.charAt(0).toUpperCase()).join("")}</span>
              <strong>{j.nome}</strong>
            </button>
          ))}
          <button className="cartao ficha-token mestre" onClick={() => { setPedindoPin(true); setErro(""); }}>
            <span className="token" aria-hidden="true"><Icone nome="coroa" tamanho={28} /></span>
            <strong>Mestre</strong>
          </button>
        </div>

        <Modal
          aberto={pedindoPin}
          titulo="PIN do Mestre"
          aoFechar={() => setPedindoPin(false)}
          rodape={
            <>
              <button className="botao sec" onClick={() => setPedindoPin(false)}>Cancelar</button>
              <button className="botao" onClick={() => entrar("mestre", pin)}>Entrar</button>
            </>
          }
        >
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            aria-label="PIN do Mestre"
            className="campo input-pin"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && entrar("mestre", pin)}
            placeholder="••••"
          />
          {erro && <p className="erro">{erro}</p>}
        </Modal>
      </main>
    );
  }

  const ehMestre = sessao.mestre;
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
      {!ehMestre && <PainelMinhaMesa sessao={sessao} />}
      <HojeBarovia />
      <nav className="modulos" aria-label="Módulos">
        {MODULOS.filter((m) => m.quem === "todos" || (m.quem === "mestre" ? ehMestre : !ehMestre)).map((m) => (
          <Link key={m.nome} href={m.rota} className="cartao modulo">
            <span className="medalhao" aria-hidden="true"><Icone nome={m.icone} tamanho={26} /></span>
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
