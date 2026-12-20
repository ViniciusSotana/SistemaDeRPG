// POST /api/audio/youtube — Baixa áudio direto de um link do YouTube para data/audio/
// usando bin/yt-dlp.exe standalone (zero FFmpeg, usa o próprio Node.js como JS runtime)
// e já registra a faixa automaticamente em data/som.json.
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { execFile } from "child_process";
import { promisify } from "util";
import { PASTA_AUDIO, comFila, emitir, erro, lerDados, lerJson, salvarDados, sessaoAtual } from "../../../../lib/servidor";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const execFileAsync = promisify(execFile);
const BIN_DIR = path.join(process.cwd(), "bin");
const YT_DLP_PATH = path.join(BIN_DIR, process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");
const YT_DLP_URL =
  process.platform === "win32"
    ? "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe"
    : "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp";

const HOSTS_PERMITIDOS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
]);

function validarUrlYoutube(raw) {
  try {
    const u = new URL(String(raw || "").trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!HOSTS_PERMITIDOS.has(u.hostname.toLowerCase())) return null;
    return u.toString();
  } catch {
    return null;
  }
}

async function garantirYtDlp() {
  if (fs.existsSync(YT_DLP_PATH) && fs.statSync(YT_DLP_PATH).size > 500_000) {
    return YT_DLP_PATH;
  }
  fs.mkdirSync(BIN_DIR, { recursive: true });
  const resp = await fetch(YT_DLP_URL, { redirect: "follow" });
  if (!resp.ok) throw new Error(`Falha ao baixar yt-dlp (HTTP ${resp.status})`);
  const buf = Buffer.from(await resp.arrayBuffer());
  fs.writeFileSync(YT_DLP_PATH, buf);
  if (process.platform !== "win32") fs.chmodSync(YT_DLP_PATH, 0o755);
  return YT_DLP_PATH;
}

export async function POST(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre baixa áudios do YouTube", 403);

  const corpo = await lerJson(req);
  if (!corpo?.url) return erro("Cole um link válido do YouTube", 400);

  const url = validarUrlYoutube(corpo.url);
  if (!url) return erro("URL inválida. Use apenas links do YouTube (youtube.com ou youtu.be).", 400);

  try {
    const ytDlp = await garantirYtDlp();
    fs.mkdirSync(PASTA_AUDIO, { recursive: true });
    const idHex = crypto.randomBytes(8).toString("hex");
    const modeloSaida = path.join(PASTA_AUDIO, `${idHex}.%(ext)s`);

    const args = [
      "--no-playlist",
      "-f", "bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio",
      "--max-filesize", "35M",
      "--js-runtimes", `node:${process.execPath}`,
      "--no-part",
      "--no-mtime",
      "--no-warnings",
      "--no-simulate",
      "--print", "after_move:%(title)s\t%(duration)s\t%(filepath)s",
      "-o", modeloSaida,
      url,
    ];

    const { stdout } = await execFileAsync(ytDlp, args, {
      timeout: 90_000,
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
    });

    const linhas = String(stdout || "")
      .trim()
      .split(/\r?\n/)
      .filter(Boolean);
    const ultima = linhas[linhas.length - 1] || "";
    const [tituloBruto, durBruto, caminhoBruto] = ultima.split("\t");

    let arquivoFinal = caminhoBruto && fs.existsSync(caminhoBruto) ? caminhoBruto : null;
    if (!arquivoFinal) {
      const candidato = fs
        .readdirSync(PASTA_AUDIO)
        .find((f) => f.startsWith(`${idHex}.`) && /\.(m4a|webm|mp3|ogg|wav|opus)$/i.test(f));
      if (candidato) arquivoFinal = path.join(PASTA_AUDIO, candidato);
    }
    if (!arquivoFinal || !fs.existsSync(arquivoFinal)) {
      return erro("Não foi possível salvar o áudio (arquivo pode exceder 35 MB ou vídeo restrito).", 422);
    }

    const nomeArquivo = path.basename(arquivoFinal);
    const urlLocal = `/api/audio/${nomeArquivo}`;
    const titulo = String(corpo.nome || tituloBruto || "Áudio do YouTube").trim().slice(0, 100);
    const duracao = Number(durBruto) || 0;
    const tipo = corpo.tipo === "oneshot" ? "oneshot" : "loop";
    const categoria = String(corpo.categoria || (tipo === "oneshot" ? "combate" : "musica")).slice(0, 30);

    const novaFaixa = {
      id: `yt-${idHex.slice(0, 10)}`,
      nome: titulo,
      tipo,
      categoria,
      icone: tipo === "oneshot" ? "alerta" : "som",
      url: urlLocal,
      origem: "youtube",
      duracao,
    };

    if (corpo.salvarNoCatalogo !== false) {
      await comFila("som", () => {
        const atual = lerDados("som", null);
        if (atual && Array.isArray(atual.faixas)) {
          atual.faixas.push(novaFaixa);
          atual.versao = (Number(atual.versao) || 0) + 1;
          salvarDados("som", atual, { emitirEvento: false });
          emitir({ tipo: "som_mudou", versao: atual.versao });
        }
      });
    }

    return Response.json({ ok: true, faixa: novaFaixa, url: urlLocal, titulo, duracao });
  } catch (e) {
    const msg = String(e?.stderr || e?.message || "Erro ao baixar áudio do YouTube");
    const resumo = msg.split(/\r?\n/).filter(Boolean).slice(-2).join(" — ").slice(0, 260);
    return erro(`Falha no download do YouTube: ${resumo}`, 500);
  }
}
