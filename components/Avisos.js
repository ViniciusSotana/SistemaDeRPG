"use client";
// Avisos em tempo real (revelações, passagem de tempo, turno e concentração).
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useEventos } from "../lib/cliente";
import { useSessaoContext } from "./SessaoProvider";
import Lua from "./Lua";
import Icone from "./Icone";

const ROTAS = { npcs: "/npcs", locais: "/locais", itens: "/itens" };
const ROTULOS = { npcs: "Novo personagem", locais: "Novo local", itens: "Novo item" };
const ICONES = { npcs: "npc", locais: "local", itens: "mochila" };

export default function Avisos() {
  const { sessao } = useSessaoContext();
  const [avisos, setAvisos] = useState([]);
  const timers = useRef(new Map());

  useEffect(() => () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current.clear();
  }, []);

  const agendarRemocao = (chave, ms = 8000) => {
    const t = setTimeout(() => {
      timers.current.delete(chave);
      setAvisos((a) => a.filter((x) => x.chave !== chave));
    }, ms);
    timers.current.set(chave, t);
  };

  const dispensar = (chave) => {
    const t = timers.current.get(chave);
    if (t) { clearTimeout(t); timers.current.delete(chave); }
    setAvisos((a) => a.filter((x) => x.chave !== chave));
  };

  useEventos((ev) => {
    if (ev.tipo === "ocultado") {
      setAvisos((a) => a.filter((x) => !(x.tipo === "revelado" && x.colecao === ev.colecao && x.id === ev.id)));
      return;
    }
    if (ev.tipo === "tempo") {
      const chave = `tempo-${Date.now()}`;
      setAvisos((a) => [...a.filter((x) => x.tipo !== "tempo").slice(-3), { ...ev, chave }]);
      agendarRemocao(chave, 8000);
      return;
    }
    if (ev.tipo === "turno" && sessao && !sessao.mestre && ev.dono === sessao.quem) {
      const chave = `turno-${Date.now()}`;
      setAvisos((a) => [...a.filter((x) => x.tipo !== "turno").slice(-2), { ...ev, chave }]);
      agendarRemocao(chave, 7000);
      try { navigator.vibrate?.([80, 40, 80]); } catch {}
      return;
    }
    if (ev.tipo === "concentracao" && sessao && (sessao.mestre || ev.dono === sessao.quem)) {
      const chave = `conc-${ev.combatenteId}-${Date.now()}`;
      setAvisos((a) => [...a.slice(-3), { ...ev, chave }]);
      agendarRemocao(chave, 10000);
      return;
    }
    if (ev.tipo === "rolagem_oculta" && sessao && !sessao.mestre) {
      const chave = `ro-${Date.now()}`;
      setAvisos((a) => [...a.filter((x) => x.tipo !== "rolagem_oculta").slice(-2), { ...ev, chave }]);
      agendarRemocao(chave, 4500);
      return;
    }
    if (ev.tipo === "anuncio") {
      const chave = `anuncio-${Date.now()}`;
      setAvisos((a) => [...a.slice(-2), { ...ev, chave }]);
      agendarRemocao(chave, 9000);
      try { navigator.vibrate?.([120, 60, 120]); } catch {}
      return;
    }
    if (ev.tipo !== "revelado" || !ROTAS[ev.colecao]) return;
    const chave = `${ev.id}-${Date.now()}`;
    setAvisos((a) => [...a.slice(-3), { ...ev, chave }]);
    agendarRemocao(chave, 8000);
  }, !!sessao);

  if (!sessao || avisos.length === 0) return null;
  const mestre = sessao.mestre;
  return (
    <div className="avisos" aria-live="polite">
      {avisos.map((a) => {
        if (a.tipo === "tempo") {
          return (
            <div key={a.chave} className="aviso">
              <Link href="/calendario" className="aviso-link" onClick={() => dispensar(a.chave)}>
                <Lua p={a.p} tamanho={48} titulo={a.fase} />
                <span>
                  <small>{a.mudouDia ? "Um novo dia em Baróvia" : "O tempo passa em Baróvia"}</small>
                  <strong>{a.periodo}</strong>
                  <small>{a.data} · {a.fase}</small>
                </span>
              </Link>
              <button className="aviso-fechar" aria-label="Fechar aviso" onClick={() => dispensar(a.chave)}>×</button>
            </div>
          );
        }
        if (a.tipo === "turno") {
          return (
            <div key={a.chave} className="aviso aviso-turno">
              <Link href="/combate" className="aviso-link" onClick={() => dispensar(a.chave)}>
                <span className="aviso-icone"><Icone nome="combate" tamanho={26} /></span>
                <span>
                  <small>Rodada {a.rodada}</small>
                  <strong>É a sua vez!</strong>
                  <small>{a.nome}</small>
                </span>
              </Link>
              <button className="aviso-fechar" aria-label="Fechar aviso" onClick={() => dispensar(a.chave)}>×</button>
            </div>
          );
        }
        if (a.tipo === "concentracao") {
          return (
            <div key={a.chave} className="aviso aviso-alerta">
              <Link href={mestre ? "/iniciativa" : "/combate"} className="aviso-link" onClick={() => dispensar(a.chave)}>
                <span className="aviso-icone"><Icone nome="concentracao" tamanho={26} /></span>
                <span>
                  <small>Teste de Concentração</small>
                  <strong>{a.nome} — CON CD {a.cd}</strong>
                </span>
              </Link>
              <button className="aviso-fechar" aria-label="Fechar aviso" onClick={() => dispensar(a.chave)}>×</button>
            </div>
          );
        }
        if (a.tipo === "rolagem_oculta") {
          return (
            <div key={a.chave} className="aviso aviso-mestre">
              <div className="aviso-link">
                <span className="aviso-icone"><Icone nome="dado" tamanho={24} /></span>
                <span>
                  <small>Atrás do escudo</small>
                  <strong>O mestre rolou um dado…</strong>
                </span>
              </div>
              <button className="aviso-fechar" aria-label="Fechar aviso" onClick={() => dispensar(a.chave)}>×</button>
            </div>
          );
        }
        if (a.tipo === "anuncio") {
          return (
            <div key={a.chave} className={`aviso ${a.categoria === "queda" ? "aviso-queda" : "aviso-turno"}`}>
              <div className="aviso-link">
                <span className="aviso-icone"><Icone nome={a.categoria === "queda" ? "morte" : "inspiracao"} tamanho={26} /></span>
                <span>
                  <small>{a.categoria === "queda" ? "Alerta crítico" : "Anúncio da mesa"}</small>
                  <strong>{a.titulo}</strong>
                  {a.mensagem && <small>{a.mensagem}</small>}
                </span>
              </div>
              <button className="aviso-fechar" aria-label="Fechar aviso" onClick={() => dispensar(a.chave)}>×</button>
            </div>
          );
        }
        return (
          <div key={a.chave} className="aviso">
            <Link href={ROTAS[a.colecao]} className="aviso-link" onClick={() => dispensar(a.chave)}>
              {a.imagem ? <img src={a.imagem} alt={a.nome || ""} /> : <span className="aviso-icone"><Icone nome={ICONES[a.colecao]} tamanho={26} /></span>}
              <span>
                <small>{mestre ? "Revelado aos jogadores" : `${ROTULOS[a.colecao]} descoberto!`}</small>
                <strong>{a.nome}</strong>
                {a.secao && <small>{a.secao}</small>}
              </span>
            </Link>
            <button className="aviso-fechar" aria-label="Fechar aviso" onClick={() => dispensar(a.chave)}>×</button>
          </div>
        );
      })}
    </div>
  );
}
