"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Modal from "../Modal";
import { api, useEventos } from "../../lib/cliente";

const nomesStatus = { aguardando_jogador: "Aguardando jogador", aguardando_mestre: "Aguardando revisão", aprovada: "Aprovada", nivel_maximo: "Nível máximo" };

export default function PainelEvolucaoMestre({ aberto, aoFechar, combateAtivo = false }) {
  const [fichas, setFichas] = useState([]);
  const [selecionadas, setSelecionadas] = useState([]);
  const [processos, setProcessos] = useState([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [titulo, setTitulo] = useState("Evolução de nível");
  const carregar = useCallback(async () => {
    if (!aberto) return;
    setCarregando(true);
    try {
      const [fs, ps] = await Promise.all([api("/api/dados/fichas"), api("/api/progressao")]);
      setFichas(fs); setProcessos(ps); setErro("");
    } catch (e) { setErro(e.message); }
    finally { setCarregando(false); }
  }, [aberto]);
  useEffect(() => { carregar(); }, [carregar]);
  useEventos((ev) => { if (ev.tipo === "progressao_mudou" || ev.colecao === "fichas") carregar(); }, aberto);
  const ativas = useMemo(() => processos.filter((p) => p.status !== "concluido"), [processos]);
  function alternar(id) { setSelecionadas((xs) => xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]); }
  async function iniciar() {
    setErro("");
    try {
      await api("/api/progressao", "POST", { fichaIds: selecionadas, titulo });
      setSelecionadas([]); await carregar();
    } catch (e) { setErro(e.message); }
  }
  async function resolver(processoId, fichaId, acao) {
    setErro("");
    try { await api("/api/progressao", "PATCH", { processoId, fichaId, acao }); await carregar(); }
    catch (e) { setErro(e.message); }
  }
  return (
    <Modal aberto={aberto} titulo="Evolução dos personagens" aoFechar={aoFechar} grande>
      <div className="evolucao-mestre">
        <section className="evolucao-bloco">
          <div className="evolucao-secao-titulo"><div><h3>Iniciar uma nova evolução</h3><p className="suave-min">Selecione os personagens que avançaram de nível.</p></div><span className="evolucao-icone">✦</span></div>
          {combateAtivo && <p className="aviso">Encerre ou oculte o combate antes de iniciar a evolução.</p>}
          <label className="rotulo"><span>Nome do marco (opcional)</span><input className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={100} /></label>
          <div className="evolucao-lista-fichas">
            {fichas.map((f) => (
              <label key={f.id} className={`evolucao-ficha-check ${selecionadas.includes(f.id) ? "selecionada" : ""}`}>
                <input type="checkbox" checked={selecionadas.includes(f.id)} onChange={() => alternar(f.id)} disabled={Number(f.nivel) >= 20 || !f.dono} />
                <span><strong>{f.nome}</strong><small>{f.classe} · Nv. {f.nivel} · {f.dono || "Sem jogador vinculado"}</small></span>
                {Number(f.nivel) >= 20 && <small>Nível 20</small>}
              </label>
            ))}
          </div>
          <button type="button" className="botao destaque" disabled={combateAtivo || !selecionadas.length} onClick={iniciar}>Iniciar evolução para {selecionadas.length || "…"} personagem(ns)</button>
        </section>
        <section className="evolucao-bloco">
          <h3>Processos em andamento</h3>
          {carregando ? <p className="suave">Atualizando…</p> : !ativas.length ? <p className="suave">Nenhuma evolução pendente.</p> : ativas.map((p) => (
            <article className="evolucao-processo" key={p.id}>
              <div className="evolucao-secao-titulo"><div><strong>{p.titulo}</strong><small>{new Date(p.criadoEm).toLocaleString("pt-BR")}</small></div><span className="evolucao-status">Em andamento</span></div>
              {(p.participantes || []).map((x) => (
                <div className="evolucao-resposta" key={x.fichaId}>
                  <div className="evolucao-secao-titulo"><div><strong>{x.fichaNome}</strong><small>{x.classe} · {x.nivelAtual} → {x.nivelDestino}</small></div><span className={`evolucao-status ${x.status}`}>{nomesStatus[x.status] || x.status}</span></div>
                  {x.resposta && <div className="evolucao-detalhes">
                    <p><strong>Vida:</strong> máximo entre 1 e ({x.resposta.resultadoDado} {x.resposta.modificadorCon >= 0 ? "+" : "−"} {Math.abs(x.resposta.modificadorCon)}) = <b>+{Math.max(1, x.resposta.resultadoDado + x.resposta.modificadorCon)} PV</b> no novo nível{x.resposta.ajusteRetroativoCon > 0 ? <>; Constituição acrescenta mais <b>+{x.resposta.ajusteRetroativoCon} PV</b> nos níveis anteriores</> : null}. Total aplicado: <b>+{x.resposta.ganhoPv} PV</b>.</p>
                    {x.resposta.aumentoAtributos && <p><strong>Aumento escolhido:</strong> {x.resposta.aumentoAtributos.tipo === "mais2" ? `+2 ${x.resposta.aumentoAtributos.atributo.toUpperCase()}` : x.resposta.aumentoAtributos.tipo === "doisMais1" ? `+1 ${x.resposta.aumentoAtributos.atributo1.toUpperCase()} e +1 ${x.resposta.aumentoAtributos.atributo2.toUpperCase()}` : `Talento: ${x.resposta.aumentoAtributos.nome}`}</p>}
                    {x.resposta.escolhas && <p><strong>Habilidades / outras escolhas:</strong> {x.resposta.escolhas}</p>}
                    {x.resposta.magias && <p><strong>Magias informadas:</strong> {x.resposta.magias}</p>}
                    {x.resposta.magiasEncontradas?.length > 0 && <p><strong>Reconhecidas no grimório:</strong> {x.resposta.magiasEncontradas.length}</p>}
                    {x.resposta.magiasNaoLocalizadas?.length > 0 && <p className="aviso"><strong>Conferir nomes não localizados:</strong> {x.resposta.magiasNaoLocalizadas.join(", ")}</p>}
                    {x.resposta.magiasIncompativeis?.length > 0 && <p className="aviso"><strong>Não adicionadas (não constam na lista da classe):</strong> {x.resposta.magiasIncompativeis.join(", ")}</p>}
                    {x.resposta.observacoes && <p><strong>Observações:</strong> {x.resposta.observacoes}</p>}
                    <div className="linha esquerda"><button className="botao sec mini" onClick={() => resolver(p.id, x.fichaId, "devolver")}>Pedir revisão</button><button className="botao mini" onClick={() => resolver(p.id, x.fichaId, "aprovar")}>Aprovar e aplicar</button></div>
                  </div>}
                </div>
              ))}
            </article>
          ))}
        </section>
        <section className="evolucao-bloco">
          <h3>Histórico recente</h3>
          {processos.filter((p) => p.status === "concluido").slice(0, 3).map((p) => <p className="suave-min" key={p.id}>{p.titulo} · {p.participantes.filter((x) => x.status === "aprovada").map((x) => x.fichaNome).join(", ")}</p>)}
        </section>
        {erro && <p className="erro">{erro}</p>}
        {erro === "" && null}
      </div>
    </Modal>
  );
}
