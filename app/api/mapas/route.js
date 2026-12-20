// /api/mapas — Atlas Completo de Baróvia:
// - Mestre recebe todos os 24+ mapas com imagem original (névoa semitransparente desenhada localmente).
// - Jogadores recebem o mapa ativo E todos os mapas já liberados (liberado: true) — "nunca esquecem"!
// - Jogadores NUNCA recebem imagem original nem histórico da névoa (tracos).
import fs from "fs";
import path from "path";
import { sessaoAtual, salvarDados, comFila, lerJson, emitir, novoId, erro, PASTA_IMAGENS } from "../../../lib/servidor";
import { lerMapas, urlImagemMapa, PASTA_MAPAS_ORIGINAIS } from "../../../lib/mapas";

export const dynamic = "force-dynamic";

function mapaParaMestre(m) {
  return { ...m, imagemUrl: urlImagemMapa(m, false) };
}

function sanitizarPinPublico(p) {
  return {
    id: String(p.id || ""),
    x: Number(p.x) || 0,
    y: Number(p.y) || 0,
    rotulo: String(p.rotulo || "").slice(0, 80),
    nota: String(p.nota || "").slice(0, 600),
    icone: String(p.icone || "pin").slice(0, 32),
    cor: /^#[0-9a-f]{6}$/i.test(String(p.cor || "")) ? p.cor : "#d8ab54",
    autor: String(p.autor || ""),
    autorNome: String(p.autorNome || "").slice(0, 48),
    visivel: true,
  };
}

function mapaParaJogador(m) {
  return {
    id: m.id,
    nome: m.nome,
    categoria: m.categoria || "Interiores",
    imagemUrl: urlImagemMapa(m),
    cobertoInicial: false,
    liberado: true,
    tracos: [],
    grupo: m.grupo?.visivel ? {
      x: Number.isFinite(Number(m.grupo.x)) ? Number(m.grupo.x) : 0.5,
      y: Number.isFinite(Number(m.grupo.y)) ? Number(m.grupo.y) : 0.5,
      visivel: true,
    } : null,
    pins: (m.pins || []).filter((p) => p.visivel).map(sanitizarPinPublico),
    tokens: (m.tokens || []).filter((t) => t.visivel).map((t) => ({
      id: String(t.id || ""),
      nome: String(t.nome || "").slice(0, 32),
      sigla: String(t.sigla || "").slice(0, 3),
      cor: /^#[0-9a-f]{6}$/i.test(String(t.cor || "")) ? t.cor : "#777777",
      x: Number(t.x) || 0,
      y: Number(t.y) || 0,
      visivel: true,
    })),
    versao: m.versao || 1,
  };
}

function paraJogadores(estado) {
  const liberados = (estado.mapas || [])
    .filter((m) => m.visivel !== false && (m.liberado === true || m.id === estado.ativoId))
    .map(mapaParaJogador);
  const ativo = liberados.find((m) => m.id === estado.ativoId) || liberados[0] || null;
  return { ativoId: ativo?.id || null, ativo, mapas: liberados };
}

export async function GET() {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const estado = lerMapas();
  return Response.json(s.mestre
    ? { ...estado, mapas: estado.mapas.map(mapaParaMestre) }
    : paraJogadores(estado));
}

export async function POST(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre cria mapas", 403);
  const corpo = await lerJson(req);
  if (!corpo || !corpo.imagemUrl) return erro("Envie a imagem do mapa", 400);
  const url = String(corpo.imagemUrl);
  const origemUpload = /^\/api\/imagens\/([a-f0-9]{16}\.(jpg|png|webp|gif))$/i.exec(url);
  const origemPrivada = /^privado:([a-z0-9._-]+\.(jpg|jpeg|png|webp|gif))$/i.exec(url);
  if (!origemUpload && !origemPrivada) return erro("Origem de imagem inválida", 400);

  return comFila("mapas", () => {
    let imagemPrivada = url;
    if (origemUpload) {
      const arquivoOrigem = path.join(PASTA_IMAGENS, path.basename(origemUpload[1]));
      if (!fs.existsSync(arquivoOrigem)) return erro("A imagem enviada não foi encontrada", 404);
      fs.mkdirSync(PASTA_MAPAS_ORIGINAIS, { recursive: true });
      const nomePrivado = `mapa-${novoId()}.${origemUpload[2].toLowerCase()}`;
      fs.copyFileSync(arquivoOrigem, path.join(PASTA_MAPAS_ORIGINAIS, nomePrivado));
      imagemPrivada = `privado:${nomePrivado}`;
    } else {
      const nome = path.basename(origemPrivada[1]);
      if (!fs.existsSync(path.join(PASTA_MAPAS_ORIGINAIS, nome))) return erro("A imagem privada do mapa não foi encontrada", 404);
      imagemPrivada = `privado:${nome}`;
    }

    const estado = lerMapas();
    const novo = {
      id: novoId(),
      nome: String(corpo.nome || "Mapa").slice(0, 120),
      categoria: String(corpo.categoria || "Interiores").slice(0, 32),
      imagemUrl: imagemPrivada,
      cobertoInicial: corpo.cobertoInicial !== false,
      visivel: true,
      liberado: !!corpo.liberado,
      versao: 1,
      tracos: [],
      grupo: { x: 0.5, y: 0.5, visivel: false },
      pins: [],
      tokens: [],
      criadoEm: new Date().toISOString(),
    };
    estado.mapas.push(novo);
    estado.ativoId = novo.id;
    salvarDados("mapas", estado, { emitirEvento: false });
    emitir({ tipo: "mapa_mudou", id: novo.id, versao: 1 });
    return Response.json(mapaParaMestre(novo), { status: 201 });
  });
}
