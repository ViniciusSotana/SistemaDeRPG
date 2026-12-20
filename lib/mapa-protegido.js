// Renderizador de Névoa com Nuvens Góticas no Servidor (sharp).
// - Corrige definitivamente o bug de "argolas concêntricas": cada traço é uma polyline sólida
//   arredondada (sem gradiente branco sobrescrevendo o buraco preto!).
// - Aplica blur Gaussiano real na máscara para bordas macias e orgânicas.
// - Gera textura de nuvens góticas 100% OPACAS (zero contorno do mapa vazando!).
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { PASTA_DADOS, PASTA_IMAGENS } from "./servidor";
import { PASTA_MAPAS_ORIGINAIS } from "./mapas";

const cache = globalThis.__mesaMapasRenderizados || (globalThis.__mesaMapasRenderizados = new Map());
const cacheNuvens = globalThis.__mesaTexturaNuvens || (globalThis.__mesaTexturaNuvens = new Map());

export function resolverImagemOriginal(url) {
  const valor = String(url || "");
  if (valor.startsWith("privado:")) {
    const nome = path.basename(valor.slice("privado:".length));
    if (!/^[a-z0-9._-]+\.(jpg|jpeg|png|webp|gif)$/i.test(nome)) return null;
    return path.join(PASTA_MAPAS_ORIGINAIS, nome);
  }
  const m = /^\/api\/imagens\/([a-f0-9]{16}\.(jpg|png|webp|gif))$/i.exec(valor);
  if (m) return path.join(PASTA_IMAGENS, m[1]);
  return null;
}

function n(v, padrao = 0) {
  const x = Number(v);
  return Number.isFinite(x) ? x : padrao;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, n(v, 0)));
}

// Gera uma textura de nuvens/brumas góticas 100% OPACA em tons de ardósia, cinza-azulado e violeta sombrio.
async function obterTexturaNuvens(width, height) {
  const w = Math.max(64, Math.min(1600, Math.round(width)));
  const h = Math.max(64, Math.min(1600, Math.round(height)));
  const chave = `${w}x${h}`;
  if (cacheNuvens.has(chave)) return cacheNuvens.get(chave);

  // Gera puffs suaves de nuvens em camadas + ruído fractal para aparência de bruma ilustrada
  const puffs = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 65; i++) {
    const cx = Math.round(rand() * w);
    const cy = Math.round(rand() * h);
    const rx = Math.round((0.08 + rand() * 0.16) * Math.max(w, h));
    const ry = Math.round(rx * (0.55 + rand() * 0.35));
    const tom = i % 3 === 0 ? "#2d2a3d" : i % 3 === 1 ? "#201e2c" : "#3a364d";
    const op = (0.35 + rand() * 0.35).toFixed(2);
    puffs.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${tom}" opacity="${op}"/>`);
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="${Math.max(12, Math.round(Math.max(w, h) * 0.025))}"/>
      </filter>
      <radialGradient id="vig" cx="50%" cy="50%" r="72%">
        <stop offset="0%" stop-color="#191622"/>
        <stop offset="100%" stop-color="#0b0810"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#vig)"/>
    <g filter="url(#soft)">${puffs.join("")}</g>
    <g filter="url(#soft)" opacity="0.45">
      ${Array.from({ length: 24 }, () => {
        const cx = Math.round(rand() * w);
        const cy = Math.round(rand() * h);
        const r = Math.round((0.04 + rand() * 0.09) * Math.max(w, h));
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#4c4763" opacity="0.32"/>`;
      }).join("")}
    </g>
  </svg>`;

  const buf = await sharp(Buffer.from(svg)).ensureAlpha().png().toBuffer();
  cacheNuvens.set(chave, buf);
  while (cacheNuvens.size > 6) cacheNuvens.delete(cacheNuvens.keys().next().value);
  return buf;
}

// Constrói o alfa da névoa: 255 (branco) = nuvem opaca, 0 (preto) = mapa revelado!
async function gerarAlfaNevoa(mapa, width, height) {
  const coberto = mapa.cobertoInicial !== false;
  const base = Math.max(width, height);
  const formas = [];

  for (const t of mapa.tracos || []) {
    const cor = t.modo === "cobrir" ? "#ffffff" : "#000000";
    if (t.tipo === "retangulo") {
      const x = Math.min(clamp01(t.x1), clamp01(t.x2)) * width;
      const y = Math.min(clamp01(t.y1), clamp01(t.y2)) * height;
      const w = Math.abs(clamp01(t.x2) - clamp01(t.x1)) * width;
      const h = Math.abs(clamp01(t.y2) - clamp01(t.y1)) * height;
      const rx = Math.min(28, Math.min(w, h) * 0.12);
      formas.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${rx.toFixed(1)}" fill="${cor}"/>`);
      continue;
    }

    const pts = (Array.isArray(t.pontos) ? t.pontos : [])
      .slice(0, 800)
      .filter((p) => Array.isArray(p) && p.length >= 2)
      .map((p) => [clamp01(p[0]) * width, clamp01(p[1]) * height]);

    if (!pts.length) continue;
    const raio = Math.max(8, Math.min(0.3, n(t.raio, 0.055)) * base);
    if (pts.length === 1) {
      formas.push(`<circle cx="${pts[0][0].toFixed(1)}" cy="${pts[0][1].toFixed(1)}" r="${raio.toFixed(1)}" fill="${cor}"/>`);
    } else {
      const d = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
      formas.push(`<polyline points="${d}" fill="none" stroke="${cor}" stroke-width="${(raio * 2).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }

  const svgMask = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="${coberto ? "#ffffff" : "#000000"}"/>
    ${formas.join("")}
  </svg>`;

  const blurSigma = Math.max(6, Math.min(28, base * 0.014));
  // Transforma luminância cinza (0..255) no canal alfa via extractChannel + blur
  const rawGray = await sharp(Buffer.from(svgMask))
    .grayscale()
    .blur(blurSigma)
    .raw()
    .toBuffer();

  return rawGray;
}

export async function imagemDoMapa(mapa, { mestre = false } = {}) {
  const source = resolverImagemOriginal(mapa.imagemUrl);
  if (!source || !fs.existsSync(source)) throw new Error("Arquivo original do mapa não encontrado");
  if (mestre) {
    const buffer = fs.readFileSync(source);
    const ext = path.extname(source).toLowerCase();
    const tipo = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : ext === ".gif" ? "image/gif" : "image/jpeg";
    return { buffer, contentType: tipo };
  }

  const chave = `${mapa.id}:v3:${Number(mapa.versao) || 1}`;
  const existente = cache.get(chave);
  if (existente) return existente;

  const meta = await sharp(source, { animated: false }).metadata();
  const origW = Math.max(1, meta.width || 1);
  const origH = Math.max(1, meta.height || 1);

  // Redimensiona saída do jogador para até 1800px (nitidez ótima e carregamento rápido)
  const scale = Math.min(1, 1800 / Math.max(origW, origH));
  const width = Math.max(1, Math.round(origW * scale));
  const height = Math.max(1, Math.round(origH * scale));

  // Caso especial: mapa 100% revelado (sem névoa e sem traços) -> entrega nítido direto!
  if (mapa.cobertoInicial === false && (!mapa.tracos || mapa.tracos.length === 0)) {
    const buffer = await sharp(source)
      .resize(width, height, { fit: "fill" })
      .webp({ quality: 86, effort: 4 })
      .toBuffer();
    const resultado = { buffer, contentType: "image/webp" };
    cache.set(chave, resultado);
    return resultado;
  }

  const [mapaBase, nuvensPng, alfaMask] = await Promise.all([
    sharp(source).resize(width, height, { fit: "fill" }).ensureAlpha().toBuffer(),
    obterTexturaNuvens(width, height),
    gerarAlfaNevoa(mapa, width, height),
  ]);

  // Aplica a máscara borrada diretamente no canal alfa das nuvens (100% opaco onde é branco, 0% onde é preto!)
  const nuvensRaw = await sharp(nuvensPng)
    .resize(width, height, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const pixels = width * height;
  for (let i = 0; i < pixels; i++) {
    nuvensRaw[i * 4 + 3] = alfaMask[i];
  }

  const overlayNuvens = await sharp(nuvensRaw, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer();

  const buffer = await sharp(mapaBase)
    .composite([{ input: overlayNuvens, blend: "over" }])
    .webp({ quality: 86, effort: 4 })
    .toBuffer();

  const resultado = { buffer, contentType: "image/webp" };
  cache.set(chave, resultado);
  while (cache.size > 12) cache.delete(cache.keys().next().value);
  return resultado;
}

export function isImagemMapaOriginal(url) {
  const esperado = String(url || "");
  if (!esperado) return false;
  try {
    const arquivo = path.join(PASTA_DADOS, "mapas.json");
    if (!fs.existsSync(arquivo)) return false;
    const estado = JSON.parse(fs.readFileSync(arquivo, "utf8"));
    return (estado.mapas || []).some((m) => m.imagemUrl === esperado);
  } catch {
    return false;
  }
}
