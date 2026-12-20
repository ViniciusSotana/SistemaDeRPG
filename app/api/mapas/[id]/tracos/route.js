// /api/mapas/<id>/tracos — adiciona traço de pincel OU retângulo de sala na névoa, ou emite Ping.
import { sessaoAtual, salvarDados, comFila, lerJson, emitir, novoId, erro } from "../../../../../lib/servidor";
import { lerMapas } from "../../../../../lib/mapas";

export const dynamic = "force-dynamic";

const clamp01 = (v) => Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 1000) / 1000;

export async function POST(req, { params }) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre edita a névoa", 403);
  const corpo = await lerJson(req);
  if (!corpo) return erro("JSON inválido", 400);

  if (corpo.ping) {
    emitir({
      tipo: "mapa_ping",
      mapaId: params.id,
      x: clamp01(corpo.x ?? 0.5),
      y: clamp01(corpo.y ?? 0.5),
      ts: Date.now(),
    });
    return Response.json({ ok: true });
  }

  return comFila("mapas", () => {
    const estado = lerMapas();
    const m = estado.mapas.find((x) => x.id === params.id);
    if (!m) return erro("Mapa não encontrado", 404);

    let traco;
    if (corpo.tipo === "retangulo") {
      const x1 = clamp01(corpo.x1);
      const y1 = clamp01(corpo.y1);
      const x2 = clamp01(corpo.x2);
      const y2 = clamp01(corpo.y2);
      if (Math.abs(x2 - x1) < 0.005 || Math.abs(y2 - y1) < 0.005) {
        return erro("Retângulo muito pequeno", 400);
      }
      traco = {
        id: novoId(),
        tipo: "retangulo",
        modo: corpo.modo === "cobrir" ? "cobrir" : "revelar",
        x1: Math.min(x1, x2),
        y1: Math.min(y1, y2),
        x2: Math.max(x1, x2),
        y2: Math.max(y1, y2),
      };
    } else {
      const pontos = Array.isArray(corpo.pontos)
        ? corpo.pontos.slice(0, 600).map((p) => [clamp01(p[0]), clamp01(p[1])])
        : [];
      if (!pontos.length) return erro("Traço vazio", 400);
      traco = {
        id: novoId(),
        tipo: "pincel",
        modo: corpo.modo === "cobrir" ? "cobrir" : "revelar",
        raio: Math.max(0.01, Math.min(0.3, Number(corpo.raio) || 0.05)),
        pontos,
      };
    }

    m.tracos = [...(m.tracos || []), traco];
    m.versao = (Number(m.versao) || 1) + 1;

    salvarDados("mapas", estado, { emitirEvento: false });
    emitir({ tipo: "mapa_mudou", id: m.id, versao: m.versao });
    return Response.json({ ok: true, traco, versao: m.versao });
  });
}
