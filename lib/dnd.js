// Dados fixos de D&D 5e usados na ficha.

export const ATRIBUTOS = [
  { id: "for", nome: "Força" },
  { id: "des", nome: "Destreza" },
  { id: "con", nome: "Constituição" },
  { id: "int", nome: "Inteligência" },
  { id: "sab", nome: "Sabedoria" },
  { id: "car", nome: "Carisma" },
];

export const PERICIAS = [
  { id: "acrobacia", nome: "Acrobacia", atr: "des" },
  { id: "adestrar", nome: "Adestrar Animais", atr: "sab" },
  { id: "arcanismo", nome: "Arcanismo", atr: "int" },
  { id: "atletismo", nome: "Atletismo", atr: "for" },
  { id: "atuacao", nome: "Atuação", atr: "car" },
  { id: "enganacao", nome: "Enganação", atr: "car" },
  { id: "furtividade", nome: "Furtividade", atr: "des" },
  { id: "historia", nome: "História", atr: "int" },
  { id: "intimidacao", nome: "Intimidação", atr: "car" },
  { id: "intuicao", nome: "Intuição", atr: "sab" },
  { id: "investigacao", nome: "Investigação", atr: "int" },
  { id: "medicina", nome: "Medicina", atr: "sab" },
  { id: "natureza", nome: "Natureza", atr: "int" },
  { id: "percepcao", nome: "Percepção", atr: "sab" },
  { id: "persuasao", nome: "Persuasão", atr: "car" },
  { id: "prestidigitacao", nome: "Prestidigitação", atr: "des" },
  { id: "religiao", nome: "Religião", atr: "int" },
  { id: "sobrevivencia", nome: "Sobrevivência", atr: "sab" },
];

export const CLASSES = ["Bárbaro", "Bardo", "Bruxo", "Clérigo", "Druida", "Feiticeiro", "Guerreiro", "Ladino", "Mago", "Monge", "Paladino", "Patrulheiro"];

export const MOEDAS = [
  { id: "pc", nome: "PC" },
  { id: "pp", nome: "PP" },
  { id: "pe", nome: "PE" },
  { id: "po", nome: "PO" },
  { id: "pl", nome: "PL" },
];

export function fichaNova(dono = "") {
  return {
    nome: "Novo personagem",
    dono,
    classe: "", nivel: 1, raca: "", antecedente: "", alinhamento: "", xp: 0,
    atributos: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
    resistencias: {},
    pericias: {}, // 0 = nada, 1 = proficiente, 2 = especialista
    ca: 10, deslocamento: "9 m", pvMax: 10, pvAtual: 10, pvTemp: 0, dadosVida: "1d8", dvTipo: 8, dvTotal: 1, dvAtuais: 1,
    inspiracao: false,
    condicoes: [], exaustao: 0,
    espacos: {}, concentracao: "", habilidades: [], recursosClasse: [],
    magiasConhecidas: [], magiasPreparadas: [],
    mortes: { sucessos: 0, falhas: 0 },
    ataques: [],
    moedas: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 },
    idiomas: "", equipamento: "", magias: "", caracteristicas: "",
    personalidade: "", ideais: "", vinculos: "", defeitos: "", historia: "",
  };
}

// Regiões de Baróvia, usadas em NPCs e Locais.
export const REGIOES = [
  "Vila de Baróvia", "Castelo Ravenloft", "Vallaki", "Krezk", "Abadia de Santa Markóvia",
  "Acampamento Vistani", "Lago Zarovich", "Velho Moedor-de-Ossos", "Argynvostholt",
  "Mago dos Vinhos", "Torre de Van Richten", "Ruínas de Berez", "Colina Yester",
  "Covil dos Lobisomens", "Passagem Tsolenka", "Templo Âmbar", "Monte Baratok",
  "Floresta Svalich", "Casa da Morte", "Itinerante", "Outro",
];

// Seções da tela de Locais (cidades e grandes regiões).
export const SECOES_LOCAIS = [
  "Terras de Baróvia", "Vila de Baróvia", "Castelo Ravenloft", "Vallaki", "Krezk",
  "Acampamento do Lago Tser", "Velho Moedor-de-Ossos", "Argynvostholt", "Mago dos Vinhos",
  "Torre de Van Richten", "Ruínas de Berez", "Colina Yester", "Covil dos Lobisomens",
  "Passagem Tsolenka", "Templo Âmbar", "Outro",
];

// Armas do Livro do Jogador (dano base e propriedades).
export const ARMAS_BASE = [
  { nome: "Adaga", dano: "1d4 perfurante", prop: "acuidade, leve, arremesso (6/18 m)" },
  { nome: "Bordão (cajado)", dano: "1d6 concussão", prop: "versátil (1d8)" },
  { nome: "Clava", dano: "1d4 concussão", prop: "leve" },
  { nome: "Lança", dano: "1d6 perfurante", prop: "arremesso (6/18 m), versátil (1d8)" },
  { nome: "Maça", dano: "1d6 concussão", prop: "—" },
  { nome: "Machadinha", dano: "1d6 cortante", prop: "leve, arremesso (6/18 m)" },
  { nome: "Funda", dano: "1d4 concussão", prop: "munição (9/36 m)" },
  { nome: "Espada curta", dano: "1d6 perfurante", prop: "acuidade, leve" },
  { nome: "Espada longa", dano: "1d8 cortante", prop: "versátil (1d10)" },
  { nome: "Espada grande", dano: "2d6 cortante", prop: "pesada, duas mãos" },
  { nome: "Rapieira", dano: "1d8 perfurante", prop: "acuidade" },
  { nome: "Cimitarra", dano: "1d6 cortante", prop: "acuidade, leve" },
  { nome: "Machado de batalha", dano: "1d8 cortante", prop: "versátil (1d10)" },
  { nome: "Besta de mão", dano: "1d6 perfurante", prop: "munição (9/36 m), leve, recarga" },
  { nome: "Bengala-espada", dano: "1d6 concussão / perfurante", prop: "—" },
  { nome: "Outra", dano: "", prop: "" },
];

export const CATEGORIAS_ITENS = ["Arma", "Armadura", "Itens Gerais"];

// Armaduras do Livro do Jogador.
export const ARMADURAS_BASE = [
  { nome: "Acolchoada (leve)", ca: "11 + Des" },
  { nome: "Couro (leve)", ca: "11 + Des" },
  { nome: "Couro batido (leve)", ca: "12 + Des" },
  { nome: "Gibão de peles (média)", ca: "12 + Des (máx. 2)" },
  { nome: "Camisão de malha (média)", ca: "13 + Des (máx. 2)" },
  { nome: "Brunea (média)", ca: "14 + Des (máx. 2)" },
  { nome: "Peitoral (média)", ca: "14 + Des (máx. 2)" },
  { nome: "Meia armadura (média)", ca: "15 + Des (máx. 2)" },
  { nome: "Cota de anéis (pesada)", ca: "14" },
  { nome: "Cota de malha (pesada)", ca: "16" },
  { nome: "Cota de talas (pesada)", ca: "17" },
  { nome: "Placas (pesada)", ca: "18" },
  { nome: "Escudo", ca: "+2" },
];

// ---------- Condições (Livro do Jogador, Apêndice A — regras de 2014) ----------
// "rolagens" diz o que cada condição faz nas rolagens de d20 da ficha:
//   desv/vant: lista de tipos de rolagem com desvantagem/vantagem ("ataque", "teste", "res-for", "res-des"…)
//   falha: rolagens que falham automaticamente
//   aviso: lembrete que depende da situação (o app mostra, mas não aplica sozinho)
export const CONDICOES = [
  { id: "agarrado", nome: "Agarrado", icone: "🤼",
    efeitos: ["Deslocamento vira 0 e não recebe bônus de deslocamento.", "Termina se quem agarra ficar incapacitado ou se a criatura for afastada do alcance dele."] },
  { id: "amedrontado", nome: "Amedrontado", icone: "😱",
    efeitos: ["Desvantagem em testes de habilidade e jogadas de ataque enquanto a fonte do medo estiver à vista.", "Não pode se aproximar da fonte do medo por vontade própria."],
    rolagens: { aviso: { ataque: "se a fonte do medo estiver à vista, role com desvantagem", teste: "se a fonte do medo estiver à vista, role com desvantagem" } } },
  { id: "atordoado", nome: "Atordoado", icone: "💫",
    efeitos: ["Está incapacitado (sem ações nem reações), não pode se mover e só fala com dificuldade.", "Falha automaticamente em resistências de Força e Destreza.", "Ataques contra ele têm vantagem."],
    rolagens: { falha: ["res-for", "res-des"] } },
  { id: "caido", nome: "Caído", icone: "🛌",
    efeitos: ["Só pode rastejar, a menos que se levante (gasta metade do deslocamento), o que encerra a condição.", "Desvantagem nas jogadas de ataque.", "Ataques contra ele: vantagem se o atacante estiver a até 1,5 m; desvantagem se estiver mais longe."],
    rolagens: { desv: ["ataque"] } },
  { id: "cego", nome: "Cego", icone: "🙈",
    efeitos: ["Não enxerga e falha automaticamente em testes que dependam da visão.", "Desvantagem nas jogadas de ataque.", "Ataques contra ele têm vantagem."],
    rolagens: { desv: ["ataque"], aviso: { teste: "falha automática se o teste depender da visão" } } },
  { id: "enfeiticado", nome: "Enfeitiçado", icone: "💘",
    efeitos: ["Não pode atacar quem o enfeitiçou nem mirá-lo com habilidades ou magias nocivas.", "Quem o enfeitiçou tem vantagem em testes de interação social com ele."] },
  { id: "envenenado", nome: "Envenenado", icone: "🤢",
    efeitos: ["Desvantagem nas jogadas de ataque e nos testes de habilidade."],
    rolagens: { desv: ["ataque", "teste"] } },
  { id: "impedido", nome: "Impedido (contido)", icone: "⛓️",
    efeitos: ["Deslocamento vira 0 e não recebe bônus de deslocamento.", "Desvantagem nas jogadas de ataque e nas resistências de Destreza.", "Ataques contra ele têm vantagem."],
    rolagens: { desv: ["ataque", "res-des"] } },
  { id: "incapacitado", nome: "Incapacitado", icone: "🚫",
    efeitos: ["Não pode realizar ações nem reações."] },
  { id: "inconsciente", nome: "Inconsciente", icone: "😵",
    efeitos: ["Está incapacitado, não pode se mover nem falar e não percebe o que acontece ao redor.", "Larga o que estiver segurando e fica caído.", "Falha automaticamente em resistências de Força e Destreza.", "Ataques contra ele têm vantagem; acertos de quem está a até 1,5 m são críticos."],
    rolagens: { falha: ["res-for", "res-des"] } },
  { id: "invisivel", nome: "Invisível", icone: "👻",
    efeitos: ["Não pode ser visto sem magia ou sentido especial; conta como muito obscurecido para se esconder (barulho e rastros ainda o denunciam).", "Vantagem nas jogadas de ataque.", "Ataques contra ele têm desvantagem."],
    rolagens: { vant: ["ataque"] } },
  { id: "paralisado", nome: "Paralisado", icone: "🧊",
    efeitos: ["Está incapacitado e não pode se mover nem falar.", "Falha automaticamente em resistências de Força e Destreza.", "Ataques contra ele têm vantagem; acertos de quem está a até 1,5 m são críticos."],
    rolagens: { falha: ["res-for", "res-des"] } },
  { id: "petrificado", nome: "Petrificado", icone: "🗿",
    efeitos: ["Vira pedra (ou outra substância) junto com o equipamento não mágico; peso ×10 e para de envelhecer.", "Está incapacitado, não pode se mover nem falar e não percebe o redor.", "Falha automaticamente em resistências de Força e Destreza; ataques contra ele têm vantagem.", "Resistência a todo dano e imunidade a veneno e doença (os que já tinha ficam suspensos)."],
    rolagens: { falha: ["res-for", "res-des"] } },
  { id: "surdo", nome: "Surdo", icone: "🔇",
    efeitos: ["Não ouve e falha automaticamente em testes que dependam da audição."],
    rolagens: { aviso: { teste: "falha automática se o teste depender da audição" } } },
];

// Exaustão é cumulativa: cada nível inclui os efeitos dos anteriores.
export const EXAUSTAO = [
  "Sem exaustão",
  "Desvantagem em testes de habilidade",
  "Deslocamento reduzido à metade",
  "Desvantagem em jogadas de ataque e testes de resistência",
  "Pontos de vida máximos reduzidos à metade",
  "Deslocamento reduzido a 0",
  "Morte",
];

// Junta tudo que as condições e a exaustão fazem numa rolagem.
// tipo: "teste" (atributo, perícia, iniciativa), "ataque" ou "resistencia"; atr: "for", "des"… (para resistências)
export function efeitosNaRolagem(ids = [], exaustao = 0, tipo, atr) {
  const chave = tipo === "resistencia" ? `res-${atr}` : tipo;
  const r = { vantagem: [], desvantagem: [], falha: [], avisos: [] };
  for (const c of CONDICOES.filter((x) => ids.includes(x.id))) {
    const g = c.rolagens || {};
    if (g.falha?.includes(chave)) r.falha.push(c.nome);
    if (g.desv?.includes(chave)) r.desvantagem.push(c.nome);
    if (g.vant?.includes(chave)) r.vantagem.push(c.nome);
    if (g.aviso?.[tipo]) r.avisos.push(`${c.nome}: ${g.aviso[tipo]}`);
  }
  const ex = Number(exaustao) || 0;
  if (ex >= 1 && tipo === "teste") r.desvantagem.push(`Exaustão ${ex}`);
  if (ex >= 3 && (tipo === "ataque" || tipo === "resistencia")) r.desvantagem.push(`Exaustão ${ex}`);
  return r;
}

// ---------- Magias ----------
export const CLASSES_CONJURADORAS = ["Bardo", "Bruxo", "Clérigo", "Druida", "Feiticeiro", "Mago", "Paladino", "Patrulheiro"];
export const ESCOLAS = ["Abjuração", "Adivinhação", "Conjuração", "Encantamento", "Evocação", "Ilusão", "Necromancia", "Transmutação"];
export const nomeNivel = (n) => (Number(n) === 0 ? "Truque" : `${n}º círculo`);

// ---------- Espaços de magia (Livro do Jogador) ----------
// Conjurador completo: espaços por círculo (1º ao 9º) para cada nível de personagem (1 a 20).
const ESPACOS_COMPLETO = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
];
// Meio-conjurador (Paladino e Patrulheiro): começa no nível 2.
const ESPACOS_MEIO = [
  [], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
  [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
];
// Bruxo (Magia de Pacto): [quantidade, círculo dos espaços] por nível.
const PACTO = [[1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5]];

export const COMPLETOS = ["Bardo", "Clérigo", "Druida", "Feiticeiro", "Mago"];
export const MEIOS = ["Paladino", "Patrulheiro"];

const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const ATRIBUTO_CONJURACAO_CLASSE = {
  bardo: "car",
  bruxo: "car",
  clerigo: "sab",
  druida: "sab",
  feiticeiro: "car",
  mago: "int",
  paladino: "car",
  patrulheiro: "sab",
};

export const CLASSES_PREPARADORAS = ["clerigo", "druida", "mago", "paladino"];

export function atributoConjuracaoPadrao(classe) {
  const nome = semAcento(classe);
  for (const [k, atr] of Object.entries(ATRIBUTO_CONJURACAO_CLASSE)) {
    if (nome.includes(k)) return atr;
  }
  return "";
}

export function ehPreparador(classe) {
  const nome = semAcento(classe);
  return CLASSES_PREPARADORAS.some((c) => nome.includes(c));
}

export function limitePreparadas(classe, nivel, modConjuracao) {
  const nome = semAcento(classe);
  const nv = Math.max(1, Number(nivel) || 1);
  if (["clerigo", "druida", "mago"].some((c) => nome.includes(c))) {
    return Math.max(1, nv + (Number(modConjuracao) || 0));
  }
  if (nome.includes("paladino")) {
    return Math.max(1, Math.floor(nv / 2) + (Number(modConjuracao) || 0));
  }
  return null;
}

// Devolve { max: {1: n, 2: n, ...}, pacto: bool } ou null se a classe não conjura (ou não é reconhecida).
export function espacosPorClasse(classe, nivel) {
  const nome = semAcento(classe).trim();
  const n = Math.min(20, Math.max(1, Number(nivel) || 1)) - 1;
  const acha = (lista) => lista.find((c) => nome.includes(semAcento(c)));
  const max = {};
  if (acha(["Bruxo"])) {
    const [qtd, circ] = PACTO[n];
    max[circ] = qtd;
    return { max, pacto: true };
  }
  const tabela = acha(COMPLETOS) ? ESPACOS_COMPLETO : acha(MEIOS) ? ESPACOS_MEIO : null;
  if (!tabela) return null;
  tabela[n].forEach((q, i) => { max[i + 1] = q; });
  return { max, pacto: false };
}

// Garante retrocompatibilidade de fichas antigas com os novos campos da Ficha 2.0.
export function normalizarFicha(f = {}) {
  const base = fichaNova(f.dono || "");
  return {
    ...base,
    ...f,
    atributos: { ...base.atributos, ...(f.atributos || {}) },
    resistencias: { ...(f.resistencias || {}) },
    pericias: { ...(f.pericias || {}) },
    moedas: { ...base.moedas, ...(f.moedas || {}) },
    mortes: { ...base.mortes, ...(f.mortes || {}) },
    espacos: { ...(f.espacos || {}) },
    condicoes: Array.isArray(f.condicoes) ? f.condicoes : [],
    habilidades: Array.isArray(f.habilidades) ? f.habilidades : [],
    recursosClasse: Array.isArray(f.recursosClasse) ? f.recursosClasse : [],
    magiasConhecidas: Array.isArray(f.magiasConhecidas) ? f.magiasConhecidas : [],
    magiasPreparadas: Array.isArray(f.magiasPreparadas) ? f.magiasPreparadas : [],
    magiasCustom: Array.isArray(f.magiasCustom) ? f.magiasCustom : [],
    ataques: Array.isArray(f.ataques) ? f.ataques : [],
    inventario: Array.isArray(f.inventario) ? f.inventario : [],
    buffs: Array.isArray(f.buffs) ? f.buffs : [],
    curaMaosGastos: Number(f.curaMaosGastos) || 0,
    iniciativaBonus: Number(f.iniciativaBonus) || 0,
    subclasse: f.subclasse || "",
    conjuracao: {
      atributo: f.conjuracao?.atributo || "",
      bonusCd: Number(f.conjuracao?.bonusCd) || 0,
      bonusAtaque: Number(f.conjuracao?.bonusAtaque) || 0,
    },
    controlarPeso: !!f.controlarPeso,
  };
}
