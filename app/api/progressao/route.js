import { sessaoAtual, lerDados, salvarDados, comFila, lerJson, emitir, novoId, erro } from "../../../lib/servidor";
import { desbloqueiosNivel, dadoVidaDaClasse, modificadorAtributo } from "../../../lib/progressao";
import { espacosPorClasse } from "../../../lib/dnd";
import { resolverMagiasEscolhidas } from "../../../lib/magias-evolucao";

export const dynamic = "force-dynamic";
const LISTA = () => lerDados("progressao", []);

function combateEmAndamento() {
  const estado = lerDados("iniciativa", { mostrar: false });
  return estado?.ativo === undefined
    ? (!!estado?.mostrar && (estado?.combatentes || []).length > 0)
    : !!estado.ativo;
}

function atributoConDepois(ficha, aumento) {
  let con = Number(ficha?.atributos?.con ?? 10);
  if (aumento?.tipo === "mais2" && aumento.atributo === "con") con += 2;
  if (aumento?.tipo === "doisMais1" && [aumento.atributo1, aumento.atributo2].includes("con")) con += 1;
  if (aumento?.tipo === "talento" && Number(aumento.bonusCon) === 1) con += 1;
  return Math.min(20, con);
}

function atualizaEspacos(ficha, nivel) {
  const novos = espacosPorClasse(ficha.classe, nivel);
  if (!novos) return ficha.espacos || {};
  const antigos = ficha.espacos || {};
  const resultado = {};
  for (let circulo = 1; circulo <= 9; circulo++) {
    const chave = String(circulo);
    const max = Number(novos.max?.[circulo]) || 0;
    const anterior = antigos[chave] || {};
    if (!max && !anterior.max) continue;
    resultado[chave] = { max, gastos: Math.min(max, Math.max(0, Number(anterior.gastos ?? anterior.usados) || 0)) };
  }
  return resultado;
}

export async function GET() {
  const sessao = sessaoAtual();
  if (!sessao) return erro("Escolha quem você é primeiro", 401);
  const lista = LISTA();
  if (sessao.mestre) return Response.json(lista);
  const fichas = lerDados("fichas", []);
  const minhas = new Set(fichas.filter((f) => f.dono === sessao.quem).map((f) => f.id));
  return Response.json(lista.map((p) => ({
    ...p,
    participantes: (p.participantes || []).filter((x) => minhas.has(x.fichaId)),
  })).filter((p) => p.participantes.length));
}

export async function POST(req) {
  const sessao = sessaoAtual();
  if (!sessao?.mestre) return erro("Somente o mestre pode iniciar uma evolução", 403);
  const corpo = await lerJson(req);
  const ids = [...new Set((corpo?.fichaIds || []).filter((x) => typeof x === "string"))];
  if (!ids.length) return erro("Selecione pelo menos um personagem", 400);
  if (combateEmAndamento()) return erro("Pause ou encerre o combate antes de iniciar a evolução", 409);

  return comFila("progressao", () => {
    const fichas = lerDados("fichas", []);
    const participantes = ids.map((id) => fichas.find((f) => f.id === id)).filter(Boolean).map((f) => {
      const nivelAtual = Math.max(1, Math.min(20, Number(f.nivel) || 1));
      const nivelDestino = Math.min(20, nivelAtual + 1);
      return {
        fichaId: f.id,
        dono: f.dono || "",
        fichaNome: f.nome || "Personagem",
        classe: f.classe || "",
        subclasse: f.subclasse || "",
        nivelAtual,
        nivelDestino,
        dadoVida: dadoVidaDaClasse(f.classe, f.dvTipo),
        modificadorCon: modificadorAtributo(f.atributos?.con),
        atributos: { ...(f.atributos || {}) },
        desbloqueios: desbloqueiosNivel(f, nivelDestino),
        status: nivelDestino === nivelAtual ? "nivel_maximo" : "aguardando_jogador",
      };
    });
    if (!participantes.length) return erro("Nenhuma ficha válida foi encontrada", 404);
    if (participantes.some((p) => !p.dono)) return erro("Vincule cada ficha a um jogador antes de iniciar a evolução", 409);
    if (participantes.some((p) => p.status === "nivel_maximo")) return erro("Um dos personagens selecionados já está no nível 20", 409);
    const agora = new Date().toISOString();
    const processo = {
      id: novoId(),
      titulo: String(corpo.titulo || "Evolução de nível").slice(0, 100),
      criadoEm: agora,
      criadoPor: sessao.nome,
      nivelDestino: Math.max(...participantes.map((p) => p.nivelDestino)),
      status: "em_andamento",
      participantes,
    };
    const lista = LISTA();
    lista.unshift(processo);
    salvarDados("progressao", lista.slice(0, 30), { emitirEvento: false });
    emitir({ tipo: "progressao_mudou", processoId: processo.id });
    return Response.json(processo, { status: 201 });
  });
}

export async function PATCH(req) {
  const sessao = sessaoAtual();
  if (!sessao) return erro("Escolha quem você é primeiro", 401);
  const corpo = await lerJson(req);
  if (!corpo?.processoId || !corpo?.fichaId || !corpo?.acao) return erro("Dados da evolução incompletos", 400);
  if (combateEmAndamento()) return erro("A evolução fica pausada durante o combate. Peça ao mestre para encerrar a batalha primeiro.", 409);

  return comFila("progressao", () => {
    const lista = LISTA();
    const processo = lista.find((p) => p.id === corpo.processoId);
    if (!processo) return erro("Processo de evolução não encontrado", 404);
    const participante = (processo.participantes || []).find((p) => p.fichaId === corpo.fichaId);
    if (!participante) return erro("Personagem não pertence a este processo", 404);

    if (corpo.acao === "responder") {
      if (sessao.mestre) return erro("A resposta deve ser enviada pelo jogador", 403);
      const fichas = lerDados("fichas", []);
      const ficha = fichas.find((f) => f.id === participante.fichaId && f.dono === sessao.quem);
      if (!ficha) return erro("Esta ficha não pertence a você", 403);
      if (participante.status !== "aguardando_jogador") return erro("Esta evolução não está aguardando sua resposta", 409);
      const resultadoDado = Number(corpo.resultadoDado);
      if (!Number.isInteger(resultadoDado) || resultadoDado < 1 || resultadoDado > participante.dadoVida) return erro(`Informe um resultado inteiro entre 1 e ${participante.dadoVida}`, 400);
      const temAumento = (participante.desbloqueios || []).includes("Aumento no Valor de Atributo ou talento");
      const aumento = corpo.aumentoAtributos && typeof corpo.aumentoAtributos === "object" ? corpo.aumentoAtributos : null;
      if (temAumento && !aumento) return erro("Escolha o aumento de atributo ou talento antes de enviar", 400);
      if (!temAumento && aumento) return erro("Este nível não concede aumento de atributo ou talento", 400);
      if (aumento) {
        const permitidos = ["for", "des", "con", "int", "sab", "car"];
        if (aumento.tipo === "mais2") {
          const id = String(aumento.atributo || "");
          const atual = Number(ficha.atributos?.[id] ?? 10);
          if (!permitidos.includes(id) || atual + 2 > 20) return erro("Aumento de atributo inválido ou acima de 20", 400);
        } else if (aumento.tipo === "doisMais1") {
          const a = String(aumento.atributo1 || "");
          const b = String(aumento.atributo2 || "");
          if (!permitidos.includes(a) || !permitidos.includes(b) || a === b || Number(ficha.atributos?.[a] ?? 10) + 1 > 20 || Number(ficha.atributos?.[b] ?? 10) + 1 > 20) return erro("Escolha dois atributos diferentes, ambos abaixo de 20", 400);
        } else if (aumento.tipo === "talento") {
          if (!String(aumento.nome || "").trim()) return erro("Informe o nome do talento escolhido", 400);
          if (![0, 1].includes(Number(aumento.bonusCon || 0))) return erro("Bônus de Constituição do talento inválido", 400);
          if (Number(aumento.bonusCon) === 1 && Number(ficha.atributos?.con ?? 10) + 1 > 20) return erro("O talento não pode elevar Constituição acima de 20", 400);
        } else return erro("Escolha de aumento inválida", 400);
      }
      const conAntes = modificadorAtributo(ficha.atributos?.con);
      const conScoreDepois = atributoConDepois(ficha, aumento);
      const conDepois = modificadorAtributo(conScoreDepois);
      const ajusteRetroativoCon = Math.max(0, conDepois - conAntes) * Math.max(0, Number(participante.nivelDestino) - 1);
      const ganhoPv = Math.max(1, resultadoDado + conDepois) + ajusteRetroativoCon;
      const previaMagias = resolverMagiasEscolhidas(corpo.magias, lerDados("magias", []), ficha.classe);
      delete participante.motivoRevisao;
      participante.resposta = {
        resultadoDado,
        modificadorCon: conDepois,
        modificadorConAnterior: conAntes,
        ajusteRetroativoCon,
        ganhoPv,
        escolhas: String(corpo.escolhas || "").trim().slice(0, 3000),
        aumentoAtributos: aumento,
        magias: String(corpo.magias || "").trim().slice(0, 3000),
        magiasEncontradas: previaMagias.ids,
        magiasNaoLocalizadas: previaMagias.naoEncontradas,
        magiasIncompativeis: previaMagias.incompativeis,
        observacoes: String(corpo.observacoes || "").trim().slice(0, 1500),
        respondidoEm: new Date().toISOString(),
        respondidoPor: sessao.nome,
      };
      participante.status = "aguardando_mestre";
      processo.atualizadoEm = new Date().toISOString();
      salvarDados("progressao", lista, { emitirEvento: false });
      emitir({ tipo: "progressao_mudou", processoId: processo.id });
      return Response.json({ ok: true, participante });
    }

    if (!sessao.mestre) return erro("Somente o mestre pode aprovar a evolução", 403);
    if (corpo.acao === "devolver") {
      if (participante.status !== "aguardando_mestre") return erro("Esta resposta ainda não está pronta para revisão", 409);
      participante.status = "aguardando_jogador";
      participante.motivoRevisao = String(corpo.motivo || "Revise suas escolhas e envie novamente.").slice(0, 500);
      processo.atualizadoEm = new Date().toISOString();
      salvarDados("progressao", lista, { emitirEvento: false });
      emitir({ tipo: "progressao_mudou", processoId: processo.id });
      return Response.json({ ok: true, participante });
    }

    if (corpo.acao === "aprovar") {
      if (participante.status !== "aguardando_mestre" || !participante.resposta) return erro("A resposta do jogador ainda não foi enviada", 409);
      const fichas = lerDados("fichas", []);
      const ficha = fichas.find((f) => f.id === participante.fichaId);
      if (!ficha) return erro("Ficha não encontrada", 404);
      if (Number(ficha.nivel) !== Number(participante.nivelAtual)) return erro("O nível da ficha mudou desde o início deste processo", 409);

      const nivel = participante.nivelDestino;
      const pvGanho = participante.resposta.ganhoPv;
      const pvMaxAnterior = Math.max(1, Number(ficha.pvMax) || 1);
      const pvAtualAnterior = Math.max(0, Number(ficha.pvAtual) || 0);
      const dvTipo = dadoVidaDaClasse(ficha.classe, ficha.dvTipo);
      ficha.nivel = nivel;
      ficha.pvMax = pvMaxAnterior + pvGanho;
      ficha.pvAtual = pvAtualAnterior > 0 ? Math.min(ficha.pvMax, pvAtualAnterior + pvGanho) : 0;
      ficha.dvTipo = dvTipo;
      ficha.dvTotal = nivel;
      ficha.dvAtuais = Math.min(nivel, Math.max(0, Number(ficha.dvAtuais) || 0) + 1);
      ficha.dadosVida = `${nivel}d${dvTipo}`;
      ficha.espacos = atualizaEspacos(ficha, nivel);
      const resultadoMagias = {
        ids: Array.isArray(participante.resposta.magiasEncontradas) ? participante.resposta.magiasEncontradas : [],
        naoEncontradas: Array.isArray(participante.resposta.magiasNaoLocalizadas) ? participante.resposta.magiasNaoLocalizadas : [],
        incompativeis: Array.isArray(participante.resposta.magiasIncompativeis) ? participante.resposta.magiasIncompativeis : [],
      };
      const magiasConhecidasAtuais = Array.isArray(ficha.magiasConhecidas) ? ficha.magiasConhecidas : [];
      ficha.magiasConhecidas = [...new Set([...magiasConhecidasAtuais, ...resultadoMagias.ids])];
      if (participante.resposta.aumentoAtributos) {
        const a = participante.resposta.aumentoAtributos;
        ficha.atributos = { ...(ficha.atributos || {}) };
        if (a.tipo === "mais2") ficha.atributos[a.atributo] = Math.min(20, Number(ficha.atributos[a.atributo] ?? 10) + 2);
        if (a.tipo === "doisMais1") {
          ficha.atributos[a.atributo1] = Math.min(20, Number(ficha.atributos[a.atributo1] ?? 10) + 1);
          ficha.atributos[a.atributo2] = Math.min(20, Number(ficha.atributos[a.atributo2] ?? 10) + 1);
        }
        if (a.tipo === "talento") {
          ficha.talentos = Array.isArray(ficha.talentos) ? ficha.talentos : [];
          ficha.talentos.push({ nome: String(a.nome).trim(), nivel, escolhidoEm: new Date().toISOString() });
          if (Number(a.bonusCon) === 1) ficha.atributos.con = Math.min(20, Number(ficha.atributos.con ?? 10) + 1);
        }
      }
      ficha.caracteristicasDesbloqueadas = Array.isArray(ficha.caracteristicasDesbloqueadas) ? ficha.caracteristicasDesbloqueadas : [];
      for (const nome of (participante.desbloqueios || [])) {
        ficha.caracteristicasDesbloqueadas.push({ nome, nivel, origem: "progressao", em: new Date().toISOString() });
      }
      ficha.evolucoes = Array.isArray(ficha.evolucoes) ? ficha.evolucoes : [];
      ficha.evolucoes.push({
        nivel,
        em: new Date().toISOString(),
        pvGanho,
        dadoVida: participante.resposta.resultadoDado,
        modificadorCon: participante.resposta.modificadorCon,
        modificadorConAnterior: participante.resposta.modificadorConAnterior,
        ajusteRetroativoCon: participante.resposta.ajusteRetroativoCon,
        escolhas: participante.resposta.escolhas,
        aumentoAtributos: participante.resposta.aumentoAtributos,
        magias: participante.resposta.magias,
        magiasAdicionadas: resultadoMagias.ids,
        magiasNaoLocalizadas: resultadoMagias.naoEncontradas,
        magiasIncompativeis: resultadoMagias.incompativeis,
        observacoes: participante.resposta.observacoes,
        aprovadoPor: sessao.nome,
      });
      ficha.atualizadoEm = new Date().toISOString();
      salvarDados("fichas", fichas);
      participante.status = "aprovada";
      participante.aprovadaEm = new Date().toISOString();
      participante.aprovadaPor = sessao.nome;
      participante.resumoAplicado = {
        nivel,
        pvGanho,
        pvMaxAnterior,
        pvMaxNovo: ficha.pvMax,
        dadoVida: dvTipo,
        magiasAdicionadas: resultadoMagias.ids,
        magiasNaoLocalizadas: resultadoMagias.naoEncontradas,
        magiasIncompativeis: resultadoMagias.incompativeis,
      };
      processo.atualizadoEm = new Date().toISOString();
      processo.status = processo.participantes.every((p) => ["aprovada", "dispensada"].includes(p.status)) ? "concluido" : "em_andamento";
      salvarDados("progressao", lista, { emitirEvento: false });
      emitir({ tipo: "progressao_mudou", processoId: processo.id });
      return Response.json({ ok: true, participante, ficha });
    }
    return erro("Ação de evolução inválida", 400);
  });
}
