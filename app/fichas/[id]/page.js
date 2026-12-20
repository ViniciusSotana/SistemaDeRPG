"use client";
// Ficha do Personagem 2.0 — Mobile-first, tela 100% limpa (só HUD de combate + 5 abas).
// Autosave via PATCH por diff (sujosRef) evita sobrescrever PV alterado pelo Mestre.
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import CabecalhoCombate from "../../../components/ficha/CabecalhoCombate";
import AbasFicha from "../../../components/ficha/AbasFicha";
import AbaCombate from "../../../components/ficha/AbaCombate";
import AbaAtributos from "../../../components/ficha/AbaAtributos";
import AbaMagias from "../../../components/ficha/AbaMagias";
import AbaMochila from "../../../components/ficha/AbaMochila";
import AbaPerfil from "../../../components/ficha/AbaPerfil";
import SheetVida from "../../../components/ficha/SheetVida";
import SheetRolagem from "../../../components/ficha/SheetRolagem";
import SheetDadoFisico from "../../../components/ficha/SheetDadoFisico";
import OverlayStatus from "../../../components/ficha/OverlayStatus";
import Modal from "../../../components/Modal";
import { api, modificador, useAtraso, useEventos, useJogadores, useSessao } from "../../../lib/cliente";
import { efeitosNaRolagem, normalizarFicha } from "../../../lib/dnd";
import { dobrarDados, rolarExpressao } from "../../../lib/dados";
import { TEMAS, aplicarTema } from "../../../lib/temas";

export default function FichaPagina() {
  const { id } = useParams();
  const router = useRouter();
  const sessao = useSessao();
  const jogadores = useJogadores();

  const [f, setF] = useState(null);
  const [aba, setAba] = useState("combate");
  const [erro, setErro] = useState("");
  const [salvoEstado, setSalvoEstado] = useState("ok"); // ok | salvando | erro
  const [modoRolagem, setModoRolagem] = useState("normal");
  const [usarInsp, setUsarInsp] = useState(false);
  const [rolagem, setRolagem] = useState(null);
  const [sheetVida, setSheetVida] = useState(false);
  const [alertaConc, setAlertaConc] = useState(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [toast, setToast] = useState("");
  const [somAtivo, setSomAtivo] = useState(false);
  const [combateAtivo, setCombateAtivo] = useState(false);
  const [modoDados, setModoDados] = useState("fisico");
  const [entradaFisica, setEntradaFisica] = useState(null);

  const sujosRef = useRef({});
  const timerToast = useRef(null);

  useEffect(() => () => clearTimeout(timerToast.current), []);

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem("mesa-modo-dados");
      if (salvo === "digital" || salvo === "fisico") setModoDados(salvo);
    } catch {}
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem("mesa-modo-dados", modoDados); } catch {}
  }, [modoDados]);

  useEffect(() => {
    const onSom = (e) => setSomAtivo(!!e.detail?.tocando);
    window.addEventListener("mesa-som-status", onSom);
    return () => window.removeEventListener("mesa-som-status", onSom);
  }, []);

  const mostrarToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(timerToast.current);
    timerToast.current = setTimeout(() => setToast(""), 3500);
  }, []);

  const carregar = useCallback(async () => {
    try {
      const dados = await api(`/api/dados/fichas/${id}`);
      const norm = normalizarFicha(dados);
      setF((atual) => {
        if (!atual) return norm;
        // Preserva apenas campos com edição local pendente (ainda não enviada).
        const pend = sujosRef.current;
        if (!Object.keys(pend).length) return norm;
        return { ...norm, ...pend };
      });
      setErro("");
    } catch (e) {
      setErro(e.message);
    }
  }, [id]);

  useEffect(() => {
    if (!sessao) return;
    carregar();
    api("/api/iniciativa?visao=jogador").then((d) => setCombateAtivo(!!(d.ativo || d.estadoProtegido))).catch(() => setCombateAtivo(false));
  }, [sessao, carregar]);

  useEventos((ev) => {
    if (ev.colecao === "fichas" || ev.tipo === "reconectado") carregar();
    if (ev.colecao === "iniciativa" || ev.tipo === "turno" || ev.tipo === "reconectado") {
      api("/api/iniciativa?visao=jogador").then((d) => setCombateAtivo(!!(d.ativo || d.estadoProtegido))).catch(() => setCombateAtivo(false));
    }
  }, !!sessao);

  const enviarPatch = useAtraso(async () => {
    const patch = { ...sujosRef.current };
    sujosRef.current = {};
    if (!Object.keys(patch).length) return;
    setSalvoEstado("salvando");
    try {
      await api(`/api/dados/fichas/${id}`, "PATCH", patch);
      setSalvoEstado("ok");
    } catch (e) {
      // Devolve as chaves para retry na próxima alteração
      sujosRef.current = { ...patch, ...sujosRef.current };
      setSalvoEstado("erro");
      setErro(e.message);
    }
  }, 500);

  const salvarVarios = useCallback((mudancas) => {
    if (!f?._podeEditar) return false;
    const controladosNoCombate = ["pvAtual", "pvTemp", "pvMax", "mortes", "condicoes", "exaustao", "concentracao", "dvAtuais", "curaMaosGastos"];
    const solicitarAoMestre = !sessao?.mestre && combateAtivo;
    const bloqueados = solicitarAoMestre
      ? Object.fromEntries(Object.entries(mudancas).filter(([k]) => controladosNoCombate.includes(k)))
      : {};
    const diretos = Object.fromEntries(Object.entries(mudancas).filter(([k]) => !Object.hasOwn(bloqueados, k)));

    if (Object.keys(diretos).length) {
      setF((atual) => ({ ...atual, ...diretos }));
      sujosRef.current = { ...sujosRef.current, ...diretos };
      setSalvoEstado("salvando");
      enviarPatch();
    }

    if (Object.keys(bloqueados).length) {
      api("/api/solicitacoes", "POST", { fichaId: id, alteracoes: bloqueados })
        .then(() => mostrarToast("Solicitação enviada ao mestre. O estado será atualizado após a confirmação."))
        .catch((e) => mostrarToast(`Não foi possível solicitar: ${e.message}`));
      return false;
    }
    return true;
  }, [f?._podeEditar, sessao?.mestre, combateAtivo, enviarPatch, id, mostrarToast]);

  const alterar = useCallback((campo, valor) => {
    salvarVarios({ [campo]: valor });
  }, [salvarVarios]);

  async function publicarRolagem(payload) {
    try {
      await api("/api/rolagens", "POST", { ...payload, autorNome: f?.nome || sessao?.nome });
    } catch {}
  }

  function finalizarD20(titulo, bonus, modoFinal, avisos, danoFormula, tipo, extra, res, consomeInsp = false) {
    if (consomeInsp) {
      alterar("inspiracao", false);
      setUsarInsp(false);
    }
    extra?.aoResultado?.(res);
    setRolagem({
      titulo,
      total: res.total,
      detalhe: res.detalhe,
      critico: res.critico,
      desastre: res.desastre,
      modo: modoFinal,
      avisos,
      danoFormula,
      tipo,
      iniciativaValor: tipo === "iniciativa" ? res.total : undefined,
      concentracaoCd: extra?.concentracaoCd,
    });
    publicarRolagem({
      expressao: res.expressao,
      modo: modoFinal,
      rotulo: titulo,
      dados: res.dados,
      mod: res.mod,
      total: res.total,
      detalhe: res.detalhe,
      critico: res.critico,
      desastre: res.desastre,
    });
    return res;
  }

  function rolarD20(titulo, bonus = 0, tipo = "teste", atr = null, danoFormula = null, extra = {}) {
    const ef = efeitosNaRolagem(f.condicoes || [], f.exaustao || 0, tipo, atr);
    let temVant = ef.vantagem.length > 0 || modoRolagem === "vantagem" || usarInsp;
    let temDesv = ef.desvantagem.length > 0 || modoRolagem === "desvantagem";
    if (temVant && temDesv) { temVant = false; temDesv = false; }
    const modoFinal = temVant ? "vantagem" : temDesv ? "desvantagem" : "normal";
    const b = Number(bonus) || 0;
    const avisos = [...ef.avisos];
    if (ef.falha.length) avisos.unshift(`Falha automática por: ${ef.falha.join(", ")}`);
    const consomeInsp = !!(usarInsp && f.inspiracao);

    if (modoDados === "fisico") {
      setEntradaFisica({
        id: `${Date.now()}-${Math.random()}`,
        tipo: "d20",
        titulo,
        bonus: b,
        modo: modoFinal,
        avisos,
        danoFormula,
        tipoRolagem: tipo,
        extra,
        consomeInsp,
      });
      return null;
    }

    const expr = `1d20${b > 0 ? `+${b}` : b < 0 ? b : ""}`;
    const res = rolarExpressao(expr, { modo: modoFinal });
    if (modoRolagem !== "normal") setModoRolagem("normal");
    return finalizarD20(titulo, b, modoFinal, avisos, danoFormula, tipo, extra, res, consomeInsp);
  }

  function finalizarDano(titulo, formula, critico, res) {
    setRolagem({
      titulo: critico ? `CRÍTICO — ${titulo}` : `Dano — ${titulo}`,
      total: res.total,
      detalhe: res.detalhe,
      critico,
      desastre: false,
      modo: critico ? "critico" : "normal",
    });
    publicarRolagem({
      expressao: res.expressao || formula,
      modo: "normal",
      rotulo: critico ? `Dano Crítico (${titulo})` : `Dano (${titulo})`,
      dados: res.dados || [],
      mod: res.mod ?? 0,
      total: res.total,
      detalhe: res.detalhe,
      critico,
      desastre: false,
    });
  }

  function rolarDano(titulo, formula, critico = false) {
    const formulaEfetiva = critico ? dobrarDados(formula) : formula;
    if (modoDados === "fisico") {
      setEntradaFisica({
        id: `${Date.now()}-${Math.random()}`,
        tipo: "dano",
        titulo: critico ? `Dano crítico — ${titulo}` : `Dano — ${titulo}`,
        formula: formulaEfetiva,
        formulaOriginal: formula,
        critico,
      });
      return;
    }
    const res = rolarExpressao(formula, { critico });
    finalizarDano(titulo, res.expressao, critico, { ...res, detalhe: `${res.expressao}: ${res.detalhe}` });
  }

  function confirmarEntradaFisica(valores) {
    const entrada = entradaFisica;
    if (!entrada) return;
    setEntradaFisica(null);
    if (entrada.tipo === "dano") {
      const res = {
        expressao: entrada.formula,
        dados: [],
        mod: 0,
        total: Number(valores.total) || 0,
        detalhe: `${entrada.formula} (dados físicos) = ${Number(valores.total) || 0}`,
      };
      finalizarDano(entrada.titulo, entrada.formula, entrada.critico, res);
      return;
    }

    const dados = entrada.modo === "normal" ? [valores.primeiro] : [valores.primeiro, valores.segundo];
    const escolhido = entrada.modo === "vantagem"
      ? Math.max(...dados)
      : entrada.modo === "desvantagem" ? Math.min(...dados) : valores.primeiro;
    const bonus = Number(entrada.bonus) || 0;
    const res = {
      expressao: `1d20${bonus > 0 ? `+${bonus}` : bonus < 0 ? bonus : ""}`,
      modo: entrada.modo,
      critico: escolhido === 20,
      desastre: escolhido === 1,
      dados,
      escolhido,
      mod: bonus,
      total: escolhido + bonus,
      detalhe: entrada.modo === "normal"
        ? `[${escolhido}] ${bonus >= 0 ? "+" : ""}${bonus} = ${escolhido + bonus}`
        : `[${dados.join(", ")}] → ${escolhido} ${bonus >= 0 ? "+" : ""}${bonus} = ${escolhido + bonus}`,
    };
    if (modoRolagem !== "normal") setModoRolagem("normal");
    finalizarD20(
      entrada.titulo,
      bonus,
      entrada.modo,
      entrada.avisos || [],
      entrada.danoFormula,
      entrada.tipoRolagem,
      entrada.extra || {},
      res,
      entrada.consomeInsp,
    );
  }

  function rolarIniciativa() {
    const bonus = modificador(f.atributos?.des) + (Number(f.iniciativaBonus) || 0);
    rolarD20("Iniciativa", bonus, "iniciativa", "des");
  }

  async function enviarIniciativa(valor) {
    try {
      const bonus = modificador(f.atributos?.des) + (Number(f.iniciativaBonus) || 0);
      await api("/api/iniciativa", "POST", { fichaId: f.id, iniciativa: valor, bonus });
      mostrarToast(`Iniciativa ${valor} enviada para o combate!`);
      setRolagem(null);
    } catch (e) {
      mostrarToast(`Erro: ${e.message}`);
    }
  }

  function aplicarVida(tipo, n) {
    const aguardaMestre = !sessao?.mestre && combateAtivo;
    const pvMax = Math.max(1, Number(f.pvMax) || 1);
    const pvAntes = Math.max(0, Number(f.pvAtual) || 0);
    const tempAntes = Math.max(0, Number(f.pvTemp) || 0);

    if (tipo === "dano") {
      const absorvido = Math.min(tempAntes, n);
      const pvTemp = tempAntes - absorvido;
      const pvAtual = Math.max(0, pvAntes - (n - absorvido));
      salvarVarios({ pvAtual, pvTemp });
      if (aguardaMestre) return;
      mostrarToast(`−${n} PV (${pvAtual}/${pvMax}${pvTemp > 0 ? ` +${pvTemp}` : ""})`);
      if (f.concentracao) {
        setAlertaConc({ magia: f.concentracao, dano: n, cd: Math.max(10, Math.floor(n / 2)) });
      }
      if (pvAntes > 0 && pvAtual === 0) {
        api("/api/anuncio", "POST", {
          tipo: "queda",
          titulo: `${f.nome} caiu!`,
          mensagem: "0 pontos de vida — testes contra a morte começaram.",
        }).catch(() => {});
      }
    } else if (tipo === "cura") {
      const pvAtual = Math.min(pvMax, pvAntes + n);
      const mud = { pvAtual };
      if (pvAntes === 0 && pvAtual > 0) mud.mortes = { sucessos: 0, falhas: 0 };
      salvarVarios(mud);
      if (aguardaMestre) return;
      mostrarToast(`+${n} PV (${pvAtual}/${pvMax})${pvAntes === 0 && pvAtual > 0 ? " · mortes zeradas" : ""}`);
    } else if (tipo === "temp") {
      const pvTemp = Math.max(tempAntes, n);
      alterar("pvTemp", pvTemp);
      if (aguardaMestre) return;
      mostrarToast(`PV temporários: ${pvTemp}`);
    }
  }

  function testarConcentracao(cd) {
    const modCon = modificador(f.atributos?.con) + (f.resistencias?.con ? (2 + Math.floor((Math.max(1, Number(f.nivel) || 1) - 1) / 4)) : 0);
    const aoResultado = (res) => {
      if (res.total >= cd) {
        mostrarToast(`Manteve concentração! (${res.total} vs CD ${cd})`);
        setAlertaConc(null);
      }
    };
    rolarD20(`Concentração (${f.concentracao})`, modCon, "resistencia", "con", null, { concentracaoCd: cd, aoResultado });
  }

  function rolarMorte() {
    const aoResultado = (res) => {
      const nat = res.escolhido ?? res.dados?.[0] ?? 10;
      const m = { ...(f.mortes || { sucessos: 0, falhas: 0 }) };
      if (nat === 20) {
        salvarVarios({ pvAtual: 1, mortes: { sucessos: 0, falhas: 0 } });
        mostrarToast("20 natural! Você acordou com 1 PV!");
      } else if (nat === 1) {
        m.falhas = Math.min(3, (Number(m.falhas) || 0) + 2);
        alterar("mortes", m);
        mostrarToast("1 natural! +2 falhas contra a morte.");
      } else if (nat >= 10) {
        m.sucessos = Math.min(3, (Number(m.sucessos) || 0) + 1);
        alterar("mortes", m);
        mostrarToast(`Sucesso (${m.sucessos}/3).`);
      } else {
        m.falhas = Math.min(3, (Number(m.falhas) || 0) + 1);
        alterar("mortes", m);
        mostrarToast(`Falha (${m.falhas}/3).`);
      }
    };
    rolarD20("Teste contra a Morte", 0, "resistencia", null, null, { aoResultado });
  }

  async function apagarFicha() {
    try {
      await api(`/api/dados/fichas/${id}`, "DELETE");
      router.replace("/fichas");
    } catch (e) {
      setErro(e.message);
    }
  }

  if (!sessao || (!f && !erro)) {
    return (
      <main className="ficha-app">
        <div className="ficha-loading"><div className="skeleton" style={{ height: 110 }} /><div className="skeleton" style={{ height: 220 }} /></div>
      </main>
    );
  }
  if (erro && !f) {
    return <main className="centro"><p className="erro">{erro}</p></main>;
  }

  const podeEditar = !!f._podeEditar;
  const emZero = f.pvAtual !== "" && f.pvAtual != null && Number(f.pvAtual) <= 0;
  const qtdMagias = new Set([...(f.magiasConhecidas || []), ...(f.magiasPreparadas || [])]).size;

  return (
    <div className="ficha-app">
      <CabecalhoCombate
        f={f}
        podeEditar={podeEditar}
        salvoEstado={salvoEstado}
        aoAbrirVida={() => (podeEditar ? setSheetVida(true) : setAba("combate"))}
        aoRolarIniciativa={rolarIniciativa}
        aoAbrirCondicoes={() => setAba("combate")}
        aoAbrirMenu={() => setMenuAberto(true)}
        aoLimparConc={() => alterar("concentracao", "")}
        modoDados={modoDados}
        aoAlternarModoDados={() => setModoDados((m) => m === "fisico" ? "digital" : "fisico")}
      />

      {sessao.mestre && (
        <OverlayStatus
          f={f}
          podeEditar={podeEditar}
          ehMestre
          aoRolarMorte={rolarMorte}
          aoAlterarMortes={(m) => alterar("mortes", m)}
        />
      )}

      <main className="ficha-corpo">
        {toast && <div className="ficha-toast" role="status">{toast}</div>}
        {erro && <p className="erro" style={{ marginBottom: ".6rem" }}>{erro}</p>}

        {aba === "combate" && (
          <AbaCombate
            f={f}
            podeEditar={podeEditar}
            ehMestre={sessao.mestre}
            modoRolagem={modoRolagem}
            aoMudarModo={setModoRolagem}
            usarInsp={usarInsp}
            aoAlternarUsarInsp={() => setUsarInsp((v) => !v)}
            alertaConc={alertaConc}
            aoTestarConc={testarConcentracao}
            aoFecharConc={() => setAlertaConc(null)}
            aoRolarD20={rolarD20}
            aoRolarDano={rolarDano}
            aoRolarMorte={rolarMorte}
            aoAlterar={alterar}
            aoSalvarVarios={salvarVarios}
            combateAtivo={combateAtivo}
          />
        )}

        {aba === "atributos" && (
          <AbaAtributos
            f={f}
            podeEditar={podeEditar}
            modoRolagem={modoRolagem}
            aoMudarModo={setModoRolagem}
            usarInsp={usarInsp}
            aoAlternarUsarInsp={() => setUsarInsp((v) => !v)}
            aoAlternarInspiracao={() => alterar("inspiracao", !f.inspiracao)}
            aoRolarD20={rolarD20}
            aoAlterar={alterar}
          />
        )}

        {aba === "magias" && (
          <AbaMagias
            f={f}
            podeEditar={podeEditar}
            aoAlterar={alterar}
            aoSalvarVarios={salvarVarios}
            aoRolarD20={rolarD20}
            aoAviso={mostrarToast}
          />
        )}

        {aba === "mochila" && (
          <AbaMochila
            f={f}
            podeEditar={podeEditar}
            aoAlterar={alterar}
            aoSalvarVarios={salvarVarios}
            aoAviso={mostrarToast}
          />
        )}

        {aba === "perfil" && (
          <AbaPerfil
            f={f}
            podeEditar={podeEditar}
            ehMestre={sessao.mestre}
            jogadores={jogadores}
            aoAlterar={alterar}
            aoApagar={apagarFicha}
          />
        )}
      </main>

      <AbasFicha aba={aba} aoMudar={setAba} alertaMorte={emZero} qtdMagias={qtdMagias} />

      <SheetVida aberto={sheetVida} f={f} aoFechar={() => setSheetVida(false)} aoAplicar={aplicarVida} />
      <SheetDadoFisico entrada={entradaFisica} aoFechar={() => setEntradaFisica(null)} aoConfirmar={confirmarEntradaFisica} />

      <SheetRolagem
        rolagem={rolagem}
        aoFechar={() => setRolagem(null)}
        aoRolarDano={rolarDano}
        aoEnviarIniciativa={enviarIniciativa}
        aoPerderConc={() => { alterar("concentracao", ""); setAlertaConc(null); setRolagem(null); }}
      />

      <Modal aberto={menuAberto} titulo="Opções da Ficha" aoFechar={() => setMenuAberto(false)}>
        <p className="suave-min" style={{ marginBottom: ".6rem" }}>Tema visual</p>
        <div className="chips">
          {TEMAS.map((t) => (
            <button key={t.id} type="button" className="chip" onClick={() => { aplicarTema(t.id); setMenuAberto(false); }}>
              {t.nome}
            </button>
          ))}
        </div>
        <div className="linha esquerda" style={{ marginTop: "1rem" }}>
          <button type="button" className="botao sec" onClick={() => { setMenuAberto(false); router.push("/fichas"); }}>← Todas as fichas</button>
          <button type="button" className="botao sec" onClick={() => { setMenuAberto(false); router.push("/"); }}>Início</button>
        </div>
      </Modal>
    </div>
  );
}
