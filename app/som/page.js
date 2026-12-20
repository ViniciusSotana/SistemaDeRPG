"use client";
// Console de Som (/som):
// - Interface limpa, com indicativo visual e botão ■ no canto para parar one-shots.
// - Construtor de Camadas (Mix Ativo Agora) para misturar música + fundos e salvar como Cena.
// - Modo Editar persistente: reordenar (↑/↓), renomear e excluir cenas, músicas, fundos e efeitos.
// - Master Boost 0%–300% + Downloader direto do YouTube + Upload próprio.
import { useCallback, useEffect, useMemo, useState } from "react";
import Topo from "../../components/Topo";
import Icone from "../../components/Icone";
import Modal from "../../components/Modal";
import { api, useSessao } from "../../lib/cliente";
import { desbloquearMotor } from "../../lib/motor-audio";

const CATS_SFX = [
  ["tudo", "Tudo"],
  ["vozes", "Gritos & Vozes"],
  ["combate", "Combate"],
  ["magia", "Magia"],
  ["horror", "Horror & Criaturas"],
  ["foley", "Passos & Portas"],
  ["clima", "Sinos & Clima"],
];

const ICONES_BLOCO = [
  "som", "ondas", "combate", "magia", "evocacao", "necromancia",
  "morte", "amedrontado", "nevoa", "alerta", "grupo", "descansoCurto",
  "descansoLongo", "local", "encontros", "ca", "pv", "inspiracao",
  "deslocamento", "trancado", "concentracao", "diario", "moedas", "coroa",
];

const CORES_BLOCO = [
  ["Padrão", ""],
  ["Ouro", "#d8ab54"],
  ["Sangue", "#b83b43"],
  ["Arcano", "#9b6fd8"],
  ["Floresta", "#5fa352"],
  ["Gelo", "#4a89dc"],
  ["Fogo", "#d97736"],
  ["Prata", "#9aa3b2"],
];

export default function SomMestre() {
  const sessao = useSessao({ soMestre: true });
  const [estado, setEstado] = useState(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [oneshotsAtivos, setOneshotsAtivos] = useState([]);
  const [catSfx, setCatSfx] = useState("tudo");
  const [buscaSfx, setBuscaSfx] = useState("");
  const [volMaster, setVolMaster] = useState(1.8);
  const [mudoMaster, setMudoMaster] = useState(false);
  const [modoEditar, setModoEditar] = useState(false);
  const [editandoItem, setEditandoItem] = useState(null); // { tipo: "faixa"|"cena", id, nome, icone, cor, categoria?, tipoFaixa?, camadas? }
  const [novaCamadaId, setNovaCamadaId] = useState("");

  // Downloader do YouTube
  const [ytUrl, setYtUrl] = useState("");
  const [ytNome, setYtNome] = useState("");
  const [ytTipo, setYtTipo] = useState("loop");
  const [ytCat, setYtCat] = useState("musica");
  const [ytBaixando, setYtBaixando] = useState(false);

  // Modais extras
  const [modalFaixa, setModalFaixa] = useState(false);
  const [novaFaixa, setNovaFaixa] = useState({ nome: "", tipo: "loop", url: "", categoria: "musica" });
  const [enviando, setEnviando] = useState(false);
  const [nomeCena, setNomeCena] = useState("");
  const [modalAnuncio, setModalAnuncio] = useState(false);
  const [anuncio, setAnuncio] = useState({ titulo: "", mensagem: "" });

  useEffect(() => {
    const onVol = (e) => {
      if (e.detail?.volume !== undefined) setVolMaster(e.detail.volume);
      if (e.detail?.mudo !== undefined) setMudoMaster(e.detail.mudo);
    };
    const onShots = (e) => {
      if (Array.isArray(e.detail?.ativos)) setOneshotsAtivos(e.detail.ativos);
    };
    const onErroAudio = (e) => {
      if (e.detail?.mensagem) setErro(e.detail.mensagem);
    };
    window.addEventListener("mesa-som-volume-atual", onVol);
    window.addEventListener("mesa-som-oneshot-estado", onShots);
    window.addEventListener("mesa-som-erro", onErroAudio);
    window.dispatchEvent(new CustomEvent("mesa-som-pedir-volume"));
    window.dispatchEvent(new CustomEvent("mesa-som-pedir-oneshots"));
    return () => {
      window.removeEventListener("mesa-som-volume-atual", onVol);
      window.removeEventListener("mesa-som-oneshot-estado", onShots);
      window.removeEventListener("mesa-som-erro", onErroAudio);
    };
  }, []);

  const carregar = useCallback(() => {
    api("/api/som").then(setEstado).catch((e) => setErro(e.message));
  }, []);

  useEffect(() => { if (sessao?.mestre) carregar(); }, [sessao, carregar]);

  function mudarVolumeMaster(v) {
    setVolMaster(v);
    setMudoMaster(false);
    desbloquearMotor();
    window.dispatchEvent(new CustomEvent("mesa-som-volume", { detail: { volume: v, mudo: false } }));
  }

  async function salvar(mudancas, aplicarLocal = true) {
    setErro("");
    desbloquearMotor();
    const otimista = { ...estado, ...mudancas };
    setEstado(otimista);
    if (aplicarLocal) {
      window.dispatchEvent(new CustomEvent("mesa-som-aplicar-local", { detail: otimista }));
    }
    try {
      const novo = await api("/api/som", "PUT", mudancas);
      setEstado(novo);
    } catch (e) {
      setErro(e.message);
      carregar();
    }
  }

  function ativarCena(cena) {
    salvar({ cenaAtivaId: cena.id, silenciado: false, corteSeco: false, camadasAtivas: cena.camadas });
    setAviso(`Cena ativa: ${cena.nome}`);
  }

  function silencioPanico() {
    window.dispatchEvent(new CustomEvent("mesa-som-oneshot-parar", { detail: {} }));
    if (!estado.silenciado && (estado.camadasAtivas || []).length > 0) {
      salvar({ silenciado: true, corteSeco: false });
      setAviso("Fade-out… toque de novo para corte seco.");
    } else {
      salvar({ silenciado: true, corteSeco: true, camadasAtivas: [], cenaAtivaId: null });
      setAviso("Silêncio total.");
    }
  }

  function alternarCamada(faixaId) {
    const existe = (estado.camadasAtivas || []).find((c) => c.faixaId === faixaId);
    const novas = existe
      ? estado.camadasAtivas.filter((c) => c.faixaId !== faixaId)
      : [...(estado.camadasAtivas || []), { faixaId, volume: 0.75 }];
    salvar({ camadasAtivas: novas, silenciado: false, corteSeco: false, cenaAtivaId: null });
  }

  function mudarVolume(faixaId, volume) {
    const novas = (estado.camadasAtivas || []).map((c) => (c.faixaId === faixaId ? { ...c, volume } : c));
    const otimista = { ...estado, camadasAtivas: novas };
    setEstado(otimista);
    window.dispatchEvent(new CustomEvent("mesa-som-aplicar-local", { detail: otimista }));
    api("/api/som", "PUT", { camadasAtivas: novas }).catch((e) => setErro(e.message));
  }

  function dispararOneShot(faixa) {
    desbloquearMotor();
    const ts = Date.now();
    window.dispatchEvent(
      new CustomEvent("mesa-som-oneshot-local", { detail: { id: faixa.id, url: faixa.url, volume: 1.0, ts } })
    );
    if (!estado.modoCaixaSom) {
      api("/api/som", "POST", { id: faixa.id, url: faixa.url, volume: 1.0, ts }).catch((e) => setErro(e.message));
    }
    setAviso(`Efeito: ${faixa.nome}`);
  }

  function pararOneShotPad(e, id) {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent("mesa-som-oneshot-parar", { detail: { id } }));
  }

  // ---- Edição & Organização Persistente ----
  function moverFaixa(listaDoGrupo, idx, dir) {
    const alvo = idx + dir;
    if (alvo < 0 || alvo >= listaDoGrupo.length) return;
    const idsGrupo = listaDoGrupo.map((f) => f.id);
    const [item] = idsGrupo.splice(idx, 1);
    idsGrupo.splice(alvo, 0, item);

    const setGrupo = new Set(idsGrupo);
    const ordemAtual = estado.faixas.map((f) => f.id);
    let ptr = 0;
    const novaOrdem = ordemAtual.map((id) => (setGrupo.has(id) ? idsGrupo[ptr++] : id));
    const porId = new Map(estado.faixas.map((f) => [f.id, f]));
    salvar({ ordemFaixas: novaOrdem, faixas: novaOrdem.map((id) => porId.get(id)).filter(Boolean) }, false);
  }

  function moverCena(idx, dir) {
    const alvo = idx + dir;
    if (alvo < 0 || alvo >= estado.cenas.length) return;
    const novaLista = [...estado.cenas];
    const [item] = novaLista.splice(idx, 1);
    novaLista.splice(alvo, 0, item);
    salvar({ ordemCenas: novaLista.map((c) => c.id), cenas: novaLista }, false);
  }

  function excluirFaixa(id) {
    const ocultas = new Set(estado.faixasOcultas || []);
    ocultas.add(id);
    const novasFaixas = estado.faixas.filter((f) => f.id !== id);
    const novasCamadas = (estado.camadasAtivas || []).filter((c) => c.faixaId !== id);
    salvar({ faixasOcultas: [...ocultas], faixas: novasFaixas, camadasAtivas: novasCamadas });
  }

  function excluirCena(id) {
    const ocultas = new Set(estado.cenasOcultas || []);
    ocultas.add(id);
    const novasCenas = estado.cenas.filter((c) => c.id !== id);
    salvar({ cenasOcultas: [...ocultas], cenas: novasCenas, cenaAtivaId: estado.cenaAtivaId === id ? null : estado.cenaAtivaId }, false);
  }

  function confirmarEdicaoBloco() {
    if (!editandoItem || !editandoItem.nome.trim()) return;
    const novoNome = editandoItem.nome.trim();
    const icone = editandoItem.icone || undefined;
    const cor = editandoItem.cor || "";
    if (editandoItem.tipo === "cena") {
      const camadas = Array.isArray(editandoItem.camadas) ? editandoItem.camadas : [];
      const edC = { ...(estado.cenasEditadas || {}) };
      edC[editandoItem.id] = { nome: novoNome, icone, cor, ...(camadas.length ? { camadas } : {}) };
      const novasCenas = estado.cenas.map((c) =>
        c.id === editandoItem.id
          ? { ...c, nome: novoNome, ...(icone ? { icone } : {}), cor, ...(camadas.length ? { camadas } : {}) }
          : c
      );
      salvar({ cenasEditadas: edC, cenas: novasCenas }, false);
    } else {
      const tipoFaixa = editandoItem.tipoFaixa === "oneshot" ? "oneshot" : "loop";
      const categoria = editandoItem.categoria || (tipoFaixa === "oneshot" ? "combate" : "musica");
      const edF = { ...(estado.faixasEditadas || {}) };
      edF[editandoItem.id] = { nome: novoNome, icone, cor, categoria, tipo: tipoFaixa };
      const novasFaixas = estado.faixas.map((f) =>
        f.id === editandoItem.id
          ? { ...f, nome: novoNome, ...(icone ? { icone } : {}), cor, categoria, tipo: tipoFaixa }
          : f
      );
      salvar({ faixasEditadas: edF, faixas: novasFaixas }, false);
    }
    setEditandoItem(null);
    setNovaCamadaId("");
  }

  function abrirEdicaoCena(c) {
    setNovaCamadaId("");
    setEditandoItem({
      tipo: "cena",
      id: c.id,
      nome: c.nome,
      icone: c.icone || "som",
      cor: c.cor || "",
      camadas: (c.camadas || []).map((k) => ({ ...k })),
    });
  }

  function abrirEdicaoFaixa(f) {
    setEditandoItem({
      tipo: "faixa",
      id: f.id,
      nome: f.nome,
      icone: f.icone || (f.tipo === "oneshot" ? "alerta" : "som"),
      cor: f.cor || "",
      categoria: f.categoria || (f.tipo === "oneshot" ? "combate" : "musica"),
      tipoFaixa: f.tipo === "oneshot" ? "oneshot" : "loop",
    });
  }

  async function restaurarPadroes() {
    setErro("");
    try {
      const novo = await api("/api/som", "PUT", { restaurarPadroes: true });
      setEstado(novo);
      setAviso("Catálogo padrão restaurado.");
    } catch (e) { setErro(e.message); }
  }

  async function baixarYoutube(e) {
    e.preventDefault();
    if (!ytUrl.trim() || ytBaixando) return;
    setYtBaixando(true); setErro(""); setAviso("Baixando áudio do YouTube…");
    try {
      const r = await api("/api/audio/youtube", "POST", {
        url: ytUrl.trim(),
        nome: ytNome.trim() || undefined,
        tipo: ytTipo,
        categoria: ytTipo === "oneshot" ? "combate" : ytCat,
      });
      setYtUrl("");
      setYtNome("");
      setAviso(`Adicionado: ${r.titulo}`);
      carregar();
    } catch (err) {
      setErro(err.message);
      setAviso("");
    } finally {
      setYtBaixando(false);
    }
  }

  async function enviarAnuncio() {
    if (!anuncio.titulo.trim() && !anuncio.mensagem.trim()) return;
    await api("/api/anuncio", "POST", { tipo: "aviso", ...anuncio }).catch((e) => setErro(e.message));
    setAnuncio({ titulo: "", mensagem: "" });
    setModalAnuncio(false);
    setAviso("Anúncio enviado!");
  }

  async function uploadArquivo(file) {
    if (!file) return;
    setEnviando(true); setErro("");
    try {
      const form = new FormData();
      form.append("audio", file);
      const r = await fetch("/api/audio", { method: "POST", body: form });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro || "Erro no upload");
      setNovaFaixa((n) => ({ ...n, url: d.url, nome: n.nome || file.name.replace(/\.[^.]+$/, "") }));
    } catch (e) { setErro(e.message); }
    finally { setEnviando(false); }
  }

  function adicionarFaixa() {
    if (!novaFaixa.nome.trim() || !novaFaixa.url.trim()) return;
    const item = {
      ...novaFaixa,
      id: Math.random().toString(36).slice(2, 9),
      nome: novaFaixa.nome.trim(),
      url: novaFaixa.url.trim(),
      icone: novaFaixa.tipo === "oneshot" ? "alerta" : "som",
    };
    salvar({ faixas: [...estado.faixas, item] }, false);
    setNovaFaixa({ nome: "", tipo: "loop", url: "", categoria: "musica" });
    setModalFaixa(false);
  }

  function salvarCenaAtual() {
    if (!nomeCena.trim() || !(estado.camadasAtivas || []).length) return;
    const cena = { id: Math.random().toString(36).slice(2, 9), nome: nomeCena.trim(), camadas: estado.camadasAtivas };
    salvar({ cenas: [...(estado.cenas || []), cena], cenaAtivaId: cena.id }, false);
    setNomeCena("");
    setAviso(`Cena salva: ${cena.nome}`);
  }

  const faixas = estado?.faixas || [];
  const porId = useMemo(() => new Map(faixas.map((f) => [f.id, f])), [faixas]);
  const musicas = useMemo(() => faixas.filter((f) => f.tipo !== "oneshot" && f.categoria === "musica"), [faixas]);
  const ambientes = useMemo(() => faixas.filter((f) => f.tipo !== "oneshot" && f.categoria !== "musica"), [faixas]);
  const oneshots = useMemo(() => faixas.filter((f) => f.tipo === "oneshot"), [faixas]);
  const sfxFiltrados = useMemo(() => {
    const q = buscaSfx.trim().toLowerCase();
    return oneshots.filter((f) => {
      if (catSfx !== "tudo" && f.categoria !== catSfx) return false;
      if (q && !f.nome.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [oneshots, catSfx, buscaSfx]);

  if (!sessao || !estado) {
    return <main className="centro"><p className="suave">{erro || "Carregando console de som…"}</p></main>;
  }

  const camadasAtivas = estado.silenciado ? [] : (estado.camadasAtivas || []);
  const qtdAtivas = camadasAtivas.length;
  const pctBoost = Math.round(volMaster * 100);

  return (
    <main className="painel som-console">
      <Topo icone="♪" titulo="Console de Som" sessao={sessao} />

      {/* Barra Master de Estúdio */}
      <div className="som-master-bar">
        <div className="som-status">
          <span className={`som-led ${qtdAtivas > 0 || oneshotsAtivos.length > 0 ? "is-live" : estado.silenciado ? "is-mudo" : ""}`} />
          <div className="som-status-txt">
            <strong>
              {qtdAtivas > 0 ? `NO AR · ${qtdAtivas} camada${qtdAtivas > 1 ? "s" : ""}` : oneshotsAtivos.length > 0 ? `EFEITO · ${oneshotsAtivos.length} ativo${oneshotsAtivos.length > 1 ? "s" : ""}` : estado.silenciado ? "SILÊNCIO" : "PRONTO"}
            </strong>
            <small>{aviso || "Clique para combinar músicas e fundos"}</small>
          </div>
        </div>

        <div className="som-master-vol">
          <span>{mudoMaster ? "MUDO" : `Boost ${pctBoost}%`}</span>
          <input
            type="range"
            min="0"
            max="3"
            step="0.05"
            className="som-fader"
            style={{ "--vol": `${Math.round((volMaster / 3) * 100)}%` }}
            value={mudoMaster ? 0 : volMaster}
            onChange={(e) => mudarVolumeMaster(Number(e.target.value))}
            aria-label="Volume Master"
          />
        </div>

        <div className="som-master-acoes">
          <div className="som-modo-toggle" role="group" aria-label="Saída de áudio">
            <button type="button" className={estado.modoCaixaSom ? "ativo" : ""} onClick={() => salvar({ modoCaixaSom: true })}>Caixa (PC)</button>
            <button type="button" className={!estado.modoCaixaSom ? "ativo" : ""} onClick={() => salvar({ modoCaixaSom: false })}>Celulares</button>
          </div>
          <button type="button" className={`botao mini ${modoEditar ? "" : "sec"}`} onClick={() => setModoEditar((v) => !v)}>
            <Icone nome="editar" tamanho={14} /> {modoEditar ? "Concluir" : "Editar"}
          </button>
          <button type="button" className="botao sec mini" onClick={() => setModalAnuncio(true)}>
            <Icone nome="alerta" tamanho={14} /> Anunciar
          </button>
          <button type="button" className="botao sec mini" onClick={() => setModalFaixa(true)}>
            <Icone nome="upload" tamanho={14} /> Upload
          </button>
          <button type="button" className="botao perigo mini" onClick={silencioPanico}>
            <Icone nome="mudo" tamanho={15} /> SILÊNCIO
          </button>
        </div>
      </div>

      {modoEditar && (
        <div className="som-edit-aviso">
          <span>Modo edição ativo: use ↑ ↓ para organizar, o lápis para renomear e × para remover.</span>
          <button type="button" className="botao sec mini" onClick={restaurarPadroes}>Restaurar padrões</button>
        </div>
      )}

      {erro && <p className="erro" style={{ marginBottom: ".7rem" }}>{erro}</p>}

      {/* Painel de Camadas Ativas Agora (Construtor de Cenas) */}
      {qtdAtivas > 0 && (
        <section className="secao som-mix-ativo">
          <div className="secao-cab">
            <h2><Icone nome="ondas" tamanho={18} /> Camadas Ativas Agora ({qtdAtivas})</h2>
            <div className="linha" style={{ marginTop: 0, gap: ".35rem" }}>
              <input className="campo curto" placeholder="Nome da cena…" value={nomeCena} onChange={(e) => setNomeCena(e.target.value)} />
              <button type="button" className="botao mini" disabled={!nomeCena.trim()} onClick={salvarCenaAtual}>Salvar como Cena</button>
            </div>
          </div>
          <div className="som-mixer">
            {camadasAtivas.map((c) => {
              const f = porId.get(c.faixaId);
              if (!f) return null;
              const pct = Math.round((Number(c.volume) || 0) * 100);
              return (
                <div key={c.faixaId} className="som-canal is-ativa">
                  <div className="som-canal-topo">
                    <span className="som-canal-btn" style={{ cursor: "default" }}>
                      <span className="som-vu" aria-hidden="true"><i /><i /><i /></span>
                      <span>{f.nome}</span>
                    </span>
                    <button type="button" className="hud-btn-icon" onClick={() => alternarCamada(c.faixaId)} aria-label={`Parar ${f.nome}`}>
                      <Icone nome="stop" tamanho={13} />
                    </button>
                  </div>
                  <div className="som-canal-fader">
                    <input
                      type="range"
                      min="0"
                      max="1.2"
                      step="0.05"
                      className="som-fader"
                      style={{ "--vol": `${Math.round((Number(c.volume) / 1.2) * 100)}%` }}
                      value={c.volume}
                      onChange={(e) => mudarVolume(c.faixaId, Number(e.target.value))}
                    />
                    <span className="som-pct">{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Deck de Cenas */}
      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="som" tamanho={18} /> Cenas ({estado.cenas?.length || 0})</h2>
          <small className="suave-min">Misture música + fundos abaixo e salve novas cenas</small>
        </div>
        <div className="som-cenas">
          {(estado.cenas || []).map((c, idx) => {
            const ativa = !estado.silenciado && estado.cenaAtivaId === c.id;
            return (
              <div key={c.id} className={`som-cena-wrap ${modoEditar ? "is-editando" : ""}`}>
                <button
                  type="button"
                  className={`som-cena ${ativa ? "is-ativa" : ""} ${c.cor ? "tem-cor" : ""}`}
                  style={c.cor ? { "--cor-bloco": c.cor } : undefined}
                  onClick={() => ativarCena(c)}
                >
                  <div className="som-cena-topo">
                    <Icone nome={c.icone || "som"} tamanho={18} />
                    {ativa && <span className="som-vu" aria-hidden="true"><i /><i /><i /></span>}
                  </div>
                  <strong>{c.nome}</strong>
                  <small>{c.camadas.length} camada{c.camadas.length > 1 ? "s" : ""}</small>
                </button>
                {modoEditar && (
                  <div className="som-edit-controles">
                    <button type="button" onClick={() => moverCena(idx, -1)} title="Mover antes">↑</button>
                    <button type="button" onClick={() => moverCena(idx, 1)} title="Mover depois">↓</button>
                    <button type="button" onClick={() => abrirEdicaoCena(c)} title="Editar bloquinho">
                      <Icone nome="editar" tamanho={12} />
                    </button>
                    <button type="button" className="is-del" onClick={() => excluirCena(c.id)} title="Remover">×</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Soundboard (One-Shots com botão ■ no cantinho quando ativo!) */}
      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="iniciativa" tamanho={18} /> Soundboard ({oneshots.length})</h2>
          <small className="suave-min">Atalho: Alt+S · Toque no ■ para pausar</small>
        </div>
        <div className="linha esquerda" style={{ marginBottom: ".55rem", gap: ".5rem", flexWrap: "wrap" }}>
          <input
            className="campo curto"
            placeholder="Buscar efeito…"
            value={buscaSfx}
            onChange={(e) => setBuscaSfx(e.target.value)}
          />
          <div className="abas" style={{ margin: 0 }}>
            {CATS_SFX.map(([k, n]) => (
              <button key={k} type="button" className={`aba ${catSfx === k ? "ativa" : ""}`} onClick={() => setCatSfx(k)}>{n}</button>
            ))}
          </div>
        </div>
        <div className="som-pads">
          {sfxFiltrados.map((f, idx) => {
            const tocando = oneshotsAtivos.includes(f.id);
            return (
              <div key={f.id} className="som-pad-wrap">
                <button
                  type="button"
                  className={`som-pad ${tocando ? "is-playing" : ""} ${f.cor ? "tem-cor" : ""}`}
                  style={f.cor ? { "--cor-bloco": f.cor } : undefined}
                  onClick={() => dispararOneShot(f)}
                >
                  {tocando && (
                    <span
                      role="button"
                      tabIndex={0}
                      className="som-pad-stop"
                      onClick={(e) => pararOneShotPad(e, f.id)}
                      onKeyDown={(e) => e.key === "Enter" && pararOneShotPad(e, f.id)}
                      title="Parar efeito"
                      aria-label={`Parar ${f.nome}`}
                    >
                      ■
                    </span>
                  )}
                  <Icone nome={f.icone || "alerta"} tamanho={22} />
                  <span>{f.nome}</span>
                </button>
                {modoEditar && (
                  <div className="som-edit-controles">
                    {catSfx === "tudo" && !buscaSfx && (
                      <>
                        <button type="button" onClick={() => moverFaixa(oneshots, idx, -1)} title="Mover antes">↑</button>
                        <button type="button" onClick={() => moverFaixa(oneshots, idx, 1)} title="Mover depois">↓</button>
                      </>
                    )}
                    <button type="button" onClick={() => abrirEdicaoFaixa(f)} title="Editar bloquinho">
                      <Icone nome="editar" tamanho={12} />
                    </button>
                    <button type="button" className="is-del" onClick={() => excluirFaixa(f.id)} title="Remover">×</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Músicas */}
      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="volume" tamanho={18} /> Músicas ({musicas.length})</h2>
          <small className="suave-min">Trilhas em loop</small>
        </div>
        <div className="som-mixer">
          {musicas.map((f, idx) => {
            const ativa = (estado.camadasAtivas || []).find((c) => c.faixaId === f.id);
            const pct = ativa ? Math.round((Number(ativa.volume) || 0) * 100) : 0;
            return (
              <div
                key={f.id}
                className={`som-canal ${ativa && !estado.silenciado ? "is-ativa" : ""} ${f.cor ? "tem-cor" : ""}`}
                style={f.cor ? { "--cor-bloco": f.cor } : undefined}
              >
                <div className="som-canal-topo">
                  <button type="button" className="som-canal-btn" onClick={() => alternarCamada(f.id)}>
                    <Icone nome={ativa && !estado.silenciado ? "pause" : (f.icone || "play")} tamanho={15} />
                    <span>{f.nome}</span>
                  </button>
                  {modoEditar && (
                    <div className="som-edit-inline">
                      <button type="button" onClick={() => moverFaixa(musicas, idx, -1)} title="Subir">↑</button>
                      <button type="button" onClick={() => moverFaixa(musicas, idx, 1)} title="Descer">↓</button>
                      <button type="button" onClick={() => abrirEdicaoFaixa(f)} title="Editar bloquinho">
                        <Icone nome="editar" tamanho={12} />
                      </button>
                      <button type="button" className="is-del" onClick={() => excluirFaixa(f.id)} title="Remover">×</button>
                    </div>
                  )}
                </div>
                {ativa && !estado.silenciado && (
                  <div className="som-canal-fader">
                    <input
                      type="range"
                      min="0"
                      max="1.2"
                      step="0.05"
                      className="som-fader"
                      style={{ "--vol": `${Math.round((Number(ativa.volume) / 1.2) * 100)}%` }}
                      value={ativa.volume}
                      onChange={(e) => mudarVolume(f.id, Number(e.target.value))}
                    />
                    <span className="som-pct">{pct}%</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Camadas de Fundo / Ambientes */}
      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="nevoa" tamanho={18} /> Sons de Fundo &amp; Camadas ({ambientes.length})</h2>
          <small className="suave-min">Ative quantos quiser por baixo da música</small>
        </div>
        <div className="som-mixer">
          {ambientes.map((f, idx) => {
            const ativa = (estado.camadasAtivas || []).find((c) => c.faixaId === f.id);
            const pct = ativa ? Math.round((Number(ativa.volume) || 0) * 100) : 0;
            return (
              <div
                key={f.id}
                className={`som-canal ${ativa && !estado.silenciado ? "is-ativa" : ""} ${f.cor ? "tem-cor" : ""}`}
                style={f.cor ? { "--cor-bloco": f.cor } : undefined}
              >
                <div className="som-canal-topo">
                  <button type="button" className="som-canal-btn" onClick={() => alternarCamada(f.id)}>
                    <Icone nome={ativa && !estado.silenciado ? "pause" : (f.icone || "play")} tamanho={15} />
                    <span>{f.nome}</span>
                  </button>
                  {modoEditar && (
                    <div className="som-edit-inline">
                      <button type="button" onClick={() => moverFaixa(ambientes, idx, -1)} title="Subir">↑</button>
                      <button type="button" onClick={() => moverFaixa(ambientes, idx, 1)} title="Descer">↓</button>
                      <button type="button" onClick={() => abrirEdicaoFaixa(f)} title="Editar bloquinho">
                        <Icone nome="editar" tamanho={12} />
                      </button>
                      <button type="button" className="is-del" onClick={() => excluirFaixa(f.id)} title="Remover">×</button>
                    </div>
                  )}
                </div>
                {ativa && !estado.silenciado && (
                  <div className="som-canal-fader">
                    <input
                      type="range"
                      min="0"
                      max="1.2"
                      step="0.05"
                      className="som-fader"
                      style={{ "--vol": `${Math.round((Number(ativa.volume) / 1.2) * 100)}%` }}
                      value={ativa.volume}
                      onChange={(e) => mudarVolume(f.id, Number(e.target.value))}
                    />
                    <span className="som-pct">{pct}%</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Downloader Direto do YouTube */}
      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="ondas" tamanho={18} /> Baixar do YouTube</h2>
          <small className="suave-min">Salva offline no sistema automaticamente (até 35 MB)</small>
        </div>
        <form className="som-yt-box" onSubmit={baixarYoutube}>
          <div className="som-yt-grid">
            <input
              className="campo"
              style={{ flex: "2 1 250px" }}
              placeholder="Cole o link do YouTube…"
              value={ytUrl}
              onChange={(e) => setYtUrl(e.target.value)}
              disabled={ytBaixando}
            />
            <input
              className="campo"
              style={{ flex: "1 1 150px" }}
              placeholder="Nome (opcional)"
              value={ytNome}
              onChange={(e) => setYtNome(e.target.value)}
              disabled={ytBaixando}
            />
            <select className="campo" style={{ width: "auto" }} value={ytTipo} onChange={(e) => setYtTipo(e.target.value)} disabled={ytBaixando}>
              <option value="loop">Loop</option>
              <option value="oneshot">Efeito</option>
            </select>
            {ytTipo === "loop" && (
              <select className="campo" style={{ width: "auto" }} value={ytCat} onChange={(e) => setYtCat(e.target.value)} disabled={ytBaixando}>
                <option value="musica">Música</option>
                <option value="ambiente">Fundo</option>
              </select>
            )}
            <button type="submit" className="botao" disabled={ytBaixando || !ytUrl.trim()}>
              {ytBaixando ? "Baixando…" : "Baixar"}
            </button>
          </div>
        </form>
      </section>

      {/* Modal Completo: Editar Bloquinho (Nome, Ícone, Cor, Tipo/Categoria ou Camadas) */}
      <Modal
        aberto={!!editandoItem}
        titulo={editandoItem?.tipo === "cena" ? "Editar Cena" : "Editar Som"}
        aoFechar={() => setEditandoItem(null)}
        rodape={
          <>
            <button type="button" className="botao sec" onClick={() => setEditandoItem(null)}>Cancelar</button>
            <button type="button" className="botao" onClick={confirmarEdicaoBloco}>Salvar</button>
          </>
        }
      >
        {editandoItem && (
          <div className="formulario">
            <label className="rotulo largo">
              <span>Nome</span>
              <input className="campo" autoFocus value={editandoItem.nome} onChange={(e) => setEditandoItem({ ...editandoItem, nome: e.target.value })} />
            </label>

            <div className="rotulo largo">
              <span>Ícone</span>
              <div className="som-icone-grid">
                {ICONES_BLOCO.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    className={`som-icone-opt ${editandoItem.icone === ic ? "ativo" : ""}`}
                    onClick={() => setEditandoItem({ ...editandoItem, icone: ic })}
                    title={ic}
                    aria-label={`Ícone ${ic}`}
                  >
                    <Icone nome={ic} tamanho={18} />
                  </button>
                ))}
              </div>
            </div>

            <div className="rotulo largo">
              <span>Cor do destaque</span>
              <div className="som-cor-lista">
                {CORES_BLOCO.map(([label, hex]) => (
                  <button
                    key={label}
                    type="button"
                    className={`som-cor-opt ${editandoItem.cor === hex ? "ativo" : ""}`}
                    style={hex ? { background: hex } : undefined}
                    onClick={() => setEditandoItem({ ...editandoItem, cor: hex })}
                    title={label}
                    aria-label={`Cor ${label}`}
                  >
                    {!hex && "∅"}
                  </button>
                ))}
              </div>
            </div>

            {editandoItem.tipo === "faixa" ? (
              <>
                <label className="rotulo">
                  <span>Tipo</span>
                  <select
                    className="campo"
                    value={editandoItem.tipoFaixa}
                    onChange={(e) => {
                      const t = e.target.value;
                      setEditandoItem({
                        ...editandoItem,
                        tipoFaixa: t,
                        categoria: t === "oneshot" ? "combate" : "musica",
                      });
                    }}
                  >
                    <option value="loop">Loop (Música / Fundo)</option>
                    <option value="oneshot">Efeito (Soundboard)</option>
                  </select>
                </label>
                <label className="rotulo">
                  <span>Categoria</span>
                  <select className="campo" value={editandoItem.categoria} onChange={(e) => setEditandoItem({ ...editandoItem, categoria: e.target.value })}>
                    {editandoItem.tipoFaixa === "loop" ? (
                      <>
                        <option value="musica">Música</option>
                        <option value="ambiente">Fundo / Ambiente</option>
                      </>
                    ) : (
                      <>
                        <option value="vozes">Gritos &amp; Vozes</option>
                        <option value="combate">Combate</option>
                        <option value="magia">Magia</option>
                        <option value="horror">Horror &amp; Criaturas</option>
                        <option value="foley">Passos &amp; Portas</option>
                        <option value="clima">Sinos &amp; Clima</option>
                      </>
                    )}
                  </select>
                </label>
              </>
            ) : (
              <div className="rotulo largo">
                <span>Camadas da Cena</span>
                <div className="som-cena-camadas-edit">
                  {(editandoItem.camadas || []).map((k, idx) => {
                    const fx = porId.get(k.faixaId);
                    if (!fx) return null;
                    return (
                      <div key={`${k.faixaId}-${idx}`} className="som-cena-camada-row">
                        <span className="som-cena-camada-nome">{fx.nome}</span>
                        <input
                          type="range"
                          min="0.05"
                          max="1.2"
                          step="0.05"
                          value={k.volume}
                          onChange={(e) => {
                            const next = editandoItem.camadas.map((x, j) => (j === idx ? { ...x, volume: Number(e.target.value) } : x));
                            setEditandoItem({ ...editandoItem, camadas: next });
                          }}
                        />
                        <small>{Math.round((Number(k.volume) || 0) * 100)}%</small>
                        <button
                          type="button"
                          className="hud-btn-icon"
                          onClick={() => setEditandoItem({ ...editandoItem, camadas: editandoItem.camadas.filter((_, j) => j !== idx) })}
                          title="Remover camada"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                  <div className="linha esquerda" style={{ marginTop: ".35rem", gap: ".35rem" }}>
                    <select className="campo" style={{ flex: 1 }} value={novaCamadaId} onChange={(e) => setNovaCamadaId(e.target.value)}>
                      <option value="">+ Adicionar música ou fundo…</option>
                      {faixas
                        .filter((f) => f.tipo !== "oneshot" && !(editandoItem.camadas || []).some((k) => k.faixaId === f.id))
                        .map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.categoria === "musica" ? "♪ " : "≈ "}{f.nome}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      className="botao sec mini"
                      disabled={!novaCamadaId}
                      onClick={() => {
                        setEditandoItem({
                          ...editandoItem,
                          camadas: [...(editandoItem.camadas || []), { faixaId: novaCamadaId, volume: 0.7 }],
                        });
                        setNovaCamadaId("");
                      }}
                    >
                      Adicionar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        aberto={modalAnuncio}
        titulo="Anunciar para a Mesa"
        aoFechar={() => setModalAnuncio(false)}
        rodape={
          <>
            <button type="button" className="botao sec" onClick={() => setModalAnuncio(false)}>Cancelar</button>
            <button type="button" className="botao" onClick={enviarAnuncio}>Enviar</button>
          </>
        }
      >
        <div className="formulario">
          <label className="rotulo largo"><span>Título</span><input className="campo" value={anuncio.titulo} onChange={(e) => setAnuncio({ ...anuncio, titulo: e.target.value })} /></label>
          <label className="rotulo largo"><span>Mensagem</span><textarea className="campo" rows={3} value={anuncio.mensagem} onChange={(e) => setAnuncio({ ...anuncio, mensagem: e.target.value })} /></label>
        </div>
      </Modal>

      <Modal
        aberto={modalFaixa}
        titulo="Upload MP3 / OGG / M4A / WAV"
        aoFechar={() => setModalFaixa(false)}
        rodape={
          <>
            <button type="button" className="botao sec" onClick={() => setModalFaixa(false)}>Cancelar</button>
            <button type="button" className="botao" onClick={adicionarFaixa}>Salvar</button>
          </>
        }
      >
        <div className="formulario">
          <label className="rotulo largo"><span>Nome</span><input className="campo" value={novaFaixa.nome} onChange={(e) => setNovaFaixa({ ...novaFaixa, nome: e.target.value })} /></label>
          <label className="rotulo"><span>Tipo</span>
            <select className="campo" value={novaFaixa.tipo} onChange={(e) => setNovaFaixa({ ...novaFaixa, tipo: e.target.value, categoria: e.target.value === "oneshot" ? "combate" : "musica" })}>
              <option value="loop">Música / Fundo (Loop)</option>
              <option value="oneshot">Efeito (One-Shot)</option>
            </select>
          </label>
          {novaFaixa.tipo === "loop" && (
            <label className="rotulo"><span>Seção</span>
              <select className="campo" value={novaFaixa.categoria} onChange={(e) => setNovaFaixa({ ...novaFaixa, categoria: e.target.value })}>
                <option value="musica">Música</option>
                <option value="ambiente">Som de Fundo</option>
              </select>
            </label>
          )}
          <label className="rotulo largo"><span>Arquivo (até 30 MB)</span>
            <input type="file" accept="audio/*" onChange={(e) => uploadArquivo(e.target.files?.[0])} />
            {enviando && <small className="suave-min">Enviando…</small>}
          </label>
          <label className="rotulo largo"><span>URL direta</span><input className="campo" value={novaFaixa.url} onChange={(e) => setNovaFaixa({ ...novaFaixa, url: e.target.value })} /></label>
        </div>
      </Modal>
    </main>
  );
}
