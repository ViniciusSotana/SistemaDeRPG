// /api/mapas/<id>/pins — Alfinetes, Ícones e Anotações Colaborativas no Mapa!
// - Tanto o Mestre quanto os Jogadores podem criar alfinetes nos mapas liberados.
// - Jogador cria sempre visível para todos, e só edita/apaga os seus próprios alfinetes.
// - Mestre pode criar alfinetes secretos (visivel: false) e editar/apagar qualquer um.
import { sessaoAtual, salvarDados, comFila, lerJson, emitir, novoId, erro } from "../../../../../lib/servidor";
import { lerMapas } from "../../../../../lib/mapas";

export const dynamic = "force-dynamic";

const clamp01 = (v) => Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 10000) / 10000;
const corValida = (c) => (/^#[0-9a-f]{6}$/i.test(String(c || "")) ? c : "#d8ab54");

export async function POST(req, { params }) {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const corpo = await lerJson(req);
  if (!corpo || !String(corpo.rotulo || "").trim()) return erro("Informe um título para o alfinete", 400);

  return comFila("mapas", () => {
    const estado = lerMapas();
    const m = estado.mapas.find((x) => x.id === params.id);
    if (!m) return erro("Mapa não encontrado", 404);
    const liberado = m.visivel !== false && (m.liberado === true || estado.ativoId === m.id);
    if (!s.mestre && !liberado) return erro("Este mapa ainda não foi revelado", 403);

    const pin = {
      id: novoId(),
      x: clamp01(corpo.x ?? 0.5),
      y: clamp01(corpo.y ?? 0.5),
      rotulo: String(corpo.rotulo).trim().slice(0, 80),
      nota: String(corpo.nota || "").trim().slice(0, 600),
      icone: String(corpo.icone || "pin").slice(0, 32),
      cor: corValida(corpo.cor),
      autor: s.quem,
      autorNome: String(s.nome || (s.mestre ? "Mestre" : "Jogador")).slice(0, 48),
      visivel: s.mestre ? corpo.visivel !== false : true,
      criadoEm: new Date().toISOString(),
    };
    m.pins = [...(m.pins || []), pin];
    m.versao = (Number(m.versao) || 1) + 1;
    salvarDados("mapas", estado, { emitirEvento: false });
    emitir({ tipo: "mapa_mudou", id: m.id, versao: m.versao });
    return Response.json({ ok: true, pin }, { status: 201 });
  });
}

export async function PATCH(req, { params }) {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const corpo = await lerJson(req);
  if (!corpo?.pinId) return erro("Informe o alfinete", 400);

  return comFila("mapas", () => {
    const estado = lerMapas();
    const m = estado.mapas.find((x) => x.id === params.id);
    if (!m) return erro("Mapa não encontrado", 404);
    const idx = (m.pins || []).findIndex((p) => p.id === corpo.pinId);
    if (idx < 0) return erro("Alfinete não encontrado", 404);
    const atual = m.pins[idx];
    if (!s.mestre && atual.autor !== s.quem) return erro("Você só pode editar seus próprios alfinetes", 403);

    m.pins[idx] = {
      ...atual,
      ...(corpo.rotulo !== undefined ? { rotulo: String(corpo.rotulo).trim().slice(0, 80) } : {}),
      ...(corpo.nota !== undefined ? { nota: String(corpo.nota).trim().slice(0, 600) } : {}),
      ...(corpo.icone !== undefined ? { icone: String(corpo.icone).slice(0, 32) } : {}),
      ...(corpo.cor !== undefined ? { cor: corValida(corpo.cor) } : {}),
      ...(corpo.x !== undefined ? { x: clamp01(corpo.x) } : {}),
      ...(corpo.y !== undefined ? { y: clamp01(corpo.y) } : {}),
      ...(s.mestre && corpo.visivel !== undefined ? { visivel: !!corpo.visivel } : {}),
    };
    m.versao = (Number(m.versao) || 1) + 1;
    salvarDados("mapas", estado, { emitirEvento: false });
    emitir({ tipo: "mapa_mudou", id: m.id, versao: m.versao });
    return Response.json({ ok: true, pin: m.pins[idx] });
  });
}

export async function DELETE(req, { params }) {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const pinId = new URL(req.url).searchParams.get("pinId");
  if (!pinId) return erro("Informe pinId", 400);

  return comFila("mapas", () => {
    const estado = lerMapas();
    const m = estado.mapas.find((x) => x.id === params.id);
    if (!m) return erro("Mapa não encontrado", 404);
    const alvo = (m.pins || []).find((p) => p.id === pinId);
    if (!alvo) return erro("Alfinete não encontrado", 404);
    if (!s.mestre && alvo.autor !== s.quem) return erro("Você só pode apagar seus próprios alfinetes", 403);

    m.pins = (m.pins || []).filter((p) => p.id !== pinId);
    m.versao = (Number(m.versao) || 1) + 1;
    salvarDados("mapas", estado, { emitirEvento: false });
    emitir({ tipo: "mapa_mudou", id: m.id, versao: m.versao });
    return Response.json({ ok: true });
  });
}
