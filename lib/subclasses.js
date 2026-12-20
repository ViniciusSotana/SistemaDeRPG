// Subclasses D&D 5e, magias sempre preparadas (Juramento / Domínio / Patrono / Círculo)
// e guia rápido "Como funciona sua conjuração" por classe.

export const semAcento = (t) =>
  String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const GUIA_CONJURACAO = {
  paladino: {
    titulo: "Como funciona a conjuração do Paladino",
    resumo:
      "O Paladino começa a conjurar no 2º nível (meio-conjurador) usando Carisma. " +
      "Você NÃO tem truques por padrão. Você prepara magias da lista de Paladino após um descanso longo: " +
      "quantidade = metade do seu nível (arred. p/ baixo) + mod. de Carisma (mín. 1). " +
      "As magias do seu Juramento (subclasse) ficam SEMPRE preparadas e não contam nesse limite! " +
      "Além disso, você pode gastar qualquer espaço de magia para usar Destruição Divina (2d8 radiante + 1d8 por círculo acima do 1º, e +1d8 contra mortos-vivos/corruptores) " +
      "e tem Cura pelas Mãos (reserva = 5 × nível de Paladino).",
  },
  clerigo: {
    titulo: "Como funciona a conjuração do Clérigo",
    resumo:
      "Conjurador completo usando Sabedoria. Conhece truques (3 no nv 1, +1 no nv 4 e 10). " +
      "Prepara magias após descanso longo: nível + mod. Sabedoria (mín. 1). " +
      "As magias do seu Domínio ficam sempre preparadas e não contam no limite.",
  },
  mago: {
    titulo: "Como funciona a conjuração do Mago",
    resumo:
      "Conjurador completo usando Inteligência. Você copia magias no seu grimório (Conhecidas) e prepara após descanso longo: " +
      "nível + mod. Inteligência (mín. 1). Pode conjurar magias de Ritual direto do grimório sem preparar nem gastar espaço.",
  },
  druida: {
    titulo: "Como funciona a conjuração do Druida",
    resumo:
      "Conjurador completo usando Sabedoria. Prepara magias após descanso longo: nível + mod. Sabedoria (mín. 1). " +
      "Magias de Círculo (quando aplicável) ficam sempre preparadas.",
  },
  bruxo: {
    titulo: "Como funciona a Magia de Pacto do Bruxo",
    resumo:
      "Usa Carisma. Todos os espaços de Pacto têm o mesmo círculo e voltam num DESCANSO CURTO! " +
      "Você não prepara magias: todas as conhecidas estão sempre prontas. Seu Patrono adiciona opções à lista.",
  },
  bardo: {
    titulo: "Como funciona a conjuração do Bardo",
    resumo:
      "Conjurador completo usando Carisma. Não precisa preparar magias: todas as conhecidas estão sempre prontas para conjurar.",
  },
  feiticeiro: {
    titulo: "Como funciona a conjuração do Feiticeiro",
    resumo:
      "Conjurador completo usando Carisma. Não precisa preparar magias: todas as conhecidas estão sempre prontas. " +
      "Use Pontos de Feitiçaria para Metamagia ou criar/converter espaços.",
  },
  patrulheiro: {
    titulo: "Como funciona a conjuração do Patrulheiro",
    resumo:
      "Meio-conjurador a partir do 2º nível usando Sabedoria. Não tem truques por padrão e não precisa preparar: " +
      "todas as conhecidas estão sempre prontas.",
  },
};

export const SUBCLASSES_POR_CLASSE = {
  paladino: [
    {
      id: "vinganca",
      nome: "Juramento da Vingança",
      rotuloMagias: "Juramento da Vingança",
      magiasPorNivel: {
        3: ["bane", "hunters-mark"],
        5: ["hold-person", "misty-step"],
        9: ["haste", "protection-from-energy"],
        13: ["banishment", "dimension-door"],
        17: ["hold-monster", "scrying"],
      },
      notas: [
        "Nv 3 — Canalizar Divindade: Abjurar Inimigo (medo/imobilizar) e Voto de Inimizade (vantagem contra 1 criatura por 1 min).",
        "Nv 7 — Vingador Implacável: ao acertar ataque de oportunidade, pode mover até metade do deslocamento.",
        "Nv 15 — Alma da Vingança: reação para atacar quem for alvo do Voto de Inimizade.",
        "Nv 20 — Anjo Vingador: asas, aura de medo e voo.",
      ],
    },
    {
      id: "devocao",
      nome: "Juramento da Devoção",
      rotuloMagias: "Juramento da Devoção",
      magiasPorNivel: {
        3: ["protection-from-evil-and-good", "sanctuary"],
        5: ["lesser-restoration", "zone-of-truth"],
        9: ["beacon-of-hope", "dispel-magic"],
        13: ["freedom-of-movement", "guardian-of-faith"],
        17: ["commune", "flame-strike"],
      },
    },
    {
      id: "anciaos",
      nome: "Juramento dos Anciãos",
      rotuloMagias: "Juramento dos Anciãos",
      magiasPorNivel: {
        3: ["ensnaring-strike", "speak-with-animals"],
        5: ["moonbeam", "misty-step"],
        9: ["plant-growth", "protection-from-energy"],
        13: ["ice-storm", "stoneskin"],
        17: ["commune-with-nature", "tree-stride"],
      },
    },
  ],
  clerigo: [
    {
      id: "vida",
      nome: "Domínio da Vida",
      rotuloMagias: "Domínio da Vida",
      magiasPorNivel: {
        1: ["bless", "cure-wounds"],
        3: ["lesser-restoration", "spiritual-weapon"],
        5: ["beacon-of-hope", "revivify"],
        7: ["death-ward", "guardian-of-faith"],
        9: ["mass-cure-wounds", "raise-dead"],
      },
    },
    {
      id: "luz",
      nome: "Domínio da Luz",
      rotuloMagias: "Domínio da Luz",
      magiasPorNivel: {
        1: ["burning-hands", "faerie-fire"],
        3: ["flaming-sphere", "scorching-ray"],
        5: ["daylight", "fireball"],
        7: ["guardian-of-faith", "wall-of-fire"],
        9: ["flame-strike", "scrying"],
      },
    },
    {
      id: "tempestade",
      nome: "Domínio da Tempestade",
      rotuloMagias: "Domínio da Tempestade",
      magiasPorNivel: {
        1: ["fog-cloud", "thunderwave"],
        3: ["gust-of-wind", "shatter"],
        5: ["call-lightning", "sleet-storm"],
        7: ["control-water", "ice-storm"],
        9: ["destructive-wave", "insect-plague"],
      },
    },
  ],
  bruxo: [
    { id: "infero", nome: "O Ínfero", rotuloMagias: "Patrono Ínfero", magiasPorNivel: {} },
    { id: "arquifada", nome: "A Arquifada", rotuloMagias: "Patrono Arquifada", magiasPorNivel: {} },
    { id: "grande-antigo", nome: "O Grande Antigo", rotuloMagias: "Patrono Grande Antigo", magiasPorNivel: {} },
  ],
  druida: [
    { id: "lua", nome: "Círculo da Lua", rotuloMagias: "Círculo da Lua", magiasPorNivel: {} },
    { id: "terra", nome: "Círculo da Terra", rotuloMagias: "Círculo da Terra", magiasPorNivel: {} },
  ],
  bardo: [
    { id: "conhecimento", nome: "Colégio do Conhecimento", rotuloMagias: "", magiasPorNivel: {} },
    { id: "bravura", nome: "Colégio da Bravura", rotuloMagias: "", magiasPorNivel: {} },
  ],
  mago: [
    { id: "evocacao", nome: "Escola de Evocação", rotuloMagias: "", magiasPorNivel: {} },
    { id: "abjuracao", nome: "Escola de Abjuração", rotuloMagias: "", magiasPorNivel: {} },
    { id: "adivinhacao", nome: "Escola de Adivinhação", rotuloMagias: "", magiasPorNivel: {} },
    { id: "necromancia", nome: "Escola de Necromancia", rotuloMagias: "", magiasPorNivel: {} },
    { id: "ilusao", nome: "Escola de Ilusão", rotuloMagias: "", magiasPorNivel: {} },
  ],
  feiticeiro: [
    { id: "draconica", nome: "Linhagem Dracônica", rotuloMagias: "", magiasPorNivel: {} },
    { id: "selvagem", nome: "Magia Selvagem", rotuloMagias: "", magiasPorNivel: {} },
  ],
  patrulheiro: [
    { id: "cacador", nome: "Caçador", rotuloMagias: "", magiasPorNivel: {} },
    { id: "mestre-bestas", nome: "Mestre das Bestas", rotuloMagias: "", magiasPorNivel: {} },
  ],
};

// Magias de subclasse que não estão no SRD 5.1 (ex.: Marca do Caçador / Juramento da Vingança).
export const MAGIAS_EXTRAS_SUBCLASSE = [
  {
    id: "hunters-mark",
    nome: "Marca do Caçador",
    nomeEn: "Hunter's Mark",
    nivel: 1,
    escola: "Adivinhação",
    classes: ["Patrulheiro", "Paladino"],
    tempo: "1 ação bônus",
    alcance: "27 m",
    componentes: "V",
    duracao: "Concentração, até 1 hora",
    concentracao: true,
    ritual: false,
    resumo: "Marca uma criatura visível como sua presa. Você causa +1d6 de dano extra sempre que a acertar com um ataque de arma, e tem vantagem em testes de Sabedoria (Percepção/Sobrevivência) para encontrá-la. Se ela cair a 0 PV, você pode mover a marca com uma ação bônus.",
    escala: ["Em 3º–4º círculo: dura até 8 horas. Em 5º+: até 24 horas."],
    texto: ["You choose a creature you can see within range and mystically mark it as your quarry. Until the spell ends, you deal an extra 1d6 damage to the target whenever you hit it with a weapon attack, and you have advantage on any Wisdom (Perception) or Wisdom (Survival) check you make to find it."],
  },
  {
    id: "ensnaring-strike",
    nome: "Golpe Constritor",
    nomeEn: "Ensnaring Strike",
    nivel: 1,
    escola: "Conjuração",
    classes: ["Patrulheiro", "Paladino"],
    tempo: "1 ação bônus",
    alcance: "Pessoal",
    componentes: "V",
    duracao: "Concentração, até 1 minuto",
    concentracao: true,
    ritual: false,
    resumo: "No próximo acerto com arma, vinhas prendem o alvo: resistência de Força ou fica impedido e sofre 1d6 perfurante por turno.",
    texto: ["The next time you hit a creature with a weapon attack before this spell ends, a writhing mass of thorny vines appears at the point of impact."],
  },
  {
    id: "destructive-wave",
    nome: "Onda Destrutiva",
    nomeEn: "Destructive Wave",
    nivel: 5,
    escola: "Evocação",
    classes: ["Paladino", "Clérigo"],
    tempo: "1 ação",
    alcance: "Pessoal (9 m)",
    componentes: "V",
    duracao: "Instantânea",
    concentracao: false,
    ritual: false,
    resumo: "Onda de energia em 9 m: inimigos fazem resistência de Constituição ou sofrem 5d6 trovão + 5d6 radiante (ou necrótico) e caem no chão.",
    texto: ["You strike the ground, creating a burst of divine energy that ripples outward from you."],
  },
];

export function chaveClasse(classe) {
  const n = semAcento(classe);
  return Object.keys(GUIA_CONJURACAO).find((k) => n.includes(k)) || "";
}

export function guiaDaClasse(classe) {
  return GUIA_CONJURACAO[chaveClasse(classe)] || null;
}

export function subclassesDaClasse(classe) {
  return SUBCLASSES_POR_CLASSE[chaveClasse(classe)] || [];
}

export function encontrarSubclasse(classe, subclasseNome) {
  const lista = subclassesDaClasse(classe);
  const s = semAcento(subclasseNome).trim();
  if (!s) return null;
  return lista.find((sub) => semAcento(sub.nome).includes(s) || s.includes(semAcento(sub.id)) || s.includes(semAcento(sub.nome))) || null;
}

// Retorna { ids: Set<string>, rotulo: string, subclasse: object|null }
export function magiasSemprePreparadas(classe, subclasseNome, nivel) {
  const sub = encontrarSubclasse(classe, subclasseNome);
  const ids = new Set();
  if (!sub) return { ids, rotulo: "", subclasse: null };
  const nv = Math.max(1, Number(nivel) || 1);
  for (const [nvReq, lista] of Object.entries(sub.magiasPorNivel || {})) {
    if (nv >= Number(nvReq)) {
      for (const id of lista) ids.add(id);
    }
  }
  return { ids, rotulo: sub.rotuloMagias || sub.nome, subclasse: sub };
}
