"use client";
// Widget compacto de Relógios de Tensão / Tocha / Ritual (estilo Blades in the Dark).
// - Jogadores veem apenas relógios marcados como visíveis pelo Mestre.
// - Mestre clica no relógio para avançar (+1), alterna visibilidade, apaga ou cria novos.
import { useCallback, useEffect, useState } from "react";
import { api, useEventos } from "../lib/cliente";
import Icone from "./Icone";
import Modal from "./Modal";

const CORES = ["#d8ab54", "#b83b43", "#6fa8dc", "#7bb661", "#9b6fd8"];

function DiscoRelogio({ segmentos, preenchidos, cor, tamanho = 44 }) {
  const r = tamanho / 2 - 3;
  const cx = tamanho / 2;
  const cy = tamanho / 2;
  const fatias = [];

  for (let i = 0; i < segmentos; i++) {
    const a1 = (i / segmentos) * Math.PI * 2 - Math.PI / 2;
    const a2 = ((i + 1) / segmentos) * Math.PI * 2 - Math.PI / 2;
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2);
    const y2 = cy + r * Math.sin(a2);
    const largeArc = a2 - a1 > Math.PI ? 1 : 0;
    const d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
    fatias.push(
      <path
        key={i}
        d={d}
        fill={i < preenchidos ? cor : "rgba(255,255,255,0.06)"}
        stroke="rgba(11,8,14,0.9)"
        strokeWidth="2"
      />
    );
  }

  return (
    <svg width={tamanho} height={tamanho} viewBox={`0 0 ${tamanho} ${tamanho}`} className="relogio-svg" aria-hidden="true">
      {fatias}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={preenchidos >= segmentos ? cor : "rgba(255,255,255,0.28)"} strokeWidth="1.5" />
    </svg>
  );
}

export default function RelogiosWidget({ ehMestre = false }) {
  const [relogios, setRelogios] = useState([]);
  const [modalNovo, setModalNovo] = useState(false);
  const [novo, setNovo] = useState({ nome: "", segmentos: 6, cor: CORES[0], visivel: true });
  const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    api("/api/relogios").then((d) => setRelogios(d?.relogios || [])).catch(() => {});
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  useEventos((ev) => {
    if (ev.tipo === "relogios_mudou" || ev.tipo === "reconectado") carregar();
  }, true);

  async function salvar(lista) {
    setErro("");
    setRelogios(lista);
    try {
      const d = await api("/api/relogios", "PUT", { relogios: lista });
      setRelogios(d.relogios || []);
    } catch (e) {
      setErro(e.message);
      carregar();
    }
  }

  function ajustar(id, delta) {
    if (!ehMestre) return;
    const next = relogios.map((r) => {
      if (r.id !== id) return r;
      return { ...r, preenchidos: Math.max(0, Math.min(r.segmentos, (r.preenchidos || 0) + delta)) };
    });
    salvar(next);
  }

  function alternarVisivel(id) {
    salvar(relogios.map((r) => (r.id === id ? { ...r, visivel: !r.visivel } : r)));
  }

  function remover(id) {
    salvar(relogios.filter((r) => r.id !== id));
  }

  function criar() {
    if (!novo.nome.trim()) return;
    const item = {
      id: Math.random().toString(36).slice(2, 9),
      nome: novo.nome.trim(),
      segmentos: Number(novo.segmentos) || 6,
      preenchidos: 0,
      cor: novo.cor,
      visivel: !!novo.visivel,
    };
    salvar([...relogios, item]);
    setNovo({ nome: "", segmentos: 6, cor: CORES[0], visivel: true });
    setModalNovo(false);
  }

  if (!ehMestre && relogios.length === 0) return null;

  return (
    <div className="relogios-barra">
      <div className="relogios-lista">
        {relogios.map((r) => (
          <div key={r.id} className={`relogio-card ${r.preenchidos >= r.segmentos ? "is-cheio" : ""} ${!r.visivel ? "is-oculto" : ""}`}>
            <button
              type="button"
              className="relogio-btn"
              onClick={() => ajustar(r.id, 1)}
              title={ehMestre ? "Clique para avançar +1" : r.nome}
              disabled={!ehMestre}
            >
              <DiscoRelogio segmentos={r.segmentos} preenchidos={r.preenchidos} cor={r.cor} />
            </button>
            <div className="relogio-info">
              <strong>{r.nome}</strong>
              <small>{r.preenchidos}/{r.segmentos}{!r.visivel ? " · oculto" : ""}</small>
              {ehMestre && (
                <div className="relogio-acoes">
                  <button type="button" onClick={() => ajustar(r.id, -1)} aria-label="Voltar">−</button>
                  <button type="button" onClick={() => ajustar(r.id, 1)} aria-label="Avançar">+</button>
                  <button type="button" onClick={() => alternarVisivel(r.id)} title={r.visivel ? "Ocultar" : "Mostrar"}>
                    <Icone nome={r.visivel ? "olho" : "olhoOff"} tamanho={12} />
                  </button>
                  <button type="button" onClick={() => remover(r.id)} title="Apagar">
                    <Icone nome="apagar" tamanho={12} />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {ehMestre && (
          <button type="button" className="botao sec mini" onClick={() => setModalNovo(true)}>
            + Relógio
          </button>
        )}
      </div>
      {erro && <small className="erro">{erro}</small>}

      <Modal
        aberto={modalNovo}
        titulo="Novo Relógio de Tensão"
        aoFechar={() => setModalNovo(false)}
        rodape={
          <>
            <button type="button" className="botao sec" onClick={() => setModalNovo(false)}>Cancelar</button>
            <button type="button" className="botao" onClick={criar}>Criar</button>
          </>
        }
      >
        <div className="formulario">
          <label className="rotulo largo">
            <span>Nome (ex.: Tocha, Patrulha, Ritual)</span>
            <input className="campo" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} placeholder="Tocha restante" />
          </label>
          <label className="rotulo">
            <span>Segmentos</span>
            <select className="campo" value={novo.segmentos} onChange={(e) => setNovo({ ...novo, segmentos: Number(e.target.value) })}>
              <option value={4}>4</option>
              <option value={6}>6</option>
              <option value={8}>8</option>
              <option value={12}>12</option>
            </select>
          </label>
          <label className="rotulo">
            <span>Cor</span>
            <div className="linha esquerda" style={{ gap: ".35rem", marginTop: ".2rem" }}>
              {CORES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNovo({ ...novo, cor: c })}
                  style={{ width: 26, height: 26, borderRadius: "50%", background: c, border: novo.cor === c ? "2px solid #fff" : "1px solid transparent", cursor: "pointer" }}
                  aria-label={`Cor ${c}`}
                />
              ))}
            </div>
          </label>
          <label className="linha esquerda" style={{ marginTop: ".4rem" }}>
            <input type="checkbox" checked={novo.visivel} onChange={(e) => setNovo({ ...novo, visivel: e.target.checked })} />
            <span>Visível para os jogadores</span>
          </label>
        </div>
      </Modal>
    </div>
  );
}
