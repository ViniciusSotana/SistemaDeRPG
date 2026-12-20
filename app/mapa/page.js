"use client";
// Página do Atlas de Baróvia (/mapa):
// - 24 Mapas Reais HD organizados por categoria (Vale, Cidades, Igrejas, Estradas, Ermos, Interiores).
// - Memória persistente: mapas já liberados ficam gravados para sempre no Atlas do jogador!
// - Névoa com nuvens góticas 100% opacas para jogadores e semitransparentes para o Mestre.
// - Alfinetes, ícones e anotações colaborativas: Mestre E Jogadores podem marcar e anotar no mapa!
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Topo from "../../components/Topo";
import Icone from "../../components/Icone";
import MapaCanvas from "../../components/MapaCanvas";
import Modal from "../../components/Modal";
import RelogiosWidget from "../../components/RelogiosWidget";
import { abrirSoundboard } from "../../components/SoundboardModal";
import { api, enviarImagem, useEventos, useSessao } from "../../lib/cliente";

const TAMANHOS = [
  { id: 0.028, nome: "P" },
  { id: 0.055, nome: "M" },
  { id: 0.10, nome: "G" },
  { id: 0.17, nome: "GG" },
];

const CATEGORIAS = ["Todas", "Vale", "Cidades", "Igrejas", "Estradas", "Ermos", "Interiores"];

const ICONES_PIN = [
  ["pin", "Alfinete"],
  ["local", "Cidade / Local"],
  ["coroa", "Castelo"],
  ["descansoCurto", "Taverna / Fogueira"],
  ["magia", "Igreja / Magia"],
  ["morte", "Perigo"],
  ["combate", "Combate"],
  ["moedas", "Tesouro"],
  ["diario", "Pista / Nota"],
  ["npc", "Pessoa / NPC"],
  ["descansoLongo", "Acampamento"],
  ["inspiracao", "Marco Especial"],
];

const CORES_PIN = [
  ["Ouro", "#d8ab54"],
  ["Sangue", "#b83b43"],
  ["Verde", "#5fa352"],
  ["Azul", "#4a89dc"],
  ["Arcano", "#9b6fd8"],
  ["Prata", "#9aa3b2"],
];

const CORES_TOKEN = ["#b83b43", "#d8ab54", "#4a89dc", "#5fa352", "#9b6fd8", "#2d2a32"];

export default function MapaPagina() {
  const sessao = useSessao();
  const [estado, setEstado] = useState(null);
  const [mapaSelecionadoId, setMapaSelecionadoId] = useState(null);
  const [catFiltro, setCatFiltro] = useState("Todas");
  const [ferramenta, setFerramenta] = useState("mover");
  const [raio, setRaio] = useState(0.055);
  const [verComoJogador, setVerComoJogador] = useState(false);
  const [mostrarGrade, setMostrarGrade] = useState(false); // Desligada por padrão (modo mapa!)
  const [ping, setPing] = useState(null);

  // Alfinetes / Anotações colaborativas
  const [modalPinForm, setModalPinForm] = useState(null); // { id?, x, y, rotulo, nota, icone, cor, visivel }
  const [pinAberto, setPinAberto] = useState(null);

  // Tokens, upload e estado geral
  const [modalTokens, setModalTokens] = useState(false);
  const [novoToken, setNovoToken] = useState({ nome: "", sigla: "", cor: CORES_TOKEN[0], visivel: true });
  const [erro, setErro] = useState("");
  const [modalNovo, setModalNovo] = useState(false);
  const [novoNome, setNovoNome] = useState("");
  const [novaCat, setNovaCat] = useState("Interiores");
  const [enviando, setEnviando] = useState(false);
  const [confirmarAcao, setConfirmarAcao] = useState("");
  const timerPing = useRef(null);
  const timerConf = useRef(null);

  useEffect(() => () => { clearTimeout(timerPing.current); clearTimeout(timerConf.current); }, []);

  const carregar = useCallback(() => {
    api("/api/mapas")
      .then((d) => {
        setEstado(d);
        setErro("");
      })
      .catch((e) => setErro(e.message));
  }, []);

  useEffect(() => { if (sessao) carregar(); }, [sessao, carregar]);

  useEventos((ev) => {
    if (ev.tipo === "mapa_mudou" || ev.tipo === "reconectado") {
      carregar();
    } else if (ev.tipo === "mapa_ping") {
      if (ev.ts && Date.now() - ev.ts > 5000) return;
      setPing(ev);
      clearTimeout(timerPing.current);
      timerPing.current = setTimeout(() => setPing(null), 4000);
    }
  }, !!sessao);

  const listaMapas = estado?.mapas || [];
  const mapasFiltrados = useMemo(
    () => listaMapas.filter((m) => catFiltro === "Todas" || (m.categoria || "Interiores") === catFiltro),
    [listaMapas, catFiltro]
  );

  const ehMestre = !!sessao?.mestre;
  const mapaAtivo = useMemo(() => {
    if (!estado) return null;
    if (mapaSelecionadoId) {
      const achado = listaMapas.find((m) => m.id === mapaSelecionadoId);
      if (achado) return achado;
    }
    if (ehMestre) return listaMapas.find((m) => m.id === estado.ativoId) || listaMapas[0] || null;
    return estado.ativo || listaMapas[0] || null;
  }, [estado, listaMapas, mapaSelecionadoId, ehMestre]);

  if (!sessao || !estado) {
    return <main className="centro"><p className="suave">{erro || "Carregando atlas…"}</p></main>;
  }

  function atualizarMapaLocal(mapaAtualizado) {
    if (!mapaAtualizado) return;
    setEstado((prev) => {
      if (!prev?.mapas) return prev;
      return { ...prev, mapas: prev.mapas.map((m) => (m.id === mapaAtualizado.id ? mapaAtualizado : m)) };
    });
  }

  async function subirNovoMapa(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setEnviando(true); setErro("");
    try {
      const url = await enviarImagem(file, 2600);
      const criado = await api("/api/mapas", "POST", {
        nome: novoNome.trim() || file.name.replace(/\.[^.]+$/, ""),
        categoria: novaCat,
        imagemUrl: url,
      });
      setNovoNome("");
      setModalNovo(false);
      setMapaSelecionadoId(criado.id);
      carregar();
    } catch (err) { setErro(err.message); }
    finally { setEnviando(false); }
  }

  async function enviarTraco(traco) {
    if (!mapaAtivo) return;
    setErro("");
    const otimista = { ...traco, id: `tmp-${Date.now()}` };
    atualizarMapaLocal({ ...mapaAtivo, tracos: [...(mapaAtivo.tracos || []), otimista] });
    try {
      await api(`/api/mapas/${mapaAtivo.id}/tracos`, "POST", traco);
    } catch (e) {
      setErro(e.message);
      carregar();
    }
  }

  function enviarPing(x, y) {
    if (!mapaAtivo) return;
    api(`/api/mapas/${mapaAtivo.id}/tracos`, "POST", { ping: true, x, y }).catch((e) => setErro(e.message));
  }

  async function moverGrupo(x, y) {
    if (!mapaAtivo) return;
    setErro("");
    try {
      const r = await api(`/api/mapas/${mapaAtivo.id}`, "PATCH", { grupo: { x, y, visivel: true } });
      if (r?.estado) setEstado(r.estado);
    } catch (e) { setErro(e.message); }
  }

  // Alfinetes / Anotações colaborativas (Mestre E Jogadores!)
  async function salvarPinModal() {
    if (!mapaAtivo || !modalPinForm?.rotulo?.trim()) return;
    setErro("");
    try {
      if (modalPinForm.id) {
        await api(`/api/mapas/${mapaAtivo.id}/pins`, "PATCH", {
          pinId: modalPinForm.id,
          rotulo: modalPinForm.rotulo.trim(),
          nota: modalPinForm.nota || "",
          icone: modalPinForm.icone || "pin",
          cor: modalPinForm.cor || "#d8ab54",
          visivel: ehMestre ? !!modalPinForm.visivel : true,
        });
      } else {
        await api(`/api/mapas/${mapaAtivo.id}/pins`, "POST", {
          x: modalPinForm.x,
          y: modalPinForm.y,
          rotulo: modalPinForm.rotulo.trim(),
          nota: modalPinForm.nota || "",
          icone: modalPinForm.icone || "pin",
          cor: modalPinForm.cor || "#d8ab54",
          visivel: ehMestre ? !!modalPinForm.visivel : true,
        });
      }
      setModalPinForm(null);
      setFerramenta("mover");
      carregar();
    } catch (e) { setErro(e.message); }
  }

  async function alternarVisibilidadePin(pin) {
    if (!mapaAtivo || !ehMestre) return;
    setErro("");
    try {
      await api(`/api/mapas/${mapaAtivo.id}/pins`, "PATCH", { pinId: pin.id, visivel: !pin.visivel });
      setPinAberto(null);
      carregar();
    } catch (e) { setErro(e.message); }
  }

  async function apagarPin(pinId) {
    if (!mapaAtivo) return;
    setErro("");
    try {
      await api(`/api/mapas/${mapaAtivo.id}/pins?pinId=${encodeURIComponent(pinId)}`, "DELETE");
      setPinAberto(null);
      carregar();
    } catch (e) { setErro(e.message); }
  }

  async function salvarTokens(tokens) {
    if (!mapaAtivo) return;
    setErro("");
    atualizarMapaLocal({ ...mapaAtivo, tokens });
    try {
      const r = await api(`/api/mapas/${mapaAtivo.id}`, "PATCH", { tokens });
      if (r?.estado) setEstado(r.estado);
    } catch (e) {
      setErro(e.message);
      carregar();
    }
  }

  function adicionarToken() {
    if (!novoToken.nome.trim() || !mapaAtivo) return;
    const t = {
      id: Math.random().toString(36).slice(2, 9),
      nome: novoToken.nome.trim().slice(0, 32),
      sigla: (novoToken.sigla.trim() || novoToken.nome.trim().slice(0, 2)).slice(0, 3).toUpperCase(),
      cor: novoToken.cor,
      visivel: !!novoToken.visivel,
      x: 0.5,
      y: 0.5,
    };
    salvarTokens([...(mapaAtivo.tokens || []), t]);
    setNovoToken({ nome: "", sigla: "", cor: CORES_TOKEN[0], visivel: true });
  }

  function moverToken(id, x, y) {
    if (!mapaAtivo) return;
    salvarTokens((mapaAtivo.tokens || []).map((t) => (t.id === id ? { ...t, x, y } : t)));
  }

  async function acaoMapa(acao) {
    if (!mapaAtivo) return;
    if ((acao === "cobrir_tudo" || acao === "revelar_tudo") && confirmarAcao !== acao) {
      setConfirmarAcao(acao);
      clearTimeout(timerConf.current);
      timerConf.current = setTimeout(() => setConfirmarAcao(""), 4000);
      return;
    }
    setConfirmarAcao(""); setErro("");
    try {
      const r = await api(`/api/mapas/${mapaAtivo.id}`, "PATCH", { acao });
      if (r?.estado) setEstado(r.estado);
    } catch (e) { setErro(e.message); }
  }

  async function selecionarOuAtivarMapa(m) {
    setMapaSelecionadoId(m.id);
    if (!ehMestre) return; // Jogador só troca entre mapas já liberados no seu Atlas!
    setErro("");
    try {
      const r = await api(`/api/mapas/${m.id}`, "PATCH", { ativar: true, visivel: true });
      if (r?.estado) setEstado(r.estado);
    } catch (e) { setErro(e.message); }
  }

  async function alternarLiberadoAtlas() {
    if (!mapaAtivo || !ehMestre) return;
    setErro("");
    try {
      const r = await api(`/api/mapas/${mapaAtivo.id}`, "PATCH", { liberado: !mapaAtivo.liberado });
      if (r?.estado) setEstado(r.estado);
    } catch (e) { setErro(e.message); }
  }

  const podeGerirPin = (p) => ehMestre || (p && p.autor === sessao.quem);

  return (
    <main className="painel mapa-pagina">
      <Topo icone="⌖" titulo="Atlas de Baróvia" sessao={sessao}>
        {ehMestre && (
          <>
            <button type="button" className="botao sec mini" onClick={abrirSoundboard}>
              <Icone nome="ondas" tamanho={15} /> Som
            </button>
            <button type="button" className="botao sec mini" onClick={() => setModalTokens(true)}>
              <Icone nome="grupo" tamanho={15} /> Tokens
            </button>
            <button type="button" className="botao" onClick={() => setModalNovo(true)}>
              <Icone nome="upload" tamanho={16} /> Novo mapa
            </button>
          </>
        )}
      </Topo>

      <RelogiosWidget ehMestre={ehMestre} />

      {erro && <p className="erro" style={{ marginBottom: ".5rem" }}>{erro}</p>}

      {/* Atlas / Biblioteca de Mapas (para Mestre: todos os 24; para Jogador: todos já liberados!) */}
      {listaMapas.length > 0 && (
        <div className="atlas-barra">
          <div className="abas" style={{ margin: 0 }}>
            {CATEGORIAS.map((cat) => {
              const qtd = cat === "Todas" ? listaMapas.length : listaMapas.filter((m) => (m.categoria || "Interiores") === cat).length;
              if (cat !== "Todas" && qtd === 0) return null;
              return (
                <button key={cat} type="button" className={`aba ${catFiltro === cat ? "ativa" : ""}`} onClick={() => setCatFiltro(cat)}>
                  {cat} <small>{qtd}</small>
                </button>
              );
            })}
          </div>
          <div className="chips" style={{ marginTop: ".45rem" }}>
            {mapasFiltrados.map((m) => {
              const selecionado = mapaAtivo?.id === m.id;
              const emCena = m.id === estado.ativoId;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`chip atlas-chip ${selecionado ? "ativo" : ""} ${ehMestre && !m.liberado ? "is-bloqueado" : ""}`}
                  onClick={() => selecionarOuAtivarMapa(m)}
                  title={ehMestre && !m.liberado ? "Ainda não liberado no Atlas dos jogadores (clique para colocar em cena e liberar)" : m.nome}
                >
                  {ehMestre && !m.liberado && <Icone nome="trancado" tamanho={12} />}
                  {emCena && <span className="atlas-dot" title="Em cena" />}
                  {m.nome}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!mapaAtivo ? (
        <section className="secao" style={{ textAlign: "center", padding: "3rem 1rem" }}>
          <Icone nome="nevoa" tamanho={44} />
          <p className="vazio" style={{ padding: ".8rem 0 0" }}>
            {ehMestre ? "Nenhum mapa enviado ainda." : "A névoa ainda encobre os caminhos de Baróvia…"}
          </p>
        </section>
      ) : (
        <>
          <div className="mapa-toolbar">
            <div className="mapa-toolbar-grupo">
              {(ehMestre
                ? [
                    ["mover", "mover", "Mover"],
                    ["revelar", "pincel", "Revelar"],
                    ["cobrir", "borracha", "Nuvens"],
                    ["rect-revelar", "quadro", "Área +"],
                    ["rect-cobrir", "nevoa", "Área −"],
                    ["pin", "pin", "+ Alfinete"],
                    ["grupo", "grupo", "Grupo"],
                    ["ping", "ping", "Ping"],
                    ["regua", "iniciativa", "Régua"],
                  ]
                : [
                    ["mover", "mover", "Mover"],
                    ["pin", "pin", "+ Alfinete"],
                    ["regua", "iniciativa", "Régua"],
                  ]
              ).map(([id, ic, nome]) => (
                <button
                  key={id}
                  type="button"
                  className={`mapa-ferramenta ${ferramenta === id ? "ativa" : ""}`}
                  onClick={() => setFerramenta(id)}
                  aria-pressed={ferramenta === id}
                  title={nome}
                >
                  <Icone nome={ic} tamanho={15} /> <span>{nome}</span>
                </button>
              ))}
            </div>

            {ehMestre && (ferramenta === "revelar" || ferramenta === "cobrir") && (
              <div className="mapa-toolbar-grupo">
                {TAMANHOS.map((t) => (
                  <button key={t.nome} type="button" className={`chip ${raio === t.id ? "ativo" : ""}`} onClick={() => setRaio(t.id)}>
                    {t.nome}
                  </button>
                ))}
              </div>
            )}

            <div className="mapa-toolbar-grupo">
              <button type="button" className={`botao sec mini ${mostrarGrade ? "ativa" : ""}`} onClick={() => setMostrarGrade((v) => !v)}>
                Grade
              </button>
              {ehMestre && (
                <>
                  <button type="button" className="botao sec mini" onClick={alternarLiberadoAtlas} title="Liberar ou recolher no Atlas dos jogadores">
                    <Icone nome={mapaAtivo.liberado ? "aberto" : "trancado"} tamanho={14} /> {mapaAtivo.liberado ? "No Atlas" : "Liberar"}
                  </button>
                  <button type="button" className="botao sec mini" onClick={() => acaoMapa("desfazer")} title="Desfazer último traço">
                    <Icone nome="desfazer" tamanho={15} />
                  </button>
                  <button type="button" className={`botao sec mini ${verComoJogador ? "ativa" : ""}`} onClick={() => setVerComoJogador((v) => !v)} title="Ver como jogador">
                    <Icone nome={verComoJogador ? "olhoOff" : "olho"} tamanho={15} /> {verComoJogador ? "Jogador" : "Mestre"}
                  </button>
                  <button type="button" className={`botao mini ${confirmarAcao === "cobrir_tudo" ? "perigo" : "sec"}`} onClick={() => acaoMapa("cobrir_tudo")}>
                    {confirmarAcao === "cobrir_tudo" ? "Confirmar?" : "Cobrir tudo"}
                  </button>
                  <button type="button" className={`botao mini ${confirmarAcao === "revelar_tudo" ? "perigo" : "sec"}`} onClick={() => acaoMapa("revelar_tudo")}>
                    {confirmarAcao === "revelar_tudo" ? "Confirmar?" : "Revelar tudo"}
                  </button>
                </>
              )}
            </div>
          </div>

          {ferramenta === "pin" && (
            <p className="suave-min" style={{ marginBottom: ".45rem", color: "var(--ouro)" }}>
              Toque em qualquer ponto do mapa para colocar um alfinete com ícone e anotação (aparece para toda a mesa!).
            </p>
          )}

          <MapaCanvas
            key={mapaAtivo.id}
            mapa={mapaAtivo}
            ehMestre={ehMestre}
            verComoJogador={verComoJogador}
            ferramenta={ferramenta}
            raio={raio}
            mostrarGrade={mostrarGrade}
            ping={ping}
            aoFinalizarTraco={enviarTraco}
            aoPing={enviarPing}
            aoMoverGrupo={moverGrupo}
            aoAdicionarPin={(x, y) => setModalPinForm({ x, y, rotulo: "", nota: "", icone: "pin", cor: "#d8ab54", visivel: true })}
            aoClicarPin={(p) => setPinAberto(p)}
            aoMoverToken={moverToken}
          />

          {/* Lista rápida de alfinetes/anotações deste mapa */}
          {(mapaAtivo.pins || []).length > 0 && (
            <div className="pins-lista">
              {mapaAtivo.pins
                .filter((p) => (ehMestre && !verComoJogador) || p.visivel)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`pin-item pin-item-btn ${p.visivel ? "" : "oculto"}`}
                    style={{ borderColor: p.cor || undefined }}
                    onClick={() => setPinAberto(p)}
                  >
                    <span style={{ color: p.cor || "var(--ouro)", display: "inline-grid" }}>
                      <Icone nome={p.icone || "pin"} tamanho={14} />
                    </span>
                    <b>{p.rotulo}</b>
                    {p.autorNome && <small className="suave-min">· {p.autorNome}</small>}
                  </button>
                ))}
            </div>
          )}
        </>
      )}

      {/* Modal Criar / Editar Alfinete Colaborativo */}
      <Modal
        aberto={!!modalPinForm}
        titulo={modalPinForm?.id ? "Editar Alfinete" : "Novo Alfinete no Mapa"}
        aoFechar={() => setModalPinForm(null)}
        rodape={
          <>
            <button type="button" className="botao sec" onClick={() => setModalPinForm(null)}>Cancelar</button>
            <button type="button" className="botao" disabled={!modalPinForm?.rotulo?.trim()} onClick={salvarPinModal}>
              {modalPinForm?.id ? "Salvar" : "Colocar alfinete"}
            </button>
          </>
        }
      >
        {modalPinForm && (
          <div className="formulario">
            <label className="rotulo largo">
              <span>Título / Lugar</span>
              <input
                className="campo"
                autoFocus
                value={modalPinForm.rotulo}
                onChange={(e) => setModalPinForm({ ...modalPinForm, rotulo: e.target.value })}
                placeholder="Ex.: Taverna, Pista, Perigo, Ponte…"
              />
            </label>
            <label className="rotulo largo">
              <span>Anotação (opcional)</span>
              <textarea
                className="campo"
                rows={3}
                value={modalPinForm.nota}
                onChange={(e) => setModalPinForm({ ...modalPinForm, nota: e.target.value })}
                placeholder="Escreva o que o grupo descobriu ou quer lembrar aqui…"
              />
            </label>
            <div className="rotulo largo">
              <span>Ícone</span>
              <div className="pin-icones-grid">
                {ICONES_PIN.map(([ic, nome]) => (
                  <button
                    key={ic}
                    type="button"
                    className={`pin-icone-opt ${modalPinForm.icone === ic ? "ativo" : ""}`}
                    onClick={() => setModalPinForm({ ...modalPinForm, icone: ic })}
                    title={nome}
                  >
                    <Icone nome={ic} tamanho={18} />
                  </button>
                ))}
              </div>
            </div>
            <div className="rotulo largo">
              <span>Cor</span>
              <div className="linha esquerda" style={{ gap: ".45rem", marginTop: ".2rem" }}>
                {CORES_PIN.map(([nome, hex]) => (
                  <button
                    key={hex}
                    type="button"
                    title={nome}
                    onClick={() => setModalPinForm({ ...modalPinForm, cor: hex })}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      background: hex,
                      border: modalPinForm.cor === hex ? "2px solid #fff" : "1px solid transparent",
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
            </div>
            {ehMestre && (
              <label className="marcar largo">
                <input
                  type="checkbox"
                  checked={!!modalPinForm.visivel}
                  onChange={(e) => setModalPinForm({ ...modalPinForm, visivel: e.target.checked })}
                />
                Visível para os jogadores agora
              </label>
            )}
          </div>
        )}
      </Modal>

      {/* Modal Visualização do Alfinete */}
      <Modal
        aberto={!!pinAberto}
        titulo={pinAberto?.rotulo || "Alfinete"}
        aoFechar={() => setPinAberto(null)}
        rodape={
          pinAberto && podeGerirPin(pinAberto) ? (
            <>
              <button type="button" className="botao perigo" onClick={() => apagarPin(pinAberto.id)}>Apagar</button>
              {ehMestre && (
                <button type="button" className="botao sec" onClick={() => alternarVisibilidadePin(pinAberto)}>
                  {pinAberto.visivel ? "Ocultar" : "Revelar"}
                </button>
              )}
              <span className="espaco" />
              <button
                type="button"
                className="botao"
                onClick={() => {
                  const p = pinAberto;
                  setPinAberto(null);
                  setModalPinForm({ ...p });
                }}
              >
                Editar
              </button>
            </>
          ) : null
        }
      >
        {pinAberto && (
          <div>
            <div className="linha esquerda" style={{ marginTop: 0, gap: ".5rem" }}>
              <span
                className="mapa-pin-bolha"
                style={{ "--pin-cor": pinAberto.cor || "#d8ab54", position: "static" }}
              >
                <Icone nome={pinAberto.icone || "pin"} tamanho={16} />
              </span>
              <span className="suave-min">
                Marcado por <b>{pinAberto.autorNome || "Mesa"}</b>
                {ehMestre && !pinAberto.visivel ? " · Oculto dos jogadores" : ""}
              </span>
            </div>
            <p style={{ whiteSpace: "pre-wrap", marginTop: ".75rem" }}>
              {pinAberto.nota || <span className="suave">Sem anotação adicional.</span>}
            </p>
          </div>
        )}
      </Modal>

      {/* Modal de Tokens (só Mestre) */}
      <Modal aberto={modalTokens} titulo="Tokens no Mapa" aoFechar={() => setModalTokens(false)}>
        <div className="formulario">
          <label className="rotulo">
            <span>Nome</span>
            <input className="campo" value={novoToken.nome} onChange={(e) => setNovoToken({ ...novoToken, nome: e.target.value })} placeholder="Ex.: Paladino, Lobo" />
          </label>
          <label className="rotulo">
            <span>Sigla (até 3 letras)</span>
            <input className="campo" maxLength={3} value={novoToken.sigla} onChange={(e) => setNovoToken({ ...novoToken, sigla: e.target.value.toUpperCase() })} placeholder="PAL" />
          </label>
          <div className="rotulo largo">
            <span>Cor</span>
            <div className="linha esquerda" style={{ gap: ".4rem", marginTop: ".2rem" }}>
              {CORES_TOKEN.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNovoToken({ ...novoToken, cor: c })}
                  style={{ width: 28, height: 28, borderRadius: "50%", background: c, border: novoToken.cor === c ? "2px solid #fff" : "1px solid transparent", cursor: "pointer" }}
                />
              ))}
            </div>
          </div>
          <label className="marcar largo">
            <input type="checkbox" checked={novoToken.visivel} onChange={(e) => setNovoToken({ ...novoToken, visivel: e.target.checked })} />
            Visível para os jogadores agora
          </label>
          <div className="largo">
            <button type="button" className="botao" onClick={adicionarToken}>+ Colocar no mapa</button>
          </div>
        </div>
        {(mapaAtivo?.tokens || []).length > 0 && (
          <div className="pins-lista" style={{ marginTop: "1rem" }}>
            {mapaAtivo.tokens.map((t) => (
              <span key={t.id} className={`pin-item ${t.visivel ? "" : "oculto"}`}>
                <span style={{ width: 12, height: 12, borderRadius: "50%", background: t.cor, display: "inline-block" }} />
                <b>{t.nome}</b>
                <button type="button" className="hud-btn-icon" style={{ minWidth: 26, minHeight: 26 }} onClick={() => salvarTokens(mapaAtivo.tokens.map((x) => (x.id === t.id ? { ...x, visivel: !x.visivel } : x)))}>
                  <Icone nome={t.visivel ? "olho" : "olhoOff"} tamanho={13} />
                </button>
                <button type="button" className="hud-btn-icon" style={{ minWidth: 26, minHeight: 26 }} onClick={() => salvarTokens(mapaAtivo.tokens.filter((x) => x.id !== t.id))}>
                  <Icone nome="fechar" tamanho={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </Modal>

      {/* Modal Enviar Novo Mapa (só Mestre) */}
      <Modal aberto={modalNovo} titulo="Enviar Novo Mapa" aoFechar={() => setModalNovo(false)}>
        <div className="formulario">
          <label className="rotulo largo">
            <span>Nome do mapa</span>
            <input className="campo" value={novoNome} onChange={(e) => setNovoNome(e.target.value)} placeholder="Ex.: Mapa da Cidade" />
          </label>
          <label className="rotulo largo">
            <span>Categoria</span>
            <select className="campo" value={novaCat} onChange={(e) => setNovaCat(e.target.value)}>
              {CATEGORIAS.filter((c) => c !== "Todas").map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="rotulo largo">
            <span>Imagem (JPG, PNG ou WEBP)</span>
            <input type="file" accept="image/*" disabled={enviando} onChange={subirNovoMapa} />
            {enviando && <small className="suave-min">Enviando…</small>}
          </label>
        </div>
      </Modal>
    </main>
  );
}
