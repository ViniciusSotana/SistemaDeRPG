"use client";
// Faixa "Hoje em Baróvia" da página inicial: data, período e a lua do dia.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Lua from "./Lua";
import { api, useEventos } from "../lib/cliente";
import { PERIODOS, diasPorLua, faseDaLua, formatarData } from "../lib/calendario";

export default function HojeBarovia() {
  const [c, setC] = useState(null);
  const carregar = useCallback(() => api("/api/calendario").then(setC).catch(() => {}), []);
  useEffect(() => { carregar(); }, [carregar]);
  useEventos((ev) => { if (ev.colecao === "calendario" || ev.tipo === "reconectado") carregar(); });
  if (!c) return null;
  const fase = faseDaLua(c.dia, diasPorLua(c));
  const periodo = PERIODOS.find((x) => x.id === c.periodo) || PERIODOS[1];
  return (
    <Link href="/calendario" className="hoje-barovia">
      <Lua p={fase.p} tamanho={54} titulo={fase.nome} />
      <span>
        <small>{periodo.icone} {periodo.nome} · {fase.nome}</small>
        <strong>{formatarData(c)}</strong>
      </span>
    </Link>
  );
}
