// Baixa os 6 mapas reais em alta resolução para public/mapas/ (offline, zero CORS, zero spoilers).
import fs from "fs";
import path from "path";

const DESTINO = path.join(process.cwd(), "public", "mapas");
fs.mkdirSync(DESTINO, { recursive: true });

const MAPAS = [
  {
    arquivo: "barovia-regional.jpg",
    urls: ["https://i.imgur.com/LFrWohI.jpg"],
    nome: "Baróvia Regional (Sem Rótulos)",
  },
  {
    arquivo: "estrada-floresta.jpg",
    urls: ["https://i.imgur.com/xjnVCUk.jpg", "https://i.imgur.com/IQq6dXJ.jpg"],
    nome: "Estrada na Floresta Sombria",
  },
  {
    arquivo: "taverna-noite.jpg",
    urls: [
      "https://raw.githubusercontent.com/matthewbstroud/sdnd-strahd-adv/master/images/maps/tavern_night.jpg",
      "https://i.imgur.com/fmlgmoi.jpeg",
    ],
    nome: "Taverna Medieval à Noite",
  },
  {
    arquivo: "cripta-masmorra.jpg",
    urls: ["https://i.imgur.com/TD0Ljnw.jpg", "https://i.imgur.com/lNKs39l.jpg"],
    nome: "Cripta / Masmorra de Pedra",
  },
  {
    arquivo: "mansao-gotica.jpg",
    urls: [
      "https://raw.githubusercontent.com/Zeitcatcher/Zeitgeist-Battlemaps/main/docs/images/izudin-manor-ground.jpg",
    ],
    nome: "Mansão Gótica (Térreo)",
  },
  {
    arquivo: "castelo-salao.jpg",
    urls: ["https://i.imgur.com/cxuV0P1.jpg"],
    nome: "Fortaleza / Castelo Gótico",
  },
];

async function baixarUrl(url, destino) {
  const res = await fetch(url, {
    headers: { "User-Agent": "RPG-Asset-Downloader/1.0 (tabletop companion)" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = res.headers.get("content-type") || "";
  if (ct && !ct.includes("image")) throw new Error(`Content-Type inesperado: ${ct}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 50 * 1024) throw new Error(`Arquivo muito pequeno (${buf.length} bytes)`);
  fs.writeFileSync(destino, buf);
  return buf.length;
}

async function main() {
  let ok = 0;
  let falhas = 0;
  for (const m of MAPAS) {
    const dest = path.join(DESTINO, m.arquivo);
    if (fs.existsSync(dest) && fs.statSync(dest).size >= 50 * 1024) {
      const kb = Math.round(fs.statSync(dest).size / 1024);
      console.log(`[SKIP] ${m.arquivo} (${kb} KB)`);
      ok++;
      continue;
    }
    let sucesso = false;
    for (const url of m.urls) {
      for (let tentativa = 1; tentativa <= 2; tentativa++) {
        try {
          const bytes = await baixarUrl(url, dest);
          console.log(`[OK] ${m.arquivo} — ${m.nome} (${Math.round(bytes / 1024)} KB)`);
          ok++;
          sucesso = true;
          break;
        } catch (err) {
          console.warn(`[RETRY ${tentativa}] ${m.arquivo} (${url}): ${err.message}`);
          await new Promise((r) => setTimeout(r, 800));
        }
      }
      if (sucesso) break;
    }
    if (!sucesso) {
      console.error(`[FALHA] ${m.arquivo} — ${m.nome}`);
      falhas++;
    }
  }
  console.log(`\nResumo mapas: ${ok}/${MAPAS.length} baixados (${falhas} falha(s)).`);
  if (falhas > 2) process.exitCode = 1;
}

main();
