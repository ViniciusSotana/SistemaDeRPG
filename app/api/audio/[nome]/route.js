// /api/audio/<nome> — streaming de áudio com suporte a HTTP Range (206 Partial Content).
// Obrigatório para Safari iOS tocar, fazer loop e controlar seek em arquivos de áudio.
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { PASTA_AUDIO, sessaoAtual, erro } from "../../../../lib/servidor";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TIPOS = {
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  webm: "audio/webm",
  wav: "audio/wav",
  opus: "audio/ogg; codecs=opus",
};

function resolver(nome) {
  if (!/^[a-f0-9]{16}\.(mp3|ogg|m4a|webm|wav|opus)$/.test(nome)) return null;
  const caminho = path.join(PASTA_AUDIO, nome);
  if (!fs.existsSync(caminho)) return null;
  const ext = path.extname(nome).slice(1);
  return { caminho, stat: fs.statSync(caminho), tipo: TIPOS[ext] || "application/octet-stream" };
}

export async function HEAD(req, { params }) {
  if (!sessaoAtual()) return erro("Não autorizado", 401);
  const info = resolver(params.nome);
  if (!info) return erro("Não encontrado", 404);
  return new Response(null, {
    status: 200,
    headers: {
      "Content-Type": info.tipo,
      "Content-Length": String(info.stat.size),
      "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}

export async function GET(req, { params }) {
  if (!sessaoAtual()) return erro("Não autorizado", 401);
  const info = resolver(params.nome);
  if (!info) return erro("Não encontrado", 404);

  const total = info.stat.size;
  const range = req.headers.get("range");
  const headersBase = {
    "Content-Type": info.tipo,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=31536000, immutable",
  };

  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    if (!match) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(total - 1, parseInt(match[2], 10)) : total - 1;
    if (start >= total || end < start) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    }
    const stream = Readable.toWeb(fs.createReadStream(info.caminho, { start, end }));
    return new Response(stream, {
      status: 206,
      headers: {
        ...headersBase,
        "Content-Range": `bytes ${start}-${end}/${total}`,
        "Content-Length": String(end - start + 1),
      },
    });
  }

  const stream = Readable.toWeb(fs.createReadStream(info.caminho));
  return new Response(stream, {
    status: 200,
    headers: { ...headersBase, "Content-Length": String(total) },
  });
}

export async function DELETE(req, { params }) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre apaga áudios", 403);
  const info = resolver(params.nome);
  if (!info) return erro("Não encontrado", 404);
  fs.unlinkSync(info.caminho);
  return Response.json({ ok: true });
}
