// /api/anuncio — Notificação dramática para toda a mesa em tempo real.
// Mestre pode enviar qualquer anúncio; jogadores disparam automaticamente apenas ao cair a 0 PV.
import { sessaoAtual, lerJson, emitir, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const corpo = await lerJson(req);
  if (!corpo) return erro("JSON inválido", 400);

  const tipo = String(corpo.tipo || "aviso");
  if (!s.mestre && tipo !== "queda") {
    return erro("Só o mestre envia anúncios globais", 403);
  }

  const titulo = String(corpo.titulo || (tipo === "queda" ? "Personagem Caído!" : "Atenção!")).slice(0, 120);
  const mensagem = String(corpo.mensagem || "").slice(0, 300);
  if (!titulo && !mensagem) return erro("Escreva uma mensagem", 400);

  emitir({
    tipo: "anuncio",
    categoria: tipo === "queda" ? "queda" : String(corpo.categoria || "geral"),
    titulo,
    mensagem,
    autor: s.nome,
    ts: Date.now(),
  });
  return Response.json({ ok: true });
}
