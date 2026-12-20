"use client";
import { useCallback, useEffect, useState } from "react";
import Icone from "./Icone";
import { api, useEventos } from "../lib/cliente";

const ROTULOS = {
  pvAtual: "PV atuais",
  pvTemp: "PV temporários",
  pvMax: "PV máximos",
  mortes: "Salvaguardas contra a morte",
  condicoes: "Condições",
  exaustao: "Exaustão",
  mortes: "Salvaguardas contra a morte",
  concentracao: "Concentração",
  dvAtuais: "Dados de vida disponíveis",
  curaMaosGastos: "Pontos de Cura pelas Mãos gastos",
};

function descrever(valor) {
  if (Array.isArray(valor)) return valor.length ? valor.join(", ") : "Nenhuma";
  if (valor && typeof valor === "object") return `${valor.sucessos || 0} sucessos / ${valor.falhas || 0} falhas`;
  return valor === "" ? "Nenhuma" : String(valor);
}

export default function SolicitacoesMestre() {
  const [itens, setItens] = useState([]);
  const [ocupado, setOcupado] = useState("");
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try { setItens(await api("/api/solicitacoes")); setErro(""); }
    catch (e) { setErro(e.message); }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);
  useEventos((ev) => {
    if (ev.tipo === "solicitacao_jogador" || ev.tipo === "solicitacao_resolvida" || ev.tipo === "reconectado") carregar();
  }, true);

  async function resolver(item, acao) {
    setOcupado(item.id);
    try {
      await api("/api/solicitacoes", "PATCH", { id: item.id, acao });
      await carregar();
    } catch (e) { setErro(e.message); }
    finally { setOcupado(""); }
  }

  const pendentes = itens.filter((x) => x.status === "pendente");
  if (!pendentes.length && !erro) return null;

  return (
    <section className="secao solicitacoes-mestre">
      <div className="secao-cab">
        <h2><Icone nome="alerta" tamanho={19}/> Pedidos dos jogadores</h2>
        <span className="solicitacoes-contador">{pendentes.length} pendente{pendentes.length === 1 ? "" : "s"}</span>
      </div>
      <p className="suave-min">Alterações de PV e estados feitas durante o combate aguardam sua confirmação.</p>
      {erro && <p className="erro">{erro}</p>}
      {pendentes.map((item) => (
        <article className="solicitacao-card" key={item.id}>
          <div className="solicitacao-cab">
            <div><strong>{item.fichaNome}</strong><small>{item.autorNome} · {new Date(item.criadoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</small></div>
            <span className="solicitacao-status">Aguardando</span>
          </div>
          <div className="solicitacao-mudancas">
            {Object.entries(item.alteracoes || {}).map(([campo, valor]) => (
              <div key={campo}><span>{ROTULOS[campo] || campo}</span><b>{descrever(item.estadoAnterior?.[campo])} <i>→</i> {descrever(valor)}</b></div>
            ))}
          </div>
          <div className="solicitacao-acoes">
            <button type="button" className="botao sec" disabled={ocupado === item.id} onClick={() => resolver(item, "recusar")}>Recusar</button>
            <button type="button" className="botao" disabled={ocupado === item.id} onClick={() => resolver(item, "aprovar")}><Icone nome="check" tamanho={15}/> Aprovar e aplicar</button>
          </div>
        </article>
      ))}
    </section>
  );
}
