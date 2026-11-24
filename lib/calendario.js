// Calendário Baroviano (Maldição de Strahd, capítulo 2):
// os barovianos contam o tempo em "luas" em vez de meses. Cada lua começa na primeira noite
// de lua cheia e dura um ciclo lunar inteiro; o ano tem 12 luas. O ano atual da aventura é 735.
// O livro não diz quantos dias tem cada lua: usamos 28 (4 semanas), mas o mestre pode mudar.
// Funciona tanto no servidor quanto no navegador.

export const LUAS = [
  "Primeira Lua", "Segunda Lua", "Terceira Lua", "Quarta Lua", "Quinta Lua", "Sexta Lua",
  "Sétima Lua", "Oitava Lua", "Nona Lua", "Décima Lua", "Décima Primeira Lua", "Décima Segunda Lua",
];

export const PERIODOS = [
  { id: "amanhecer", nome: "Amanhecer", icone: "🌅" },
  { id: "manha", nome: "Manhã", icone: "🌥️" },
  { id: "tarde", nome: "Tarde", icone: "☁️" },
  { id: "anoitecer", nome: "Anoitecer", icone: "🌆" },
  { id: "noite", nome: "Noite", icone: "🌙" },
  { id: "madrugada", nome: "Madrugada", icone: "🌌" },
];

// As 8 fases, na ordem do ciclo começando pela Nova (fração 0) — a Cheia fica no meio (0,5).
export const FASES = [
  { nome: "Lua nova", icone: "🌑",
    jogadores: "Noite sem lua: fora das vilas a escuridão é total.",
    mestre: "Baba Lysaga precisa se banhar no sangue de feras nas noites de lua nova (Ruínas de Berez), ou envelhece e vira pó." },
  { nome: "Lua crescente", icone: "🌒" },
  { nome: "Quarto crescente", icone: "🌓" },
  { nome: "Gibosa crescente", icone: "🌔", jogadores: "A lua cresce. Os mais velhos trancam as portas mais cedo." },
  { nome: "Lua cheia", icone: "🌕",
    jogadores: "Noite de lua cheia. Dizem que é quando as feras da floresta ficam mais ousadas — e os uivos, mais próximos.",
    mestre: "Noite favorita dos licantropos: ótima para a matilha de Kiril caçar (Covil dos Lobisomens) e para encontros com lobos." },
  { nome: "Gibosa minguante", icone: "🌖" },
  { nome: "Quarto minguante", icone: "🌗" },
  { nome: "Lua minguante", icone: "🌘", jogadores: "A lua some aos poucos. Logo virá uma noite sem luz." },
];

export const PADRAO = {
  ano: 735, lua: 1, dia: 1, periodo: "manha", diasPorLua: 28,
  chegada: null, // data em que o grupo chegou a Baróvia (para contar "dia X em Baróvia")
  eventos: [],   // { id, ano, lua, dia, titulo, descricao, visivel }
};

const N = (e) => Math.max(8, Math.min(40, Number(e.diasPorLua) || 28));

// Fração do ciclo lunar (0 = nova, 0,5 = cheia). O dia 1 de cada lua é lua cheia.
export function fracaoLua(dia, diasPorLua = 28) {
  return (0.5 + (dia - 1) / diasPorLua) % 1;
}

export function faseDaLua(dia, diasPorLua = 28) {
  const p = fracaoLua(dia, diasPorLua);
  const i = Math.floor(((p + 1 / 16) % 1) * 8);
  return { p, indice: i, ...FASES[i] };
}

// Número absoluto do dia (para comparar datas e contar dias).
export function diaAbsoluto({ ano, lua, dia }, diasPorLua = 28) {
  return ((Number(ano) * 12) + (Number(lua) - 1)) * diasPorLua + (Number(dia) - 1);
}

export function dataDoAbsoluto(abs, diasPorLua = 28) {
  const dia = (abs % diasPorLua) + 1;
  const luasTotais = Math.floor(abs / diasPorLua);
  return { ano: Math.floor(luasTotais / 12), lua: (luasTotais % 12) + 1, dia };
}

export function somarDias(data, dias, diasPorLua = 28) {
  return dataDoAbsoluto(diaAbsoluto(data, diasPorLua) + dias, diasPorLua);
}

export function formatarData({ ano, lua, dia }) {
  return `${dia}º dia da ${LUAS[lua - 1] || `${lua}ª Lua`} de ${ano}`;
}

// Quantos dias faltam até a próxima fase (0 = cheia, 4 = nova… usando o índice de FASES).
export function diasAte(estado, indiceFase) {
  const n = N(estado);
  for (let k = 1; k <= n; k++) {
    const d = somarDias(estado, k, n);
    if (faseDaLua(d.dia, n).indice === indiceFase) return k;
  }
  return null;
}

export const diasPorLua = N;
