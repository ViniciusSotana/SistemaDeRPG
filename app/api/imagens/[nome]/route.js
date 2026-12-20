// /api/imagens/<nome> — devolve uma imagem guardada.
import fs from "fs";
import path from "path";
import { PASTA_IMAGENS, sessaoAtual, erro } from "../../../../lib/servidor";
import { isImagemMapaOriginal } from "../../../../lib/mapa-protegido";

export const dynamic = "force-dynamic";

const TIPOS = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

export async function GET(req, { params }) {
  if (!sessaoAtual()) return erro("Escolha quem você é primeiro", 401);
  // Só aceita nomes gerados pelo próprio app (evita acessar outros arquivos do PC).
  const m = /^[a-f0-9]{16}\.(jpg|png|webp|gif)$/.exec(params.nome);
  if (!m) return erro("Não encontrado", 404);
  const url = `/api/imagens/${params.nome}`;
  if (!sessaoAtual().mestre && isImagemMapaOriginal(url)) return erro("Imagem protegida do mapa", 403);
  const caminho = path.join(PASTA_IMAGENS, params.nome);
  if (!fs.existsSync(caminho)) return erro("Não encontrado", 404);
  return new Response(fs.readFileSync(caminho), {
    headers: { "Content-Type": TIPOS[m[1]], "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
