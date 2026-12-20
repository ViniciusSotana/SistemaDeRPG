import fs from "fs";
import path from "path";
import { MAGIAS_EXTRAS_SUBCLASSE } from "./subclasses";

const normalizar = (valor) => String(valor || "")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/\s+/g, " ")
  .trim();

let catalogoBase = null;
function lerCatalogoBase() {
  if (catalogoBase) return catalogoBase;
  const arquivo = path.join(process.cwd(), "lib", "magias-srd.json");
  catalogoBase = JSON.parse(fs.readFileSync(arquivo, "utf8"));
  const ids = new Set(catalogoBase.map((m) => m.id));
  catalogoBase = [
    ...catalogoBase,
    ...MAGIAS_EXTRAS_SUBCLASSE.filter((m) => !ids.has(m.id)),
  ];
  return catalogoBase;
}

// Resolve nomes informados no level-up por correspondência exata, para não
// adicionar silenciosamente uma magia parecida ou incorreta ao grimório.
export function resolverMagiasEscolhidas(texto, personalizadas = [], classe = "") {
  const termos = [...new Set(String(texto || "")
    .split(/[\n,;]+/)
    .map((x) => x.trim())
    .filter(Boolean))];
  if (!termos.length) return { ids: [], naoEncontradas: [], incompativeis: [] };

  const catalogo = [...lerCatalogoBase(), ...(Array.isArray(personalizadas) ? personalizadas : [])];
  const aliases = new Map();
  for (const magia of catalogo) {
    if (!magia?.id) continue;
    for (const nome of [magia.id, magia.nome, magia.nomeEn]) {
      const chave = normalizar(nome);
      if (chave && !aliases.has(chave)) aliases.set(chave, magia.id);
    }
  }

  const porId = new Map();
  for (const magia of catalogo) if (magia?.id && !porId.has(magia.id)) porId.set(magia.id, magia);
  const classeNormalizada = normalizar(classe);
  const ids = [];
  const naoEncontradas = [];
  const incompativeis = [];
  for (const termo of termos) {
    const id = aliases.get(normalizar(termo));
    if (!id) {
      naoEncontradas.push(termo);
      continue;
    }
    const magia = porId.get(id);
    const classes = Array.isArray(magia?.classes) ? magia.classes.map(normalizar) : [];
    if (classeNormalizada && classes.length && !classes.some((nome) => nome === classeNormalizada || nome.includes(classeNormalizada) || classeNormalizada.includes(nome))) {
      incompativeis.push(termo);
      continue;
    }
    ids.push(id);
  }
  return { ids: [...new Set(ids)], naoEncontradas, incompativeis };
}
