"use client";
import { useEffect, useMemo } from "react";
import { useColecao } from "../../lib/cliente";
import { useSessaoContext } from "../SessaoProvider";
import OverlayStatus from "./OverlayStatus";

// Mantém o estado crítico do personagem visível mesmo quando o jogador muda
// de módulo. O mestre continua usando a versão administrativa na ficha.
export default function OverlayStatusGlobal() {
  const { sessao, carregando } = useSessaoContext();
  const ativo = !carregando && !!sessao && !sessao.mestre;
  const { itens, recarregar } = useColecao("fichas", { ativo, intervalo: 12000 });
  useEffect(() => {
    if (ativo) recarregar();
  }, [ativo, sessao?.quem, recarregar]);
  const critica = useMemo(() => {
    if (!Array.isArray(itens)) return null;
    return itens.find((f) => Number(f.pvAtual) <= 0) || null;
  }, [itens]);

  if (!ativo || !critica) return null;
  return <OverlayStatus f={critica} podeEditar={false} ehMestre={false} />;
}
