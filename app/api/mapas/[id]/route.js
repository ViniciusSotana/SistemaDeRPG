// /api/mapas/<id> — atualizar propriedades, ativar/liberar no Atlas, tokens, pins, desfazer, resetar nuvens ou apagar (só Mestre).
import { sessaoAtual, salvarDados, comFila, lerJson, emitir, erro } from "../../../../lib/servidor";
import { lerMapas, urlImagemMapa } from "../../../../lib/mapas";

export const dynamic = "force-dynamic";

export async function PATCH(req, { params }) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre altera mapas", 403);
  const corpo = await lerJson(req);
  if (!corpo) return erro("JSON inválido", 400);

  return comFila("mapas", () => {
    const estado = lerMapas();
    const pos = estado.mapas.findIndex((m) => m.id === params.id);
    if (pos < 0) return erro("Mapa não encontrado", 404);
    const m = estado.mapas[pos];

    if (corpo.ativar === true) {
      estado.ativoId = m.id;
      // Ao colocar um mapa em cena para o grupo, ele fica automaticamente salvo no Atlas do jogador!
      if (corpo.liberar !== false) m.liberado = true;
    }
    if (corpo.ativar === false && estado.ativoId === m.id) estado.ativoId = null;
    if (corpo.liberado !== undefined) m.liberado = !!corpo.liberado;
    if (corpo.nome !== undefined) m.nome = String(corpo.nome).slice(0, 120);
    if (corpo.categoria !== undefined) m.categoria = String(corpo.categoria).slice(0, 32);
    if (corpo.visivel !== undefined) m.visivel = !!corpo.visivel;
    if (corpo.cobertoInicial !== undefined) m.cobertoInicial = !!corpo.cobertoInicial;
    if (Array.isArray(corpo.tracos)) m.tracos = corpo.tracos;
    if (corpo.grupo !== undefined) m.grupo = corpo.grupo;
    if (Array.isArray(corpo.pins)) m.pins = corpo.pins;
    if (Array.isArray(corpo.tokens)) m.tokens = corpo.tokens;
    if (corpo.acao === "cobrir_tudo") { m.cobertoInicial = true; m.tracos = []; }
    if (corpo.acao === "revelar_tudo") { m.cobertoInicial = false; m.tracos = []; m.liberado = true; }
    if (corpo.acao === "desfazer") { m.tracos = (m.tracos || []).slice(0, -1); }

    m.versao = (Number(m.versao) || 1) + 1;
    salvarDados("mapas", estado, { emitirEvento: false });
    emitir({ tipo: "mapa_mudou", id: m.id, versao: m.versao });
    return Response.json({
      estado: { ...estado, mapas: estado.mapas.map((item) => ({ ...item, imagemUrl: urlImagemMapa(item, false) })) },
      mapa: { ...m, imagemUrl: urlImagemMapa(m, false) },
    });
  });
}

export async function DELETE(req, { params }) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre apaga mapas", 403);
  return comFila("mapas", () => {
    const estado = lerMapas();
    estado.mapas = estado.mapas.filter((m) => m.id !== params.id);
    if (estado.ativoId === params.id) estado.ativoId = estado.mapas[0]?.id || null;
    salvarDados("mapas", estado, { emitirEvento: false });
    emitir({ tipo: "mapa_mudou", id: params.id, versao: Date.now() });
    return Response.json({ ok: true });
  });
}
