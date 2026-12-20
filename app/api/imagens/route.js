// /api/imagens — recebe uma imagem enviada pelo app e guarda em data/imagens.
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { PASTA_IMAGENS, sessaoAtual, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

const TIPOS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
const LIMITE_JOGADOR = 5 * 1024 * 1024; // 5 MB
const LIMITE_MESTRE = 20 * 1024 * 1024; // 20 MB (mapas em alta resolução)

export async function POST(req) {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const form = await req.formData().catch(() => null);
  const arquivo = form?.get("imagem");
  if (!arquivo || typeof arquivo === "string") return erro("Nenhuma imagem enviada", 400);
  const ext = TIPOS[arquivo.type];
  if (!ext) return erro("Formato não suportado (use JPG, PNG, WEBP ou GIF)", 400);
  const limite = s.mestre ? LIMITE_MESTRE : LIMITE_JOGADOR;
  if (arquivo.size > limite) return erro(`Imagem grande demais (máximo ${s.mestre ? 20 : 5} MB)`, 400);

  const nome = `${crypto.randomBytes(8).toString("hex")}.${ext}`;
  fs.mkdirSync(PASTA_IMAGENS, { recursive: true });
  fs.writeFileSync(path.join(PASTA_IMAGENS, nome), Buffer.from(await arquivo.arrayBuffer()));
  return Response.json({ url: `/api/imagens/${nome}` }, { status: 201 });
}
