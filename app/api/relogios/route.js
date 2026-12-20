// /api/relogios — Relógios de Tensão / Tocha / Ritual (estilo Blades in the Dark), sincronizados via SSE.
// ANTI-SPOILER: jogadores recebem apenas relógios marcados como visivel: true.
import { sessaoAtual, lerDados, salvarDados, comFila, lerJson, emitir, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

const PADRAO = { versao: 1, relogios: [] };
const SEGMENTOS_VALIDOS = new Set([4, 6, 8, 12]);

function sanitizarRelogios(lista) {
  if (!Array.isArray(lista)) return [];
  return lista.slice(0, 12).map((r) => {
    const seg = SEGMENTOS_VALIDOS.has(Number(r?.segmentos)) ? Number(r.segmentos) : 6;
    const pre = Math.max(0, Math.min(seg, Number(r?.preenchidos) || 0));
    return {
      id: String(r?.id || Math.random().toString(36).slice(2, 9)).slice(0, 32),
      nome: String(r?.nome || "Relógio").trim().slice(0, 48),
      segmentos: seg,
      preenchidos: pre,
      cor: /^#[0-9a-fA-F]{6}$/.test(String(r?.cor || "")) ? r.cor : "#d8ab54",
      visivel: r?.visivel !== false,
    };
  });
}

export async function GET() {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const d = lerDados("relogios", PADRAO) || PADRAO;
  const relogios = Array.isArray(d.relogios) ? d.relogios : [];
  return Response.json({
    versao: d.versao || 1,
    relogios: s.mestre ? relogios : relogios.filter((r) => r.visivel !== false),
  });
}

export async function PUT(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre altera relógios de tensão", 403);
  const corpo = await lerJson(req);
  if (!corpo || !Array.isArray(corpo.relogios)) return erro("Lista de relógios inválida", 400);

  return comFila("relogios", () => {
    const atual = lerDados("relogios", PADRAO) || PADRAO;
    const novo = {
      versao: (Number(atual.versao) || 0) + 1,
      relogios: sanitizarRelogios(corpo.relogios),
    };
    salvarDados("relogios", novo, { emitirEvento: false });
    emitir({ tipo: "relogios_mudou", versao: novo.versao });
    return Response.json(novo);
  });
}
