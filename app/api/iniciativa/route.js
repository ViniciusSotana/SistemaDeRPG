// /api/iniciativa — estado do combate atual.
//   GET -> mestre recebe tudo; jogadores recebem uma versão sem números de vida dos inimigos
//          (e só se o mestre ligou "Mostrar aos jogadores").
//          O mestre pode pedir ?visao=jogador para ver como os jogadores estão vendo.
//   PUT -> substitui o estado inteiro (só o mestre)
import { sessaoAtual, lerDados, salvarDados, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

const VAZIO = { rodada: 1, turno: 0, mostrar: false, combatentes: [] };

// Traduz os PV em palavras, para os jogadores não verem números dos inimigos.
function estadoDeVida(c) {
  if (c.pv === "" || c.pv == null || !c.pvMax) return "";
  if (Number(c.pv) <= 0) return "Caído";
  const fracao = Number(c.pv) / Number(c.pvMax);
  if (fracao >= 1) return "Ileso";
  if (fracao > 0.5) return "Ferido";
  return "Muito ferido";
}

function paraJogadores(estado) {
  if (!estado.mostrar) return { ativo: false };
  const naVez = estado.combatentes[estado.turno];
  return {
    ativo: true,
    rodada: estado.rodada,
    vezId: naVez && !naVez.oculto ? naVez.id : null,
    combatentes: estado.combatentes
      .filter((c) => !c.oculto)
      .map((c) => ({
        id: c.id,
        nome: c.nome,
        tipo: c.tipo,
        condicoes: c.condicoes || "",
        estados: c.estados || [],
        estado: estadoDeVida(c),
        // Personagens dos jogadores mostram os números (a ficha deles já é pública no grupo).
        ...(c.tipo === "pj" ? { pv: c.pv, pvMax: c.pvMax } : {}),
      })),
  };
}

export async function GET(req) {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const estado = { ...VAZIO, ...lerDados("iniciativa", VAZIO) };
  const comoJogador = !s.mestre || new URL(req.url).searchParams.get("visao") === "jogador";
  return Response.json(comoJogador ? paraJogadores(estado) : estado);
}

export async function PUT(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre controla o combate", 403);
  const corpo = await req.json().catch(() => null);
  if (!corpo || !Array.isArray(corpo.combatentes)) return erro("Formato inválido", 400);
  const estado = {
    rodada: Math.max(1, Number(corpo.rodada) || 1),
    turno: Math.max(0, Number(corpo.turno) || 0),
    mostrar: !!corpo.mostrar,
    combatentes: corpo.combatentes,
  };
  salvarDados("iniciativa", estado);
  return Response.json(estado);
}
