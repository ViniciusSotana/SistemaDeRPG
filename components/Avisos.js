"use client";
// Avisos que aparecem no canto da tela em tempo real.
// Quando o mestre revela algo, os jogadores veem "Vocês descobriram: …" na hora.
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, useEventos } from "../lib/cliente";
import Lua from "./Lua";

const ROTAS = { npcs: "/npcs", locais: "/locais", itens: "/itens" };
const ROTULOS = { npcs: "Novo personagem", locais: "Novo local", itens: "Novo item" };
const ICONES = { npcs: "🧛", locais: "🏰", itens: "🎒" };

export default function Avisos() {
  const [sessao, setSessao] = useState(null);
  const [avisos, setAvisos] = useState([]);

  // Só começa a ouvir depois que a pessoa escolheu quem é.
  useEffect(() => {
    const verificar = () => api("/api/sessao").then((s) => setSessao(s.quem ? s : null)).catch(() => {});
    verificar();
    const t = setInterval(verificar, 15000);
    return () => clearInterval(t);
  }, []);

  useEventos((ev) => {
    if (ev.tipo === "tempo") {
      // O mestre avançou o tempo: mostra o novo dia/período e a lua.
      const id = `tempo-${Date.now()}`;
      setAvisos((a) => [...a.filter((x) => x.tipo !== "tempo").slice(-3), { ...ev, chave: id }]);
      setTimeout(() => setAvisos((a) => a.filter((x) => x.chave !== id)), 8000);
      return;
    }
    if (ev.tipo !== "revelado" || !ROTAS[ev.colecao]) return;
    const id = `${ev.id}-${Date.now()}`;
    setAvisos((a) => [...a.slice(-3), { ...ev, chave: id }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.chave !== id)), 8000);
  }, !!sessao);

  if (!sessao || avisos.length === 0) return null;
  const mestre = sessao.quem === "mestre";
  return (
    <div className="avisos" aria-live="polite">
      {avisos.map((a) => a.tipo === "tempo" ? (
        <Link key={a.chave} href="/calendario" className="aviso" onClick={() => setAvisos((x) => x.filter((y) => y.chave !== a.chave))}>
          <Lua p={a.p} tamanho={52} titulo={a.fase} />
          <span>
            <small>{a.mudouDia ? "Um novo dia em Baróvia" : "O tempo passa em Baróvia"}</small>
            <strong>{a.periodo}</strong>
            <small>{a.data} · {a.fase}</small>
          </span>
        </Link>
      ) : (
        <Link key={a.chave} href={ROTAS[a.colecao]} className="aviso" onClick={() => setAvisos((x) => x.filter((y) => y.chave !== a.chave))}>
          {a.imagem ? <img src={a.imagem} alt="" /> : <span className="aviso-icone">{ICONES[a.colecao]}</span>}
          <span>
            <small>{mestre ? "Revelado aos jogadores" : `${ROTULOS[a.colecao]} descoberto!`}</small>
            <strong>{a.nome}</strong>
            {a.secao && <small>{a.secao}</small>}
          </span>
        </Link>
      ))}
    </div>
  );
}
