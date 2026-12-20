// Imagem do mapa:
// - Mestre: recebe a imagem original limpa.
// - Jogador: recebe a imagem achatada com nuvens góticas (sharp) para qualquer mapa
//   que esteja ativo OU já tenha sido liberado no Atlas (liberado: true).
import { sessaoAtual, erro } from "../../../../../lib/servidor";
import { lerMapas } from "../../../../../lib/mapas";
import { imagemDoMapa } from "../../../../../lib/mapa-protegido";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req, { params }) {
  const sessao = sessaoAtual();
  if (!sessao) return erro("Escolha quem você é primeiro", 401);

  const estado = lerMapas();
  const mapa = estado.mapas.find((m) => m.id === params.id);
  if (!mapa) return erro("Mapa não encontrado", 404);

  const liberadoParaJogador = mapa.visivel !== false && (mapa.liberado === true || estado.ativoId === mapa.id);
  if (!sessao.mestre && !liberadoParaJogador) {
    return erro("Este mapa ainda não foi revelado", 404);
  }

  try {
    const { buffer, contentType } = await imagemDoMapa(mapa, { mestre: sessao.mestre });
    return new Response(buffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.length),
        "Cache-Control": sessao.mestre ? "private, no-store" : "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Vary": "Cookie",
      },
    });
  } catch (e) {
    console.error("Falha ao renderizar mapa:", e);
    return erro("Não foi possível carregar este mapa", 500);
  }
}
