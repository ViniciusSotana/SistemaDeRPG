"use client";
// Log de rolagens compartilhado da mesa + rolador rápido (d4..d100, vantagem/desvantagem, rolagem secreta).
// Fora da ficha (/fichas/[id]): aparece como pílula recolhível acima da NavInferior.
// Dentro da ficha: abre somente quando o usuário toca no micro-botão do HUD (via evento "abrir-log-rolagens").
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { api, useEventos } from "../lib/cliente";
import { useSessaoContext } from "./SessaoProvider";
import Modal from "./Modal";
import Icone from "./Icone";

const DADOS_RAPIDOS = [4, 6, 8, 10, 12, 20, 100];

export function abrirLogRolagens() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("abrir-log-rolagens"));
}

export default function LogRolagens() {
  const { sessao } = useSessaoContext();
  const caminho = usePathname() || "/";
  const dentroDaFicha = /^\/fichas\/[^/]+/.test(caminho);

  const [aberto, setAberto] = useState(false);
  const [lista, setLista] = useState([]);
  const [qtd, setQtd] = useState(1);
  const [mod, setMod] = useState(0);
  const [modo, setModo] = useState("normal");
  const [rotulo, setRotulo] = useState("");
  const [secreta, setSecreta] = useState(false);
  const [anunciar, setAnunciar] = useState(true);
  const [rolando, setRolando] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    if (!sessao) return;
    api("/api/rolagens").then((d) => { if (Array.isArray(d)) setLista(d); }).catch(() => {});
  }, [sessao]);

  useEffect(() => { carregar(); }, [carregar]);

  useEffect(() => {
    const abrir = () => setAberto(true);
    window.addEventListener("abrir-log-rolagens", abrir);
    return () => window.removeEventListener("abrir-log-rolagens", abrir);
  }, []);

  useEventos((ev) => {
    if (ev.tipo === "rolagem" && ev.rolagem) {
      setLista((l) => [ev.rolagem, ...l.filter((x) => x.id !== ev.rolagem.id)].slice(0, 100));
    } else if (ev.tipo === "rolagem_limpar") {
      setLista([]);
    } else if (ev.tipo === "reconectado") {
      carregar();
    }
  }, !!sessao);

  if (!sessao) return null;

  const ultima = lista[0] || null;

  async function rolar(lados) {
    setErro(""); setRolando(true);
    const m = Number(mod) || 0;
    const expressao = `${Math.max(1, Math.min(20, Number(qtd) || 1))}d${lados}${m > 0 ? `+${m}` : m < 0 ? m : ""}`;
    try {
      await api("/api/rolagens", "POST", {
        expressao,
        modo: lados === 20 ? modo : "normal",
        rotulo: rotulo.trim() || `d${lados}`,
        secreta: sessao.mestre && secreta,
        anunciarOculta: sessao.mestre && secreta && anunciar,
      });
    } catch (e) { setErro(e.message); }
    finally { setRolando(false); }
  }

  async function limpar() {
    try { await api("/api/rolagens", "DELETE"); } catch (e) { setErro(e.message); }
  }

  return (
    <>
      <Modal aberto={aberto} titulo="Rolagens da Mesa" aoFechar={() => setAberto(false)} grande>
        <div className="rolador-box">
          <div className="rolador-dados">
            {DADOS_RAPIDOS.map((d) => (
              <button key={d} type="button" className="botao-dado" disabled={rolando} onClick={() => rolar(d)}>
                d{d}
              </button>
            ))}
          </div>
          <div className="rolador-opcoes">
            <label className="rotulo">
              <span>Qtd</span>
              <input className="campo" type="number" min="1" max="20" value={qtd} onChange={(e) => setQtd(e.target.value)} />
            </label>
            <label className="rotulo">
              <span>Mod.</span>
              <input className="campo" type="number" min="-50" max="50" value={mod} onChange={(e) => setMod(e.target.value)} />
            </label>
            <label className="rotulo rolador-rotulo">
              <span>Rótulo</span>
              <input className="campo" placeholder="Ex.: Percepção, Dano…" value={rotulo} onChange={(e) => setRotulo(e.target.value)} />
            </label>
          </div>
          <div className="chips" role="group" aria-label="Modo do d20">
            {[["normal", "Normal"], ["vantagem", "▲ Vantagem"], ["desvantagem", "▼ Desvantagem"]].map(([k, n]) => (
              <button key={k} type="button" className={`chip ${modo === k ? "ativo" : ""}`} onClick={() => setModo(k)}>{n}</button>
            ))}
          </div>
          {sessao.mestre && (
            <div className="rolador-mestre">
              <label className="marcar">
                <input type="checkbox" checked={secreta} onChange={(e) => setSecreta(e.target.checked)} />
                Atrás do Escudo (secreta)
              </label>
              {secreta && (
                <label className="marcar">
                  <input type="checkbox" checked={anunciar} onChange={(e) => setAnunciar(e.target.checked)} />
                  Avisar &quot;O mestre rolou…&quot;
                </label>
              )}
            </div>
          )}
          {erro && <p className="erro">{erro}</p>}
        </div>

        <div className="log-cab">
          <h3>Histórico ({lista.length})</h3>
          {sessao.mestre && lista.length > 0 && (
            <button type="button" className="botao sec mini" onClick={limpar}>Limpar</button>
          )}
        </div>

        {lista.length === 0 ? (
          <p className="vazio">Nenhuma rolagem ainda nesta sessão.</p>
        ) : (
          <ul className="log-lista">
            {lista.map((r) => (
              <li key={r.id} className={`log-item ${r.critico ? "is-critico" : ""} ${r.desastre ? "is-falha" : ""} ${r.secreta ? "is-secreta" : ""}`}>
                <div className="log-item-info">
                  <strong>
                    {r.autorNome}
                    {r.secreta && <span className="etiqueta">secreta</span>}
                  </strong>
                  <small>
                    {r.rotulo || r.expressao}
                    {r.modo === "vantagem" && " · Vantagem"}
                    {r.modo === "desvantagem" && " · Desvantagem"}
                    {r.modo === "critico" && " · Crítico!"}
                  </small>
                  <span className="log-detalhe">{r.expressao} → {r.detalhe}</span>
                </div>
                <div className="log-total">{r.total}</div>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
}
