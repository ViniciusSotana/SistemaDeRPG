// /api/audio — upload de faixas de áudio (.mp3, .ogg, .m4a, .webm, .wav) só pelo Mestre.
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { PASTA_AUDIO, sessaoAtual, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MIME_EXT = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/webm": "webm",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};
const EXTS_VALIDAS = new Set(["mp3", "ogg", "m4a", "webm", "wav"]);
const LIMITE = 30 * 1024 * 1024; // 30 MB

export async function POST(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre envia áudios", 403);

  const form = await req.formData().catch(() => null);
  const arquivo = form?.get("audio");
  if (!arquivo || typeof arquivo === "string") return erro("Nenhum arquivo enviado", 400);
  if (arquivo.size > LIMITE) return erro("Arquivo grande demais (máx. 30 MB)", 400);

  const extNome = path.extname(arquivo.name || "").replace(".", "").toLowerCase();
  const ext = MIME_EXT[arquivo.type] || (EXTS_VALIDAS.has(extNome) ? extNome : null);
  if (!ext) return erro("Use arquivos MP3, OGG, M4A, WEBM ou WAV", 400);

  fs.mkdirSync(PASTA_AUDIO, { recursive: true });
  const nome = `${crypto.randomBytes(8).toString("hex")}.${ext}`;
  const buffer = Buffer.from(await arquivo.arrayBuffer());
  fs.writeFileSync(path.join(PASTA_AUDIO, nome), buffer);
  return Response.json({ url: `/api/audio/${nome}`, nomeOriginal: arquivo.name || nome }, { status: 201 });
}
