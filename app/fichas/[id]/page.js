"use client";
// Ficha de personagem de D&D 5e.
// O dono (ou o mestre) edita e tudo é salvo sozinho. Os outros veem em modo leitura.
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Topo from "../../../components/Topo";
import ImagemCampo from "../../../components/ImagemCampo";
import MagiasDaFicha from "../../../components/MagiasDaFicha";
import Dado from "../../../components/Dado";
import { api, bonusProficiencia, comSinal, modificador, rolar, useAtraso, useEventos, useJogadores, useSessao } from "../../../lib/cliente";
import { ATRIBUTOS, CLASSES, CONDICOES, EXAUSTAO, MOEDAS, PERICIAS, efeitosNaRolagem, espacosPorClasse } from "../../../lib/dnd";

// Altera um valor dentro do objeto usando um "caminho", ex.: "atributos.for".
function comValor(obj, caminho, valor) {
  const copia = structuredClone(obj);
  const partes = caminho.split(".");
  let alvo = copia;
  for (const p of partes.slice(0, -1)) alvo = alvo[p] = alvo[p] ?? {};
  alvo[partes.at(-1)] = valor;
  return copia;
}

export default function FichaPagina() {
  const { id } = useParams();
  const sessao = useSessao();
  const jogadores = useJogadores();
  const router = useRouter();
  const [f, setF] = useState(null);
  const [erro, setErro] = useState("");
  const [status, setStatus] = useState("");
  const [rolagem, setRolagem] = useState(null);
  const [ajustePv, setAjustePv] = useState("");
  const [msgDv, setMsgDv] = useState("");
  const [msgDescanso, setMsgDescanso] = useState("");
  const [msgConc, setMsgConc] = useState("");
  const [novaHab, setNovaHab] = useState({ nome: "", max: 1, recarga: "longo" });
  const [confirmando, setConfirmando] = useState(false);

  const editavel = !!f?._podeEditar;

  // Contadores de edição: "editadas" sobe a cada mudança; "salvas" acompanha o que já foi gravado.
  // Enquanto houver edição não salva, não trocamos a ficha pela versão do servidor (para não perder o que foi digitado).
  const editadas = useRef(0);
  const salvas = useRef(0);
  const carregar = useCallback(() =>
    api(`/api/dados/fichas/${id}`)
      .then((d) => { if (salvas.current === editadas.current) setF(d); })
      .catch((e) => setErro(e.message)), [id]);

  useEffect(() => { if (sessao) carregar(); }, [sessao, carregar]);

  // Tempo real: se outra pessoa mudar a ficha (ex.: o mestre aplicou dano no combate), atualiza na hora.
  useEventos((ev) => {
    if (ev.colecao === "fichas" || ev.tipo === "reconectado") carregar();
  }, !!sessao);

  const salvarDepois = useAtraso(async (ficha) => {
    const versao = editadas.current;
    try {
      const { _podeEditar, ...corpo } = ficha;
      await api(`/api/dados/fichas/${id}`, "PUT", corpo);
      salvas.current = Math.max(salvas.current, versao);
      setStatus("Salvo ✓");
      // Nada novo foi digitado enquanto salvava? Então busca a versão do servidor
      // (ela pode ter mudanças do mestre, como condições).
      if (salvas.current === editadas.current) carregar();
    } catch (e) {
      setStatus("Erro ao salvar: " + e.message);
    }
  }, 700);

  function set(caminho, valor) {
    if (!editavel) return;
    const nova = comValor(f, caminho, valor);
    editadas.current++;
    setF(nova);
    setStatus("Salvando…");
    salvarDepois(nova);
  }

  if (erro) return <main className="centro"><p className="erro">{erro}</p></main>;
  if (!sessao || !f) return <main className="centro"><p className="suave">Carregando…</p></main>;

  const prof = bonusProficiencia(f.nivel);
  const mod = (atr) => modificador(f.atributos?.[atr]);
  const bonusPericia = (p) => mod(p.atr) + prof * (Number(f.pericias?.[p.id]) || 0);
  const bonusResist = (atr) => mod(atr) + (f.resistencias?.[atr] ? prof : 0);
  const percepcaoPassiva = 10 + bonusPericia(PERICIAS.find((p) => p.id === "percepcao"));

  // Rola o d20 levando em conta as condições da ficha (vantagem, desvantagem ou falha automática).
  // tipo: "teste", "ataque" ou "resistencia"; atr: atributo da resistência ("for", "des"…).
  function rolarD20(nome, bonus, tipo = "teste", atr) {
    const ef = efeitosNaRolagem(f.condicoes, f.exaustao, tipo, atr);
    if (ef.falha.length) return setRolagem({ chave: Date.now(), nome, falhaAuto: true, motivos: ef.falha, avisos: ef.avisos });
    // Vantagem e desvantagem juntas se anulam (regra do Livro do Jogador).
    const modo = ef.vantagem.length && !ef.desvantagem.length ? "vantagem" : ef.desvantagem.length && !ef.vantagem.length ? "desvantagem" : "normal";
    const a = rolar(20), b = rolar(20);
    const d = modo === "vantagem" ? Math.max(a, b) : modo === "desvantagem" ? Math.min(a, b) : a;
    const motivos = modo === "vantagem" ? ef.vantagem : modo === "desvantagem" ? ef.desvantagem : [];
    const anuladas = ef.vantagem.length && ef.desvantagem.length
      ? [`Vantagem (${ef.vantagem.join(", ")}) e desvantagem (${ef.desvantagem.join(", ")}) se anulam`] : [];
    setRolagem({ chave: Date.now(), nome, d, dados: modo === "normal" ? [a] : [a, b], bonus, total: d + bonus, modo, motivos, avisos: [...anuladas, ...ef.avisos] });
  }


  // ----- Dados de Vida -----
  // Fichas antigas só tinham o texto "1d8": o tipo vem dele e o total vem do nível.
  const dvTipo = [6, 8, 10, 12].includes(Number(f.dvTipo)) ? Number(f.dvTipo)
    : ([6, 8, 10, 12].includes(Number((String(f.dadosVida || "").match(/d(\d+)/) || [])[1])) ? Number(String(f.dadosVida).match(/d(\d+)/)[1]) : 8);
  const dvTotal = Math.max(0, Number.isFinite(Number(f.dvTotal)) && f.dvTotal !== "" && f.dvTotal != null ? Number(f.dvTotal) : Number(f.nivel) || 1);
  const dvAtuais = Math.min(dvTotal, Math.max(0, f.dvAtuais != null && f.dvAtuais !== "" ? Number(f.dvAtuais) : dvTotal));

  // Grava vários campos de uma vez (uma única edição, um único salvamento).
  function gravarVarios(pares) {
    if (!editavel) return;
    let nova = f;
    for (const [caminho, valor] of Object.entries(pares)) nova = comValor(nova, caminho, valor);
    editadas.current++;
    setF(nova);
    setStatus("Salvando…");
    salvarDepois(nova);
  }
  const baseDv = (extra) => ({ dvTipo, dvTotal, dvAtuais, ...extra });

  function mudarDv(delta) {
    const novo = Math.min(dvTotal, Math.max(0, dvAtuais + delta));
    if (novo === dvAtuais) return;
    setMsgDv("");
    gravarVarios(baseDv({ dvAtuais: novo }));
  }
  function mudarTotalDv(valor) {
    const total = Math.max(0, Math.floor(Number(valor) || 0));
    gravarVarios(baseDv({ dvTotal: total, dvAtuais: Math.min(dvAtuais, total), dadosVida: `${total}d${dvTipo}` }));
  }
  function mudarTipoDv(tipo) {
    gravarVarios(baseDv({ dvTipo: Number(tipo), dadosVida: `${dvTotal}d${tipo}` }));
  }
  // Gasta 1 dado num descanso curto: rola o dado + mod. de Constituição e cura.
  function gastarDvERolar() {
    if (dvAtuais <= 0) return;
    const d = rolar(dvTipo);
    const cura = Math.max(0, d + mod("con"));
    const pvMax = Number(f.pvMax) || 0;
    const antes = Number(f.pvAtual) || 0;
    const depois = pvMax ? Math.min(pvMax, antes + cura) : antes + cura;
    setMsgDv(`d${dvTipo}: ${d} ${comSinal(mod("con"))} (Con) = ${cura} PV curados${depois - antes < cura ? ` (${depois - antes} couberam)` : ""}`);
    gravarVarios(baseDv({ dvAtuais: dvAtuais - 1, pvAtual: depois }));
  }

  const condicoesAtivas = CONDICOES.filter((c) => (f.condicoes || []).includes(c.id));
  const nivelExaustao = Number(f.exaustao) || 0;
  function alternarCondicao(id) {
    const atual = f.condicoes || [];
    set("condicoes", atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]);
  }


  // ----- Espaços de magia, habilidades e descansos -----
  const espacos = f.espacos || {};
  const circulos = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const maxEsp = (c) => Math.max(0, Number(espacos[c]?.max) || 0);
  const usadosEsp = (c) => Math.min(maxEsp(c), Math.max(0, Number(espacos[c]?.usados) || 0));
  const temEspacos = circulos.some((c) => maxEsp(c) > 0);
  const tabelaClasse = espacosPorClasse(f.classe, f.nivel);
  const ehBruxo = /bruxo/i.test(f.classe || "");
  const habilidades = f.habilidades || [];

  function usarEspaco(c, i) {
    // Tocar num espaço cheio gasta aquele espaço; tocar num gasto devolve.
    const livre = maxEsp(c) - usadosEsp(c);
    const novo = i < livre ? usadosEsp(c) + 1 : Math.max(0, usadosEsp(c) - 1);
    setMsgDescanso("");
    gravarVarios({ [`espacos.${c}`]: { max: maxEsp(c), usados: Math.min(maxEsp(c), novo) } });
  }
  function editarMaxEspaco(c, valor) {
    const max = Math.max(0, Math.min(9, Math.floor(Number(valor) || 0)));
    gravarVarios({ [`espacos.${c}`]: { max, usados: Math.min(usadosEsp(c), max) } });
  }
  function preencherEspacos() {
    if (!tabelaClasse) return setMsgDescanso("Essa classe não tem espaços de magia na tabela. Preencha à mão.");
    const novo = {};
    for (const c of circulos) novo[c] = { max: tabelaClasse.max[c] || 0, usados: Math.min(usadosEsp(c), tabelaClasse.max[c] || 0) };
    setMsgDescanso(`Espaços preenchidos para ${f.classe} nível ${f.nivel}. Subclasses conjuradoras (Cavaleiro Místico, Trapaceiro Arcano) devem ser ajustadas à mão.`);
    gravarVarios({ espacos: novo });
  }
  function usarHabilidade(i, delta) {
    const lista = habilidades.map((h, k) => k !== i ? h : { ...h, usados: Math.min(Number(h.max) || 0, Math.max(0, (Number(h.usados) || 0) + delta)) });
    gravarVarios({ habilidades: lista });
  }
  function adicionarHabilidade() {
    if (!novaHab.nome.trim()) return;
    const h = { id: Math.random().toString(36).slice(2, 8), nome: novaHab.nome.trim(), max: Math.max(1, Number(novaHab.max) || 1), usados: 0, recarga: novaHab.recarga };
    gravarVarios({ habilidades: [...habilidades, h] });
    setNovaHab({ nome: "", max: 1, recarga: novaHab.recarga });
  }
  function removerHabilidade(i) { gravarVarios({ habilidades: habilidades.filter((_, k) => k !== i) }); }

  function descansoCurto() {
    const pares = {};
    const feitos = [];
    if (ehBruxo) {
      let algum = false;
      for (const c of circulos) if (usadosEsp(c) > 0) { pares[`espacos.${c}`] = { max: maxEsp(c), usados: 0 }; algum = true; }
      if (algum) feitos.push("espaços de pacto recuperados");
    }
    const hab = habilidades.map((h) => h.recarga === "curto" ? { ...h, usados: 0 } : h);
    if (habilidades.some((h) => h.recarga === "curto" && h.usados > 0)) { pares.habilidades = hab; feitos.push("habilidades de descanso curto recarregadas"); }
    setMsgDescanso(`Descanso curto: ${feitos.length ? feitos.join(", ") : "nada para recuperar"}.`);
    if (Object.keys(pares).length) gravarVarios(pares);
  }
  // Na nossa mesa os descansos só recuperam magias (e usos de habilidades).
  // PV só voltam por magias de cura e dados de vida, então nenhum descanso mexe neles.
  function descansoLongo() {
    const pares = {};
    let gastos = 0;
    for (const c of circulos) if (usadosEsp(c) > 0) { pares[`espacos.${c}`] = { max: maxEsp(c), usados: 0 }; gastos += usadosEsp(c); }
    const usosGastos = habilidades.reduce((t, h) => t + (Number(h.usados) || 0), 0);
    if (habilidades.length) pares.habilidades = habilidades.map((h) => ({ ...h, usados: 0 }));
    setMsgDescanso(gastos || usosGastos
      ? `Descanso longo: ${gastos} espaço(s) de magia${usosGastos ? ` e ${usosGastos} uso(s) de habilidade` : ""} recuperados.`
      : "Descanso longo: nada para recuperar.");
    if (Object.keys(pares).length) gravarVarios(pares);
  }

  function aplicarPv(sinal) {
    const n = Math.abs(Number(ajustePv) || 0);
    if (!n) return;
    let atual = Number(f.pvAtual) || 0;
    let temp = Number(f.pvTemp) || 0;
    if (sinal < 0) {
      // Dano: primeiro sai dos PV temporários.
      if (f.concentracao) setMsgConc(`Dano ${n}: teste de Constituição CD ${Math.max(10, Math.floor(n / 2))} para manter a concentração.`);
      const doTemp = Math.min(temp, n);
      temp -= doTemp;
      atual = Math.max(0, atual - (n - doTemp));
    } else {
      atual = Math.min(Number(f.pvMax) || atual + n, atual + n);
    }
    let nova = comValor(f, "pvAtual", atual);
    nova = comValor(nova, "pvTemp", temp);
    editadas.current++;
    setF(nova);
    setStatus("Salvando…");
    salvarDepois(nova);
    setAjustePv("");
  }

  async function apagar() {
    if (!confirmando) return setConfirmando(true);
    await api(`/api/dados/fichas/${id}`, "DELETE");
    router.push("/fichas");
  }

  // Atalhos para campos de texto/número.
  const txt = (caminho, props = {}) => (
    <input className="campo" value={caminho.split(".").reduce((o, k) => o?.[k], f) ?? ""} readOnly={!editavel}
      onChange={(e) => set(caminho, e.target.value)} {...props} />
  );
  const num = (caminho, props = {}) => (
    <input className="campo" type="number" value={caminho.split(".").reduce((o, k) => o?.[k], f) ?? ""} readOnly={!editavel}
      onChange={(e) => set(caminho, e.target.value === "" ? "" : Number(e.target.value))} {...props} />
  );
  const area = (caminho, rotulo, linhas = 4) => (
    <label className="rotulo largo">
      <span>{rotulo}</span>
      <textarea className="campo" rows={linhas} value={f[caminho] || ""} readOnly={!editavel} onChange={(e) => set(caminho, e.target.value)} />
    </label>
  );

  return (
    <main className="painel ficha">
      <Topo icone="📜" titulo={f.nome || "Ficha"} sessao={sessao} voltar="/fichas">
        <span className="suave-min">{editavel ? status : "somente leitura"}</span>
      </Topo>

      {/* Identidade */}
      <section className="secao grade-campos">
        {(f.imagem || editavel) && (
          <div className="retrato">
            <ImagemCampo valor={f.imagem} mudar={(v) => set("imagem", v)} rotulo="Retrato (opcional)" editavel={editavel} redonda />
          </div>
        )}
        <label className="rotulo largo"><span>Nome do personagem</span>{txt("nome")}</label>
        <label className="rotulo"><span>Classe</span>
          <input className="campo" list="classes" value={f.classe || ""} readOnly={!editavel} onChange={(e) => set("classe", e.target.value)} />
          <datalist id="classes">{CLASSES.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label className="rotulo"><span>Nível</span>{num("nivel", { min: 1, max: 20 })}</label>
        <label className="rotulo"><span>Raça</span>{txt("raca")}</label>
        <label className="rotulo"><span>Antecedente</span>{txt("antecedente")}</label>
        <label className="rotulo"><span>Alinhamento</span>{txt("alinhamento")}</label>
        <label className="rotulo"><span>XP</span>{num("xp", { min: 0 })}</label>
        {sessao.mestre && (
          <label className="rotulo"><span>Jogador</span>
            <select className="campo" value={f.dono || ""} onChange={(e) => set("dono", e.target.value)}>
              <option value="">— mestre —</option>
              {jogadores.map((j) => <option key={j.id} value={j.id}>{j.nome}</option>)}
            </select>
          </label>
        )}
      </section>

      {/* Combate */}
      <section className="secao">
        <div className="numeros">
          <div className="numero"><span>CA</span>{num("ca")}</div>
          <button className="numero clicavel" onClick={() => rolarD20("Iniciativa", mod("des"))}>
            <span>Iniciativa</span><b>{comSinal(mod("des"))}</b>
          </button>
          <div className="numero"><span>Deslocamento</span>{txt("deslocamento")}</div>
          <div className="numero"><span>Proficiência</span><b>{comSinal(prof)}</b></div>
          <div className="numero"><span>Percepção passiva</span><b>{percepcaoPassiva}</b></div>
          <label className="numero"><span>Inspiração</span>
            <input type="checkbox" checked={!!f.inspiracao} disabled={!editavel} onChange={(e) => set("inspiracao", e.target.checked)} />
          </label>
        </div>

        <div className="pv">
          <div className="numero"><span>PV atuais</span>{num("pvAtual")}</div>
          <div className="numero"><span>PV máximo</span>{num("pvMax", { min: 1 })}</div>
          <div className="numero"><span>PV temporários</span>{num("pvTemp", { min: 0 })}</div>
          {editavel && (
            <div className="ajuste">
              <input className="campo" type="number" min="0" placeholder="qtd" value={ajustePv} onChange={(e) => setAjustePv(e.target.value)} />
              <button className="botao perigo" onClick={() => aplicarPv(-1)}>Dano</button>
              <button className="botao" onClick={() => aplicarPv(1)}>Cura</button>
            </div>
          )}
        </div>


        <div className="dv">
          <div className="dv-titulo">
            <strong>Dados de Vida</strong>
            <span className="dv-conta" aria-live="polite"><b>{dvAtuais}</b> / {dvTotal} <i>d{dvTipo}</i></span>
          </div>
          <div className="dv-dados" aria-hidden="true">
            {Array.from({ length: Math.min(dvTotal, 20) }, (_, i) => (
              <span key={i} className={i < dvAtuais ? "dv-cheio" : "dv-gasto"} />
            ))}
          </div>
          {editavel && (
            <>
              <div className="dv-botoes">
                <button className="botao" onClick={() => mudarDv(-1)} disabled={dvAtuais <= 0} aria-label="Gastar um dado de vida">−</button>
                <button className="botao" onClick={() => mudarDv(1)} disabled={dvAtuais >= dvTotal} aria-label="Recuperar um dado de vida">+</button>
                <button className="botao" onClick={gastarDvERolar} disabled={dvAtuais <= 0}>🎲 Gastar e curar</button>
              </div>
              <div className="dv-config">
                <label>Total <input className="campo" type="number" min="0" value={dvTotal} onChange={(e) => mudarTotalDv(e.target.value)} /></label>
                <label>Tipo
                  <select className="campo" value={dvTipo} onChange={(e) => mudarTipoDv(e.target.value)}>
                    {[6, 8, 10, 12].map((t) => <option key={t} value={t}>d{t}</option>)}
                  </select>
                </label>
              </div>
            </>
          )}
          {msgDv && <p className="dv-msg">{msgDv}</p>}
        </div>

        {Number(f.pvAtual) <= 0 && (
          <div className="mortes">
            <strong>Testes contra a morte</strong>
            {["sucessos", "falhas"].map((tipo) => (
              <span key={tipo}>
                {tipo === "sucessos" ? "Sucessos" : "Falhas"}:{" "}
                {[1, 2, 3].map((n) => (
                  <input key={n} type="checkbox" disabled={!editavel} checked={(f.mortes?.[tipo] || 0) >= n}
                    onChange={() => set(`mortes.${tipo}`, (f.mortes?.[tipo] || 0) >= n ? n - 1 : n)} />
                ))}
              </span>
            ))}
            <button className="botao sec" onClick={() => rolarD20("Teste contra a morte", 0, "resistencia")}>Rolar d20</button>
          </div>
        )}
      </section>

      {/* Condições */}
      {/* Descansos, espaços de magia e recursos */}
      <section className="secao recursos">
        <div className="recursos-topo">
          <h2>Descansos e recursos</h2>
          {editavel && (
            <div className="linha">
              <button className="botao sec" onClick={descansoCurto}>☕ Descanso curto</button>
              <button className="botao" onClick={descansoLongo}>🌙 Descanso longo</button>
            </div>
          )}
        </div>
        {msgDescanso && <p className="dv-msg" role="status">{msgDescanso}</p>}

        <h3 className="rec-sub">Espaços de magia {ehBruxo && <small className="suave-min">(Magia de Pacto: voltam no descanso curto)</small>}</h3>
        {!temEspacos && <p className="suave-min">Nenhum espaço configurado.{editavel && tabelaClasse ? " Use \"Preencher pela classe\" abaixo." : ""}</p>}
        <div className="espacos">
          {circulos.filter((c) => maxEsp(c) > 0).map((c) => (
            <div key={c} className="espaco-linha">
              <span className="espaco-nome">{c}º círculo</span>
              <span className="espaco-pips">
                {Array.from({ length: maxEsp(c) }, (_, i) => {
                  const cheio = i < maxEsp(c) - usadosEsp(c);
                  return (
                    <button key={i} type="button" disabled={!editavel} className={`pip ${cheio ? "cheio" : "gasto"}`}
                      aria-label={`${c}º círculo, espaço ${i + 1}: ${cheio ? "disponível, tocar para gastar" : "gasto, tocar para devolver"}`}
                      onClick={() => usarEspaco(c, i)} />
                  );
                })}
              </span>
              <span className="suave-min">{maxEsp(c) - usadosEsp(c)}/{maxEsp(c)}</span>
            </div>
          ))}
        </div>
        {editavel && (
          <details className="ajustes">
            <summary>Configurar espaços</summary>
            <div className="espacos-config">
              {circulos.map((c) => (
                <label key={c} className="rotulo"><span>{c}º</span>
                  <input className="campo" type="number" min="0" max="9" value={maxEsp(c)} onChange={(e) => editarMaxEspaco(c, e.target.value)} />
                </label>
              ))}
            </div>
            <button className="botao sec" onClick={preencherEspacos}>Preencher pela classe e nível</button>
          </details>
        )}

        <h3 className="rec-sub">Concentração</h3>
        <div className="conc">
          <input className="campo" placeholder="Magia mantida (vazio = nenhuma)" value={f.concentracao || ""} readOnly={!editavel}
            onChange={(e) => { set("concentracao", e.target.value); setMsgConc(""); }} />
          {editavel && f.concentracao && <button className="botao perigo" onClick={() => { set("concentracao", ""); setMsgConc(""); }}>Perder</button>}
        </div>
        {f.concentracao && <p className="suave-min">Concentrando em <b>{f.concentracao}</b>. Ao sofrer dano: teste de Constituição CD 10 ou metade do dano (o que for maior).</p>}
        {msgConc && <p className="dv-msg" role="status">{msgConc}</p>}

        <h3 className="rec-sub">Habilidades com usos</h3>
        {!habilidades.length && <p className="suave-min">Ex.: Fúria, Surto de Ação, Recuperação Arcana, Canalizar Divindade.</p>}
        <ul className="habilidades">
          {habilidades.map((h, i) => (
            <li key={h.id || i}>
              <b>{h.nome}</b>
              <span className="suave-min">volta no descanso {h.recarga === "curto" ? "curto" : "longo"}</span>
              <span className="espaco-pips">
                {Array.from({ length: Number(h.max) || 0 }, (_, k) => {
                  const cheio = k < (Number(h.max) || 0) - (Number(h.usados) || 0);
                  return <button key={k} type="button" disabled={!editavel} className={`pip ${cheio ? "cheio" : "gasto"}`}
                    aria-label={`${h.nome}, uso ${k + 1}: ${cheio ? "disponível" : "gasto"}`} onClick={() => usarHabilidade(i, cheio ? 1 : -1)} />;
                })}
              </span>
              {editavel && <button className="botao sec mini" onClick={() => removerHabilidade(i)} aria-label={`Remover ${h.nome}`}>✕</button>}
            </li>
          ))}
        </ul>
        {editavel && (
          <div className="hab-nova">
            <input className="campo" placeholder="Nome da habilidade" value={novaHab.nome} onChange={(e) => setNovaHab({ ...novaHab, nome: e.target.value })} />
            <input className="campo" type="number" min="1" max="20" title="Usos" value={novaHab.max} onChange={(e) => setNovaHab({ ...novaHab, max: e.target.value })} />
            <select className="campo" value={novaHab.recarga} onChange={(e) => setNovaHab({ ...novaHab, recarga: e.target.value })}>
              <option value="longo">Descanso longo</option><option value="curto">Descanso curto</option>
            </select>
            <button className="botao" onClick={adicionarHabilidade}>Adicionar</button>
          </div>
        )}
      </section>

      <section className={`secao condicoes ${condicoesAtivas.length || nivelExaustao ? "com-condicao" : ""}`}>
        <h2>Condições</h2>
        {sessao.mestre ? (
          <>
            <p className="suave-min">Clique para ligar ou desligar. Só o mestre altera as condições.</p>
            <div className="chips">
              {CONDICOES.map((c) => (
                <button key={c.id} className={`chip ${(f.condicoes || []).includes(c.id) ? "ativo" : ""}`} onClick={() => alternarCondicao(c.id)} title={c.efeitos.join(" ")}>
                  {c.icone} {c.nome}
                </button>
              ))}
            </div>
            <label className="rotulo exaustao">
              <span>Exaustão</span>
              <select className="campo" value={nivelExaustao} onChange={(e) => set("exaustao", Number(e.target.value))}>
                {EXAUSTAO.map((t, n) => <option key={n} value={n}>{n === 0 ? t : `Nível ${n} — ${t}`}</option>)}
              </select>
            </label>
          </>
        ) : (
          !condicoesAtivas.length && !nivelExaustao && <p className="suave-min">Nenhuma condição no momento.</p>
        )}

        {(condicoesAtivas.length > 0 || nivelExaustao > 0) && (
          <div className="condicoes-ativas">
            {condicoesAtivas.map((c) => (
              <div key={c.id} className="condicao">
                <strong>{c.icone} {c.nome}</strong>
                <ul>{c.efeitos.map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            ))}
            {nivelExaustao > 0 && (
              <div className="condicao">
                <strong>😩 Exaustão — nível {nivelExaustao}</strong>
                <ul>{EXAUSTAO.slice(1, nivelExaustao + 1).map((e, i) => <li key={e}>Nível {i + 1}: {e}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Atributos, resistências e perícias */}
      <section className="secao colunas">
        <div>
          <h2>Atributos</h2>
          <div className="atributos">
            {ATRIBUTOS.map((a) => (
              <div key={a.id} className="atributo">
                <span>{a.nome}</span>
                <button className="mod" onClick={() => rolarD20(a.nome, mod(a.id))} title="Rolar teste">{comSinal(mod(a.id))}</button>
                {num(`atributos.${a.id}`, { min: 1, max: 30 })}
              </div>
            ))}
          </div>

          <h2>Testes de resistência</h2>
          <ul className="checklist">
            {ATRIBUTOS.map((a) => (
              <li key={a.id}>
                <input type="checkbox" disabled={!editavel} checked={!!f.resistencias?.[a.id]} onChange={(e) => set(`resistencias.${a.id}`, e.target.checked)} />
                <button className="link" onClick={() => rolarD20(`Resistência de ${a.nome}`, bonusResist(a.id), "resistencia", a.id)}>
                  <b>{comSinal(bonusResist(a.id))}</b> {a.nome}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2>Perícias</h2>
          <p className="suave-min">Clique no quadrado: vazio → proficiente (●) → especialista (★)</p>
          <ul className="checklist">
            {PERICIAS.map((p) => {
              const nivel = Number(f.pericias?.[p.id]) || 0;
              return (
                <li key={p.id}>
                  <button className="prof" disabled={!editavel} onClick={() => set(`pericias.${p.id}`, (nivel + 1) % 3)}>
                    {["○", "●", "★"][nivel]}
                  </button>
                  <button className="link" onClick={() => rolarD20(p.nome, bonusPericia(p))}>
                    <b>{comSinal(bonusPericia(p))}</b> {p.nome} <small className="suave-min">({p.atr.toUpperCase()})</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Ataques */}
      <section className="secao">
        <h2>Ataques</h2>
        <table className="tabela">
          <thead><tr><th>Nome</th><th>Bônus</th><th>Dano / tipo</th><th /></tr></thead>
          <tbody>
            {(f.ataques || []).map((a, i) => (
              <tr key={i}>
                <td>{txt(`ataques.${i}.nome`)}</td>
                <td>{num(`ataques.${i}.bonus`)}</td>
                <td>{txt(`ataques.${i}.dano`, { placeholder: "1d8+3 cortante" })}</td>
                <td className="acoes">
                  <button className="botao sec" onClick={() => rolarD20(a.nome || "Ataque", Number(a.bonus) || 0, "ataque")}>🎲</button>
                  {editavel && <button className="botao sec" onClick={() => set("ataques", f.ataques.filter((_, j) => j !== i))}>✕</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {editavel && <button className="botao sec" onClick={() => set("ataques", [...(f.ataques || []), { nome: "", bonus: 0, dano: "" }])}>+ Ataque</button>}
      </section>

      {/* Inventário e magias */}
      <section className="secao grade-campos">
        <div className="moedas largo">
          {MOEDAS.map((m) => <label key={m.id} className="rotulo"><span>{m.nome}</span>{num(`moedas.${m.id}`, { min: 0 })}</label>)}
        </div>
        {area("equipamento", "Equipamento", 5)}
        <MagiasDaFicha ficha={f} />
        {area("magias", "Anotações de magia (espaços, CD, bônus de ataque…)", 4)}
        {area("caracteristicas", "Características e talentos", 5)}
        {area("idiomas", "Idiomas e outras proficiências", 3)}
      </section>

      {/* Personalidade */}
      <section className="secao grade-campos">
        {area("personalidade", "Traços de personalidade", 3)}
        {area("ideais", "Ideais", 2)}
        {area("vinculos", "Vínculos", 2)}
        {area("defeitos", "Defeitos", 2)}
        {area("historia", "História", 6)}
      </section>

      {editavel && (
        <div className="linha">
          <button className="botao perigo" onClick={apagar}>{confirmando ? "Tem certeza? Clique de novo" : "Apagar ficha"}</button>
        </div>
      )}

      {rolagem && (
        <div className="rolagem" onClick={() => setRolagem(null)} role="status">
          {!rolagem.falhaAuto && <Dado key={rolagem.chave} tamanho={58} valor={rolagem.d} className="dado-rolagem" titulo={`d20: ${rolagem.d}`} />}
          <span className="suave">{rolagem.nome}</span>
          {rolagem.falhaAuto ? (
            <>
              <b className="falha">Falha</b>
              <small>Falha automática ({rolagem.motivos.join(", ")})</small>
            </>
          ) : (
            <>
              <b className={rolagem.d === 20 ? "critico" : rolagem.d === 1 ? "falha" : ""}>{rolagem.total}</b>
              <small>
                {rolagem.dados.length > 1 ? `d20 = ${rolagem.dados.join(" e ")} → ${rolagem.d}` : `d20 = ${rolagem.d}`} {comSinal(rolagem.bonus)}
              </small>
              {rolagem.modo !== "normal" && (
                <small className={`modo ${rolagem.modo}`}>com {rolagem.modo} ({rolagem.motivos.join(", ")})</small>
              )}
            </>
          )}
          {rolagem.avisos?.map((a) => <small key={a} className="aviso-rolagem">⚠ {a}</small>)}
        </div>
      )}
    </main>
  );
}
