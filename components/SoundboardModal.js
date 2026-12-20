"use client";
// Modal Global de Som para o Mestre:
// - modo "completo" (Alt+S ou abrirSoundboard()): Cenas + Soundboard com ■ para pausar no cantinho.
// - modo "combate" (abrirMusicaCombate()): favoritos de efeitos + música, sem telas de edição.
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/cliente";
import { desbloquearMotor } from "../lib/motor-audio";
import { useSessaoContext } from "./SessaoProvider";
import Modal from "./Modal";
import Icone from "./Icone";

const CATS = [
  ["tudo", "Tudo"],
  ["vozes", "Gritos & Vozes"],
  ["combate", "Combate"],
  ["magia", "Magia"],
  ["horror", "Horror & Criaturas"],
  ["foley", "Passos & Portas"],
  ["clima", "Sinos & Clima"],
];

export function abrirSoundboard() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("abrir-soundboard-mestre", { detail: { modo: "completo" } }));
  }
}

export function abrirMusicaCombate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("abrir-soundboard-mestre", { detail: { modo: "combate" } }));
  }
}

export default function SoundboardModal() {
  const { sessao } = useSessaoContext();
  const [aberto, setAberto] = useState(false);
  const [modo, setModo] = useState("completo");
  const [estado, setEstado] = useState(null);
  const [cat, setCat] = useState("tudo");
  const [oneshotsAtivos, setOneshotsAtivos] = useState([]);
  const [volMaster, setVolMaster] = useState(1.8);

  useEffect(() => {
    const onVol = (e) => {
      if (e.detail?.volume !== undefined) setVolMaster(e.detail.volume);
    };
    const onShots = (e) => {
      if (Array.isArray(e.detail?.ativos)) setOneshotsAtivos(e.detail.ativos);
    };
    window.addEventListener("mesa-som-volume-atual", onVol);
    window.addEventListener("mesa-som-oneshot-estado", onShots);
    return () => {
      window.removeEventListener("mesa-som-volume-atual", onVol);
      window.removeEventListener("mesa-som-oneshot-estado", onShots);
    };
  }, []);

  const carregar = useCallback(() => {
    if (!sessao?.mestre) return;
    api("/api/som").then(setEstado).catch(() => {});
    window.dispatchEvent(new CustomEvent("mesa-som-pedir-volume"));
    window.dispatchEvent(new CustomEvent("mesa-som-pedir-oneshots"));
  }, [sessao?.mestre]);

  useEffect(() => {
    if (!sessao?.mestre) return;
    const onOpen = (e) => {
      desbloquearMotor();
      window.dispatchEvent(new CustomEvent("mesa-som-desbloquear"));
      setModo(["musica", "combate"].includes(e?.detail?.modo) ? e.detail.modo : "completo");
      setAberto(true);
      carregar();
    };
    const onKey = (e) => {
      if (e.altKey && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        setAberto((v) => {
          if (!v) {
            desbloquearMotor();
            window.dispatchEvent(new CustomEvent("mesa-som-desbloquear"));
            setModo("completo");
            carregar();
          }
          return !v;
        });
      }
    };
    window.addEventListener("abrir-soundboard-mestre", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("abrir-soundboard-mestre", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, [sessao?.mestre, carregar]);

  if (!sessao?.mestre) return null;

  async function salvar(mudancas) {
    desbloquearMotor();
    const otimista = { ...estado, ...mudancas };
    setEstado(otimista);
    window.dispatchEvent(new CustomEvent("mesa-som-aplicar-local", { detail: otimista }));
    const novo = await api("/api/som", "PUT", mudancas).catch(() => null);
    if (novo) setEstado(novo);
  }

  function alternarFavorito(faixaId) {
    const atuais = estado?.favoritos || [];
    const novos = atuais.includes(faixaId) ? atuais.filter((id) => id !== faixaId) : [...atuais, faixaId].slice(-20);
    salvar({ favoritos: novos });
  }

  function alternarMusica(faixaId) {
    const existe = (estado?.camadasAtivas || []).find((c) => c.faixaId === faixaId);
    const novas = existe
      ? estado.camadasAtivas.filter((c) => c.faixaId !== faixaId)
      : [...(estado?.camadasAtivas || []), { faixaId, volume: 0.8 }];
    salvar({ camadasAtivas: novas, silenciado: false, corteSeco: false, cenaAtivaId: null });
  }

  function disparar(faixa) {
    desbloquearMotor();
    const ts = Date.now();
    window.dispatchEvent(new CustomEvent("mesa-som-oneshot-local", { detail: { id: faixa.id, url: faixa.url, volume: 1.0, ts } }));
    if (estado && !estado.modoCaixaSom) {
      api("/api/som", "POST", { id: faixa.id, url: faixa.url, volume: 1.0, ts }).catch(() => {});
    }
  }

  function pararOneShotPad(e, id) {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent("mesa-som-oneshot-parar", { detail: { id } }));
  }

  function silencio() {
    if (!estado) return;
    window.dispatchEvent(new CustomEvent("mesa-som-oneshot-parar", { detail: {} }));
    if (!estado.silenciado && (estado.camadasAtivas || []).length > 0) {
      salvar({ silenciado: true, corteSeco: false });
    } else {
      salvar({ silenciado: true, corteSeco: true, camadasAtivas: [], cenaAtivaId: null });
    }
  }

  function mudarVol(v) {
    setVolMaster(v);
    desbloquearMotor();
    window.dispatchEvent(new CustomEvent("mesa-som-volume", { detail: { volume: v, mudo: false } }));
  }

  const musicas = (estado?.faixas || []).filter((f) => f.tipo !== "oneshot" && f.categoria === "musica");
  const oneshots = (estado?.faixas || []).filter((f) => f.tipo === "oneshot");
  const filtrados = oneshots.filter((f) => cat === "tudo" || f.categoria === cat);
  const idsCenasRapidas = ["batalha-epica", "combate-orquestral", "batalha-chefe", "exploracao-nevoa", "horror-pavor", "tempestade-noite"];
  const cenasVisiveis = modo === "combate" ? (estado?.cenas || []).filter((c) => idsCenasRapidas.includes(c.id)) : (estado?.cenas || []);

  return (
    <Modal
      aberto={aberto}
      titulo={modo === "combate" ? "Painel rápido de combate" : modo === "musica" ? "Música da Mesa" : "Soundboard (Alt+S)"}
      aoFechar={() => setAberto(false)}
      grande
    >
      {!estado ? (
        <p className="suave">Carregando…</p>
      ) : (
        <div className="sb-modal">
          <div className="sb-topo" style={{ flexWrap: "wrap", gap: ".5rem" }}>
            <div className="som-modo-toggle">
              <button type="button" className={estado.modoCaixaSom ? "ativo" : ""} onClick={() => salvar({ modoCaixaSom: true })}>Caixa (PC)</button>
              <button type="button" className={!estado.modoCaixaSom ? "ativo" : ""} onClick={() => salvar({ modoCaixaSom: false })}>Celulares</button>
            </div>
            <div className="som-master-vol" style={{ minWidth: 150 }}>
              <span>{Math.round(volMaster * 100)}%</span>
              <input
                type="range"
                min="0"
                max="3"
                step="0.05"
                className="som-fader"
                style={{ "--vol": `${Math.round((volMaster / 3) * 100)}%` }}
                value={volMaster}
                onChange={(e) => mudarVol(Number(e.target.value))}
              />
            </div>
            <button type="button" className="botao perigo mini" onClick={silencio}>
              <Icone nome="mudo" tamanho={15} /> SILÊNCIO
            </button>
          </div>

          <div className="sb-cenas">
            {cenasVisiveis.map((c) => {
              const ativa = !estado.silenciado && estado.cenaAtivaId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`chip ${ativa ? "ativo" : ""} ${c.cor ? "tem-cor" : ""}`}
                  style={c.cor ? { "--cor-bloco": c.cor } : undefined}
                  onClick={() => salvar({ cenaAtivaId: c.id, silenciado: false, corteSeco: false, camadasAtivas: c.camadas })}
                >
                  <Icone nome={c.icone || "som"} tamanho={13} /> {c.nome}
                </button>
              );
            })}
          </div>

          {modo === "combate" ? (
            <div className="sb-combate-rapido">
              <div className="sb-combate-titulo"><strong>Efeitos instantâneos</strong><small>Um toque dispara o efeito nas caixas do mestre.</small></div>
              <div className="som-pads sb-pads sb-pads-rapidos">
                {(estado.favoritos || ["sfx-espada-metal", "sfx-choque-aco", "sfx-pancada-clava", "sfx-magia-sombria", "sfx-monstro-ataque", "sfx-corvo", "sfx-porta-rangendo", "sfx-trovao"]).map((id) => oneshots.find((f) => f.id === id)).filter(Boolean).map((f) => {
                  const tocando = oneshotsAtivos.includes(f.id);
                  return <div className="som-pad-item" key={f.id}>
                    <button type="button" className={`som-pad ${tocando ? "is-playing" : ""}`} onClick={() => disparar(f)}>
                      <Icone nome={f.icone || "alerta"} tamanho={20} /><span>{f.nome}</span>{tocando && <small>TOCANDO</small>}
                    </button>
                    {tocando && <button type="button" className="som-pad-parar" onClick={(e) => pararOneShotPad(e, f.id)} aria-label={`Parar ${f.nome}`} title="Parar efeito">■</button>}
                  </div>;
                })}
              </div>
              <div className="sb-combate-titulo"><strong>Músicas disponíveis</strong><small>Troque a trilha sem sair do combate.</small></div>
              <div className="som-mixer">
                {musicas.map((f) => {
                  const ativa = !estado.silenciado && (estado.camadasAtivas || []).some((c) => c.faixaId === f.id);
                  return <div key={f.id} className={`som-canal ${ativa ? "is-ativa" : ""} ${f.cor ? "tem-cor" : ""}`} style={f.cor ? { "--cor-bloco": f.cor } : undefined}>
                    <button type="button" className="som-canal-btn" onClick={() => alternarMusica(f.id)}><Icone nome={ativa ? "pause" : (f.icone || "play")} tamanho={15} /><span>{f.nome}</span></button>
                  </div>;
                })}
              </div>
            </div>
          ) : modo === "musica" ? (
            <div className="som-mixer" style={{ marginTop: ".5rem" }}>
              {musicas.map((f) => {
                const ativa = !estado.silenciado && (estado.camadasAtivas || []).some((c) => c.faixaId === f.id);
                return (
                  <div
                    key={f.id}
                    className={`som-canal ${ativa ? "is-ativa" : ""} ${f.cor ? "tem-cor" : ""}`}
                    style={f.cor ? { "--cor-bloco": f.cor } : undefined}
                  >
                    <button type="button" className="som-canal-btn" onClick={() => alternarMusica(f.id)}>
                      <Icone nome={ativa ? "pause" : (f.icone || "play")} tamanho={15} />
                      <span>{f.nome}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              <div className="abas" style={{ margin: ".4rem 0" }}>
                {CATS.map(([k, n]) => (
                  <button key={k} type="button" className={`aba ${cat === k ? "ativa" : ""}`} onClick={() => setCat(k)}>{n}</button>
                ))}
              </div>
              <div className="som-pads sb-pads">
                {filtrados.map((f) => {
                  const tocando = oneshotsAtivos.includes(f.id);
                  const favorito = (estado.favoritos || []).includes(f.id);
                  return (
                    <div className="som-pad-item" key={f.id}>
                      <button
                        type="button"
                        className={`som-pad ${tocando ? "is-playing" : ""} ${f.cor ? "tem-cor" : ""}`}
                        style={f.cor ? { "--cor-bloco": f.cor } : undefined}
                        onClick={() => disparar(f)}
                      >
                        <Icone nome={f.icone || "alerta"} tamanho={20} />
                        <span>{f.nome}</span>
                      </button>
                      {tocando && <button type="button" className="som-pad-parar" onClick={(e) => pararOneShotPad(e, f.id)} aria-label={`Parar ${f.nome}`} title="Parar efeito">■</button>}
                      <button type="button" className={`som-pad-favorito ${favorito ? "ativo" : ""}`} onClick={() => alternarFavorito(f.id)} title={favorito ? "Remover dos efeitos rápidos" : "Fixar nos efeitos rápidos"} aria-label={favorito ? `Remover ${f.nome} dos favoritos` : `Fixar ${f.nome} nos favoritos`}>{favorito ? "★" : "☆"}</button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
