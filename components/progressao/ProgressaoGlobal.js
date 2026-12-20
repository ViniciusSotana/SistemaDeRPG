"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, useEventos } from "../../lib/cliente";
import { useSessaoContext } from "../SessaoProvider";
import ModalEvolucaoJogador from "./ModalEvolucaoJogador";

export default function ProgressaoGlobal() {
  const { sessao, carregando } = useSessaoContext();
  const [processos, setProcessos] = useState([]);
  const [erro, setErro] = useState("");
  const ativo = !carregando && !!sessao && !sessao.mestre;

  const carregar = useCallback(async () => {
    if (!ativo) return;
    try {
      const dados = await api("/api/progressao");
      setProcessos(Array.isArray(dados) ? dados : []);
      setErro("");
    } catch (e) {
      setErro(e.message || "Não foi possível consultar a evolução.");
    }
  }, [ativo]);

  useEffect(() => {
    if (ativo) {
      setProcessos([]);
      carregar();
    } else setProcessos([]);
  }, [ativo, sessao?.quem, carregar]);

  useEventos((ev) => {
    if (ev.tipo === "progressao_mudou" || ev.tipo === "reconectado") carregar();
  }, ativo);

  useEffect(() => {
    if (!ativo) return;
    const intervalo = setInterval(carregar, 20000);
    return () => clearInterval(intervalo);
  }, [ativo, carregar]);

  const pendente = useMemo(() => {
    for (const processo of processos) {
      const participante = (processo.participantes || []).find((p) => p.status === "aguardando_jogador");
      if (participante) return { processo, participante };
    }
    return null;
  }, [processos]);
  const aguardandoMestre = useMemo(() => processos.some((p) => (p.participantes || []).some((x) => x.status === "aguardando_mestre")), [processos]);

  async function enviar(resposta) {
    if (!pendente) return;
    await api("/api/progressao", "PATCH", {
      ...resposta,
      acao: "responder",
      processoId: pendente.processo.id,
      fichaId: pendente.participante.fichaId,
    });
    await carregar();
  }

  if (!ativo) return null;
  return (
    <>
      <ModalEvolucaoJogador
        key={pendente ? `${pendente.processo.id}:${pendente.participante.fichaId}` : "sem-evolucao"}
        aberto={!!pendente}
        processo={pendente?.processo || null}
        participante={pendente?.participante || null}
        aoEnviar={enviar}
      />
      {!pendente && aguardandoMestre && (
        <div className="evolucao-global-pendente" role="status">
          <span aria-hidden="true">✦</span>
          Sua evolução foi enviada e está aguardando a aprovação do mestre.
        </div>
      )}
      {!pendente && erro && <span className="sr-only" role="status">{erro}</span>}
    </>
  );
}
