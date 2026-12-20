// /api/rolagens — Log de rolagens compartilhado da mesa (buffer circular das últimas 100).
// Rolagens secretas do Mestre (secreta: true) nunca saem para jogadores.
import { sessaoAtual, lerDados, salvarDados, comFila, lerJson, emitir, novoId, erro } from "../../../lib/servidor";
import { rolarExpressao } from "../../../lib/dados";

export const dynamic = "force-dynamic";

const MAX_ROLAGENS = 100;

export async function GET() {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const lista = lerDados("rolagens", []);
  return Response.json(s.mestre ? lista : lista.filter((r) => !r.secreta));
}

export async function POST(req) {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const corpo = await lerJson(req);
  if (!corpo) return erro("JSON inválido", 400);

  const expressao = String(corpo.expressao || "1d20").slice(0, 60);
  const modo = ["normal", "vantagem", "desvantagem"].includes(corpo.modo) ? corpo.modo : "normal";
  const criticoForcado = !!corpo.critico;
  const secreta = s.mestre && !!corpo.secreta;
  const anunciarOculta = secreta && !!corpo.anunciarOculta;

  // Permite passar um resultado já rolado na ficha (ex.: com bônus/condições) ou rolar no servidor.
  const jaRolado = Number.isFinite(Number(corpo.total)) && Array.isArray(corpo.dados);
  const calc = jaRolado
    ? {
        expressao,
        modo: criticoForcado ? "critico" : modo,
        critico: !!corpo.critico,
        desastre: !!corpo.desastre,
        dados: corpo.dados.slice(0, 50).map(Number),
        mod: Number(corpo.mod) || 0,
        total: Number(corpo.total),
        detalhe: String(corpo.detalhe || "").slice(0, 120),
      }
    : rolarExpressao(expressao, { critico: criticoForcado, modo });

  const item = {
    id: novoId(),
    autor: s.quem,
    autorNome: String(corpo.autorNome || s.nome).slice(0, 60),
    rotulo: String(corpo.rotulo || "").slice(0, 80),
    secreta,
    ts: Date.now(),
    ...calc,
  };

  return comFila("rolagens", () => {
    const lista = lerDados("rolagens", []);
    lista.unshift(item);
    if (lista.length > MAX_ROLAGENS) lista.length = MAX_ROLAGENS;
    salvarDados("rolagens", lista, { emitirEvento: false });

    emitir({
      tipo: "rolagem",
      soMestre: secreta,
      rolagem: item,
      ts: item.ts,
    });
    if (anunciarOculta) {
      emitir({ tipo: "rolagem_oculta", ts: item.ts });
    }
    return Response.json(item, { status: 201 });
  });
}

export async function DELETE() {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre pode limpar o log", 403);
  return comFila("rolagens", () => {
    salvarDados("rolagens", [], { emitirEvento: false });
    emitir({ tipo: "rolagem_limpar" });
    return Response.json({ ok: true });
  });
}
