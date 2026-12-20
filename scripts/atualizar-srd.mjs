// Script para baixar os dados bulk do SRD 5.1 (5e-bits/5e-database, licença CC-BY-4.0)
// e salvar localmente em lib/ para uso 100% offline.
// Usa traduções PT-BR oficiais do repo (pt-BR/) e preserva as traduções PT-BR já em lib/magias-srd.json!
import fs from "fs";
import path from "path";

const BASE_EN = "https://raw.githubusercontent.com/5e-bits/5e-database/main/src/2014/en";
const BASE_PT = "https://raw.githubusercontent.com/5e-bits/5e-database/main/src/2014/pt-BR";
const DIR_LIB = path.join(process.cwd(), "lib");

const ESCOLA_PT = {
  Abjuration: "Abjuração", Divination: "Adivinhação", Conjuration: "Conjuração",
  Enchantment: "Encantamento", Evocation: "Evocação", Illusion: "Ilusão",
  Necromancy: "Necromancia", Transmutation: "Transmutação",
};
const CLASSE_PT = {
  Bard: "Bardo", Cleric: "Clérigo", Druid: "Druida", Paladin: "Paladino",
  Ranger: "Patrulheiro", Sorcerer: "Feiticeiro", Warlock: "Bruxo", Wizard: "Mago",
};
const CATEGORIA_PT = {
  Weapon: "Arma", Armor: "Armadura", "Adventuring Gear": "Itens Gerais",
  Tools: "Ferramentas", "Mounts and Vehicles": "Montarias e Veículos",
};
const RARIDADE_PT = {
  Common: "Comum", Uncommon: "Incomum", Rare: "Raro",
  "Very Rare": "Muito Raro", Legendary: "Lendário", Artifact: "Artefato", Varies: "Varia",
};
const MOEDA_PT = { cp: "PC", sp: "PP", ep: "PE", gp: "PO", pp: "PL" };

const pesParaMetros = (texto) =>
  String(texto || "").replace(/(\d+)\s*feet/gi, (_, n) => `${Math.round(Number(n) * 0.3 * 10) / 10} m`)
    .replace(/Touch/i, "Toque").replace(/Self/i, "Pessoal");

const lbParaKg = (lb) => (lb ? Math.round(Number(lb) * 0.45 * 10) / 10 : 0);

async function baixar(base, arquivo) {
  const url = `${base}/${arquivo}`;
  console.log(`Baixando ${arquivo}...`);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Falha ao baixar ${url}: HTTP ${r.status}`);
  return r.json();
}

function gravar(nome, dados) {
  const destino = path.join(DIR_LIB, nome);
  fs.writeFileSync(destino, JSON.stringify(dados), "utf8");
  console.log(`Salvo ${nome} (${dados.length} registros)`);
}

async function main() {
  const [spells, equipment, magicItems, dmgPt, propPt] = await Promise.all([
    baixar(BASE_EN, "5e-SRD-Spells.json"),
    baixar(BASE_EN, "5e-SRD-Equipment.json"),
    baixar(BASE_EN, "5e-SRD-Magic-Items.json"),
    baixar(BASE_PT, "5e-SRD-Damage-Types.json").catch(() => []),
    baixar(BASE_PT, "5e-SRD-Weapon-Properties.json").catch(() => []),
  ]);

  const mapaDano = Object.fromEntries(dmgPt.map((d) => [d.index, d.name.toLowerCase()]));
  const mapaProp = Object.fromEntries(propPt.map((p) => [p.index, p.name]));

  // 1) Mescla não-destrutiva de magias (preserva PT-BR existente em lib/magias-srd.json)
  const caminhoMagias = path.join(DIR_LIB, "magias-srd.json");
  const atuais = fs.existsSync(caminhoMagias) ? JSON.parse(fs.readFileSync(caminhoMagias, "utf8")) : [];
  const porId = new Map(atuais.map((m) => [m.id, m]));
  let adicionadas = 0;

  for (const s of spells) {
    if (porId.has(s.index)) continue;
    const novo = {
      id: s.index,
      nome: s.name,
      nomeEn: s.name,
      nivel: Number(s.level) || 0,
      escola: ESCOLA_PT[s.school?.name] || s.school?.name || "",
      classes: (s.classes || []).map((c) => CLASSE_PT[c.name] || c.name),
      tempo: s.casting_time || "",
      alcance: pesParaMetros(s.range || ""),
      componentes: (s.components || []).join(", "),
      duracao: s.duration || "",
      concentracao: !!s.concentration,
      ritual: !!s.ritual,
      resumo: (s.desc?.[0] || "").slice(0, 260),
      texto: s.desc || [],
    };
    if (s.material) novo.material = s.material;
    if (s.higher_level?.length) novo.niveisSuperiores = s.higher_level;
    if (s.dc?.dc_type?.name) novo.resistencia = s.dc.dc_type.name;
    if (s.damage?.damage_at_slot_level) novo.danoNiveis = s.damage.damage_at_slot_level;
    if (s.damage?.damage_at_character_level) novo.danoPersonagem = s.damage.damage_at_character_level;
    porId.set(s.index, novo);
    adicionadas++;
  }
  const todasMagias = [...porId.values()].sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, "pt-BR"));
  gravar("magias-srd.json", todasMagias);
  console.log(`Magias: ${atuais.length} preservadas, ${adicionadas} novas (níveis 6-9 etc.).`);

  // 2) Equipamentos (armas, armaduras, itens gerais)
  const equipLimpo = equipment.map((e) => {
    const catEn = e.equipment_category?.name || "Adventuring Gear";
    const obj = {
      id: e.index,
      nome: e.name,
      nomeEn: e.name,
      categoria: CATEGORIA_PT[catEn] || "Itens Gerais",
      subcategoria: e.weapon_category || e.armor_category || e.gear_category?.name || "",
      custo: e.cost ? `${e.cost.quantity} ${MOEDA_PT[e.cost.unit] || e.cost.unit.toUpperCase()}` : "",
      peso: lbParaKg(e.weight),
    };
    if (e.damage?.damage_dice) {
      obj.dano = e.damage.damage_dice;
      obj.tipoDano = mapaDano[e.damage.damage_type?.index] || e.damage.damage_type?.name?.toLowerCase() || "";
    }
    if (e.properties?.length) {
      obj.propriedades = e.properties.map((p) => mapaProp[p.index] || p.name).join(", ");
    }
    if (e.armor_class) {
      obj.ca = e.armor_class.base;
      obj.caDex = !!e.armor_class.dex_bonus;
      if (e.armor_class.max_bonus != null) obj.caMaxDex = e.armor_class.max_bonus;
    }
    if (e.desc?.length) obj.descricao = e.desc.join("\n").slice(0, 800);
    return obj;
  });
  gravar("equipamentos-srd.json", equipLimpo);

  // 3) Itens Mágicos
  const magicosLimpo = magicItems.map((m) => ({
    id: m.index,
    nome: m.name,
    nomeEn: m.name,
    categoria: CATEGORIA_PT[m.equipment_category?.name] || "Itens Gerais",
    raridade: RARIDADE_PT[m.rarity?.name] || m.rarity?.name || "",
    requerSintonizacao: (m.desc || []).some((l) => /requires attunement/i.test(l)),
    descricao: (m.desc || []).slice(1).join("\n").slice(0, 1200),
  }));
  gravar("itens-magicos-srd.json", magicosLimpo);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
