"use client";
// Combate na visão dos jogadores: ordem de iniciativa, de quem é a vez e como cada um está.
// Inimigos aparecem só como "Ileso / Ferido / Muito ferido / Caído" — sem números.
import { useCallback, useEffect, useState } from "react";
import Topo from "../../components/Topo";
import { api, useEventos, useSessao } from "../../lib/cliente";
import { CONDICOES } from "../../lib/dnd";

const CORES = { Ileso: "ileso", Ferido: "ferido", "Muito ferido": "muito-ferido", "Caído": "caido" };

export default function Combate() {
  const sessao = useSessao();
  const [estado, setEstado] = useState(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    api("/api/iniciativa?visao=jogador").then(setEstado).catch((e) => setErro(e.message));
  }, []);
  useEffect(() => { if (sessao) carregar(); }, [sessao, carregar]);
  useEventos((ev) => { if (ev.colecao === "iniciativa" || ev.tipo === "reconectado") carregar(); }, !!sessao);

  if (!sessao || !estado) return <main className="centro"><p className="suave">{erro || "Carregando…"}</p></main>;

  if (!estado.ativo) {
    return (
      <main className="painel">
        <Topo icone="⚔️" titulo="Combate" sessao={sessao} />
        <p className="vazio">Nenhum combate em andamento… por enquanto.</p>
      </main>
    );
  }

  const naVez = estado.combatentes.find((c) => c.id === estado.vezId);
  return (
    <main className="painel">
      <Topo icone="⚔️" titulo="Combate" sessao={sessao} />
      {sessao.mestre && <p className="suave-min">Você está vendo o que os jogadores veem.</p>}

      <section className="secao turnos">
        <div><span className="suave">Rodada</span><b className="rodada-num">{estado.rodada}</b></div>
        <p className="vez">{naVez ? <>Vez de <b>{naVez.nome}</b></> : <i>Algo se move nas sombras…</i>}</p>
      </section>

      <ol className="combate visao-jogador">
        {estado.combatentes.map((c) => {
          const pct = c.tipo === "pj" && c.pvMax ? Math.max(0, Math.min(100, (Number(c.pv) / Number(c.pvMax)) * 100)) : null;
          return (
            <li key={c.id} className={`combatente ${c.id === estado.vezId ? "vez-atual" : ""} ${c.estado === "Caído" ? "caido" : ""} ${c.tipo}`}>
              <span className="marcador">{c.id === estado.vezId ? "▶" : ""}</span>
              <div className="info">
                <strong>{c.nome}</strong>
                {pct !== null && <div className="barra"><span style={{ width: `${pct}%` }} /></div>}
                {c.estados?.length > 0 && (
                  <div className="chips pequenos">
                    {CONDICOES.filter((x) => c.estados.includes(x.id)).map((x) => (
                      <span key={x.id} className="chip ativo" title={x.efeitos.join(" ")}>{x.icone} {x.nome}</span>
                    ))}
                  </div>
                )}
                {c.condicoes && <small className="suave-min">{c.condicoes}</small>}
              </div>
              <div className="vida">
                {c.tipo === "pj" ? <b>{c.pv}/{c.pvMax}</b> : c.estado && <span className={`estado ${CORES[c.estado] || ""}`}>{c.estado}</span>}
              </div>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
