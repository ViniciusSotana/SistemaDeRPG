// /api/iniciativa — estado do combate atual.
//   GET  -> mestre recebe tudo; jogadores recebem versão sem números de vida dos inimigos e sem notaMestre.
//   PUT  -> substitui o estado (só mestre). Emite evento "turno" quando o turno muda com combate visível.
//   POST -> jogador envia/atualiza a própria iniciativa direto da ficha.
import { sessaoAtual, lerDados, salvarDados, comFila, lerJson, emitir, novoId, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

const VAZIO = { rodada: 1, turno: 0, mostrar: false, ativo: false, combatentes: [] };

function lerEstado() {
  const salvo = lerDados("iniciativa", {});
  const estado = { ...VAZIO, ...salvo };
  if (salvo.ativo === undefined) estado.ativo = !!salvo.mostrar && (salvo.combatentes || []).length > 0;
  return estado;
}

function estadoDeVida(c) {
  if (c.pv === "" || c.pv == null || !c.pvMax) return "";
  if (Number(c.pv) <= 0) return "Caído";
  const fracao = Number(c.pv) / Number(c.pvMax);
  if (fracao >= 1) return "Ileso";
  if (fracao > 0.5) return "Ferido";
  return "Muito ferido";
}

function paraJogadores(estado) {
  const bloqueado = estado.ativo ?? (!!estado.mostrar && (estado.combatentes || []).length > 0);
  if (!estado.mostrar) return { ativo: false, estadoProtegido: !!bloqueado };
  const naVez = estado.combatentes[estado.turno];
  return {
    ativo: !!bloqueado,
    estadoProtegido: !!bloqueado,
    rodada: estado.rodada,
    vezId: naVez && !naVez.oculto ? naVez.id : null,
    combatentes: estado.combatentes
      .filter((c) => !c.oculto)
      .map((c) => ({
        id: c.id,
        nome: c.nome,
        tipo: c.tipo,
        dono: c.tipo === "pj" ? c.dono || "" : undefined,
        notaPublica: c.notaPublica || "",
        estados: c.estados || [],
        exaustao: Number(c.exaustao) || 0,
        mortes: c.tipo === "pj" ? (c.mortes || { sucessos: 0, falhas: 0 }) : undefined,
        estado: estadoDeVida(c),
        concentracao: c.concentracao || "",
        ...(c.tipo === "pj" ? { pv: c.pv, pvMax: c.pvMax, pvTemp: Number(c.pvTemp) || 0 } : {}),
      })),
  };
}

const porIniciativa = (a, b) =>
  (Number(b.iniciativa) || 0) - (Number(a.iniciativa) || 0) || (Number(b.bonus) || 0) - (Number(a.bonus) || 0);

export async function GET(req) {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const estado = lerEstado();
  const comoJogador = !s.mestre || new URL(req.url).searchParams.get("visao") === "jogador";
  return Response.json(comoJogador ? paraJogadores(estado) : estado);
}

export async function PUT(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre controla o combate", 403);
  const corpo = await lerJson(req);
  if (!corpo || !Array.isArray(corpo.combatentes)) return erro("Formato inválido", 400);

  return comFila("iniciativa", () => {
    const antes = lerEstado();
    const estado = {
      rodada: Math.max(1, Number(corpo.rodada) || 1),
      turno: Math.max(0, Math.min(Math.max(0, corpo.combatentes.length - 1), Number(corpo.turno) || 0)),
      mostrar: !!corpo.mostrar,
      ativo: corpo.ativo === undefined ? (antes.ativo ?? (!!antes.mostrar && antes.combatentes.length > 0)) : !!corpo.ativo,
      combatentes: corpo.combatentes,
    };
    const soMestre = !antes.mostrar && !estado.mostrar && antes.ativo === estado.ativo;
    salvarDados("iniciativa", estado, { soMestre });

    const vezAntes = antes.combatentes[antes.turno]?.id;
    const vezDepois = estado.combatentes[estado.turno];
    if (estado.mostrar && vezDepois && !vezDepois.oculto && (vezDepois.id !== vezAntes || estado.rodada !== antes.rodada || !antes.mostrar)) {
      emitir({
        tipo: "turno",
        vezId: vezDepois.id,
        dono: vezDepois.tipo === "pj" ? vezDepois.dono || "" : "",
        nome: vezDepois.nome,
        rodada: estado.rodada,
      });
    }
    return Response.json(estado);
  });
}

// POST: jogador envia ou atualiza a própria iniciativa direto da ficha.
export async function POST(req) {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const corpo = await lerJson(req);
  if (!corpo || !corpo.fichaId) return erro("Informe a ficha", 400);

  return comFila("iniciativa", () => {
    const fichas = lerDados("fichas", []);
    const f = fichas.find((x) => x.id === corpo.fichaId);
    if (!f) return erro("Ficha não encontrada", 404);
    if (!s.mestre && f.dono !== s.quem) return erro("Você só pode enviar a iniciativa do seu personagem", 403);

    const estado = lerEstado();
    const vezId = estado.combatentes[estado.turno]?.id;
    const ini = Number(corpo.iniciativa);
    if (!Number.isFinite(ini)) return erro("Valor de iniciativa inválido", 400);

    const pos = estado.combatentes.findIndex((c) => c.fichaId === f.id);
    if (pos >= 0) {
      estado.combatentes[pos] = {
        ...estado.combatentes[pos],
        nome: f.nome,
        iniciativa: ini,
        pv: Number(f.pvAtual) || 0,
        pvMax: Number(f.pvMax) || 10,
        pvTemp: Number(f.pvTemp) || 0,
        ca: f.ca,
        dono: f.dono || "",
        concentracao: f.concentracao || "",
        estados: f.condicoes || [],
        exaustao: Number(f.exaustao) || 0,
        mortes: f.mortes || { sucessos: 0, falhas: 0 },
      };
    } else {
      estado.combatentes.push({
        id: novoId(),
        nome: f.nome,
        tipo: "pj",
        dono: f.dono || "",
        fichaId: f.id,
        bonus: Number(corpo.bonus) || 0,
        iniciativa: ini,
        pv: Number(f.pvAtual) || 0,
        pvMax: Number(f.pvMax) || 10,
        pvTemp: Number(f.pvTemp) || 0,
        ca: f.ca,
        concentracao: f.concentracao || "",
        estados: f.condicoes || [],
        exaustao: Number(f.exaustao) || 0,
        mortes: f.mortes || { sucessos: 0, falhas: 0 },
        notaPublica: "",
        notaMestre: "",
        oculto: false,
      });
    }
    estado.combatentes.sort(porIniciativa);
    const novaPos = estado.combatentes.findIndex((c) => c.id === vezId);
    estado.turno = novaPos >= 0 ? novaPos : 0;

    salvarDados("iniciativa", estado, { soMestre: !estado.mostrar });
    return Response.json({ ok: true, iniciativa: ini, visivel: estado.mostrar });
  });
}
