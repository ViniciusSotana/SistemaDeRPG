// Baixa e otimiza os mapas limpos (sem spoilers) do Atlas de Baróvia para data/mapas-originais/
// Redimensiona mapas enormes (4K/8K) para no máximo 2400px para carregamento rápido em celulares.
import fs from "fs";
import path from "path";
import sharp from "sharp";

const DESTINO = path.join(process.cwd(), "data", "mapas-originais");
fs.mkdirSync(DESTINO, { recursive: true });

const MAPAS = [
  // Vale de Baróvia
  { arquivo: "barovia-vale-oficial.webp", max: 2600, urls: ["https://raw.githubusercontent.com/OakandIvy/Curse-of-Strahd-Maps-stuff/main/Barovia%20Map.webp"] },
  { arquivo: "barovia-regional.jpg", max: 2400, urls: ["https://i.imgur.com/LFrWohI.jpg"] },

  // Vilas & Cidades
  { arquivo: "vila-barovia.webp", max: 2400, urls: ["https://raw.githubusercontent.com/q-datum/dungeonslab-gothic-maps-pack/master/assets/maps/barovia-town.webp"] },
  { arquivo: "cidade-nevoa.jpg", max: 2200, urls: ["https://raw.githubusercontent.com/Enter-Ravenloft/maps/main/city/Misty_Town.jpg"] },
  { arquivo: "praca-gotica.webp", max: 2400, urls: ["https://raw.githubusercontent.com/astvictor92/Master_Goose_Vallaki/main/Vallaki/assets/scene/Gothic-City-Town-Square_4k_NoGrid_50x40_82PPI%20%5BGloom%2C%20Sun%20Effigy%5D.jpg"] },
  { arquivo: "portoes-cidade.webp", max: 2200, urls: ["https://raw.githubusercontent.com/astvictor92/Master_Goose_Vallaki/main/CityGates/assets/scene/Gothic-City-Gates_8k_NoGrid_30x40_204PPI%20%5BGloom%2C%20Fog%5D.webp"] },
  { arquivo: "cidade-pergaminho.jpg", max: 2400, urls: ["https://upload.wikimedia.org/wikipedia/commons/d/de/Weinheim_%28Merian%29_1645.jpg"] },

  // Igrejas & Catedrais
  { arquivo: "igreja-gotica.webp", max: 2400, urls: ["https://raw.githubusercontent.com/astvictor92/Master_Goose_Vallaki/main/StAndral/assets/scene/The-Gothic-City-Church_4k_NoGrid_50x40_81PPI%20%5BGloom%2C%201st%20Floor%2C%20Fog%5D.webp"] },
  { arquivo: "catedral-abandonada.jpg", max: 2200, urls: ["https://raw.githubusercontent.com/Enter-Ravenloft/maps/main/temples/Great_Cathedral_abandoned.jpg"] },

  // Estradas & Pontes
  { arquivo: "encruzilhada-nevoa.webp", max: 2400, urls: ["https://raw.githubusercontent.com/astvictor92/Master_Goose_Way_to_Vallaki/main/assets/scenes/Crossroad/Crossroad_8k_40x30%5BGloom%2C%20Fog%5D.jpg"] },
  { arquivo: "ponte-garganta.webp", max: 2200, urls: ["https://raw.githubusercontent.com/astvictor92/Master_Goose_Way_to_Vallaki/main/assets/scenes/Falls-Bridge_8k_NoGrid_30x60_136PPI%20%5BDark%20Fairytale%2C%20Fog%5D.webp"] },
  { arquivo: "estrada-ponte.jpg", max: 2400, urls: ["https://raw.githubusercontent.com/Enter-Ravenloft/maps/main/roads/road-and-bridge-64X38.jpg"] },
  { arquivo: "estrada-floresta-neblina.jpg", max: 2200, urls: ["https://raw.githubusercontent.com/Enter-Ravenloft/maps/main/forest/Foggy_Bandit_Road.jpg"] },

  // Cemitérios & Ermos
  { arquivo: "cemiterio-barovia.jpg", max: 2200, urls: ["https://raw.githubusercontent.com/Enter-Ravenloft/maps/main/cemetery/Barovian_Graveyard.jpg"] },
  { arquivo: "entrada-mausoleu.jpg", max: 2200, urls: ["https://raw.githubusercontent.com/Enter-Ravenloft/maps/main/cemetery/Outside_the_Mausoleum.jpg"] },
  { arquivo: "pantano-nebuloso.webp", max: 2400, urls: ["https://raw.githubusercontent.com/ReaperXXVII/ravenloftmaps/main/assets/maps/Berez/Swamp/Swamp%27s_Edge_Day.jpg"] },
  { arquivo: "acampamento-lago.jpg", max: 2200, urls: ["https://raw.githubusercontent.com/Enter-Ravenloft/maps/main/water/Lakeside_Camp.jpg"] },

  // Interiores (Tavernas, Mansões, Criptas & Castelo)
  { arquivo: "mansao-nobre.webp", max: 2200, urls: ["https://raw.githubusercontent.com/astvictor92/Master_Goose_Vallaki/main/BurgomasterManor/assets/scene/Baron%27s-Mansion_4k_NoGrid_30x40_102PPI%20%5BDark%20Fairytale%2C%201st%20Floor%2C%20Fog%5D.webp"] },
  { arquivo: "cripta-circular.jpg", max: 2200, urls: ["https://raw.githubusercontent.com/Enter-Ravenloft/maps/main/dungeons/Circular_Dungeon.jpg"] },
];

async function baixarEOtimizar(item) {
  const dest = path.join(DESTINO, item.arquivo);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 40 * 1024) {
    return { status: "skip", arquivo: item.arquivo, kb: Math.round(fs.statSync(dest).size / 1024) };
  }
  const ext = path.extname(item.arquivo).toLowerCase();
  for (const url of item.urls) {
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": "RPG-Atlas-Downloader/1.0" },
        redirect: "follow",
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const raw = Buffer.from(await r.arrayBuffer());
      if (raw.length < 30 * 1024) throw new Error(`Arquivo pequeno (${raw.length}B)`);

      let pipe = sharp(raw, { limitInputPixels: false }).resize({
        width: item.max,
        height: item.max,
        fit: "inside",
        withoutEnlargement: true,
      });
      const out = ext === ".webp"
        ? await pipe.webp({ quality: 84, effort: 4 }).toBuffer()
        : await pipe.jpeg({ quality: 84, mozjpeg: true }).toBuffer();

      fs.writeFileSync(dest, out);
      return { status: "ok", arquivo: item.arquivo, kb: Math.round(out.length / 1024) };
    } catch (e) {
      return { status: "fail", arquivo: item.arquivo, erro: e.message };
    }
  }
}

async function main() {
  let idx = 0, ok = 0, skip = 0, fail = 0;
  async function worker() {
    while (idx < MAPAS.length) {
      const my = MAPAS[idx++];
      const r = await baixarEOtimizar(my);
      if (r.status === "ok") { ok++; console.log(`[OK] ${r.arquivo} (${r.kb} KB)`); }
      else if (r.status === "skip") { skip++; console.log(`[SKIP] ${r.arquivo} (${r.kb} KB)`); }
      else { fail++; console.warn(`[FALHA] ${r.arquivo}: ${r.erro}`); }
    }
  }
  await Promise.all(Array.from({ length: 4 }, () => worker()));
  const totalArquivos = fs.readdirSync(DESTINO).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f)).length;
  console.log(`\nResumo Atlas: ${ok} novos, ${skip} já existiam, ${fail} falha(s). Total em data/mapas-originais: ${totalArquivos}`);
}

main();
