// Gerador de encontros (regras de montagem do Guia do Mestre, cap. 13) e tabelas de encontros de Baróvia.
import CRIATURAS from "./criaturas.json";

export { CRIATURAS };
export const porId = (id) => CRIATURAS.find((c) => c.id === id);

// XP por personagem: [fácil, médio, difícil, mortal] para cada nível (1 a 20).
export const LIMITES_XP = [
  [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500],
  [250, 500, 750, 1100], [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100],
  [550, 1100, 1600, 2400], [600, 1200, 1900, 2800], [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500],
  [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400], [1600, 3200, 4800, 7200],
  [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700],
];
export const DIFICULDADES = [
  { id: 0, nome: "Fácil", dica: "Gasta alguns recursos, sem risco real." },
  { id: 1, nome: "Médio", dica: "Um ou outro susto; ninguém deve cair." },
  { id: 2, nome: "Difícil", dica: "Pode derrubar personagens fracos." },
  { id: 3, nome: "Mortal", dica: "Alguém pode morrer." },
];
export const AMBIENTES = [
  { id: "dia", nome: "Estradas e ermo — de dia" },
  { id: "noite", nome: "Estradas e ermo — à noite" },
  { id: "vila", nome: "Vilas e cidades" },
  { id: "castelo", nome: "Castelo Ravenloft e ruínas" },
  { id: "cripta", nome: "Criptas e masmorras" },
  { id: "todos", nome: "Qualquer lugar" },
];

// Multiplicador pelo número de criaturas. Grupo pequeno (< 3) sobe um degrau; grupo grande (≥ 6) desce um.
const DEGRAUS = [0.5, 1, 1.5, 2, 2.5, 3, 4];
export function multiplicador(qtdCriaturas, qtdJogadores) {
  let i = qtdCriaturas <= 1 ? 1 : qtdCriaturas === 2 ? 2 : qtdCriaturas <= 6 ? 3 : qtdCriaturas <= 10 ? 4 : qtdCriaturas <= 14 ? 5 : 6;
  if (qtdJogadores < 3) i = Math.min(DEGRAUS.length - 1, i + 1);
  else if (qtdJogadores >= 6) i = Math.max(0, i - 1);
  return DEGRAUS[i];
}

export const xpBruto = (grupo) => grupo.reduce((s, g) => s + g.c.xp * g.qtd, 0);
export const xpAjustado = (grupo, jogadores) =>
  xpBruto(grupo) * multiplicador(grupo.reduce((s, g) => s + g.qtd, 0), jogadores);

export function limitesDoGrupo(nivel, jogadores) {
  const l = LIMITES_XP[Math.min(20, Math.max(1, nivel)) - 1];
  return l.map((x) => x * jogadores);
}
export function dificuldadeDe(ajustado, nivel, jogadores) {
  const lim = limitesDoGrupo(nivel, jogadores);
  if (ajustado >= lim[3]) return 3;
  if (ajustado >= lim[2]) return 2;
  if (ajustado >= lim[1]) return 1;
  if (ajustado >= lim[0]) return 0;
  return -1; // abaixo de "fácil"
}

const sorteio = (v) => v[Math.floor(Math.random() * v.length)];
const inteiro = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Sorteia um encontro cujo XP ajustado fique na faixa da dificuldade escolhida.
export function gerarEncontro({ nivel, jogadores, dificuldade, ambiente }) {
  const lim = limitesDoGrupo(nivel, jogadores);
  const minimo = lim[dificuldade];
  const maximo = dificuldade === 3 ? lim[3] * 1.5 : lim[dificuldade + 1];
  const pool = CRIATURAS.filter((c) => ambiente === "todos" || c.amb.includes(ambiente))
    // Criatura sozinha forte demais para o grupo não ajuda; limita o ND ao nível + 3.
    .filter((c) => c.cr <= nivel + 3);
  if (!pool.length) return null;

  const candidatos = [];
  const tente = (grupo) => {
    const aj = xpAjustado(grupo, jogadores);
    if (aj >= minimo && aj < maximo) candidatos.push({ grupo, ajustado: aj });
  };
  for (let t = 0; t < 1500; t++) {
    const forma = inteiro(1, 4);
    if (forma === 1) { // uma criatura forte
      const c = sorteio(pool);
      tente([{ c, qtd: 1 }]);
    } else if (forma === 2) { // bando de uma só espécie
      const c = sorteio(pool);
      const un = c.xp * 1.5;
      const max = Math.floor(maximo / Math.max(un, 1)) || 1;
      tente([{ c, qtd: inteiro(2, Math.min(15, Math.max(2, max))) }]);
    } else if (forma === 3) { // líder com capangas
      const lider = sorteio(pool), servo = sorteio(pool);
      if (lider.id === servo.id || servo.xp >= lider.xp) continue;
      tente([{ c: lider, qtd: 1 }, { c: servo, qtd: inteiro(2, 8) }]);
    } else { // duas espécies misturadas
      const a = sorteio(pool), b = sorteio(pool);
      if (a.id === b.id) continue;
      tente([{ c: a, qtd: inteiro(1, 4) }, { c: b, qtd: inteiro(1, 4) }]);
    }
  }
  if (!candidatos.length) return null;
  const escolhido = sorteio(candidatos);
  const grupo = escolhido.grupo.slice().sort((a, b) => b.c.xp - a.c.xp);
  return montarResultado(grupo, nivel, jogadores);
}

export function montarResultado(grupo, nivel, jogadores) {
  const bruto = xpBruto(grupo);
  const total = grupo.reduce((s, g) => s + g.qtd, 0);
  const mult = multiplicador(total, jogadores);
  const ajustado = bruto * mult;
  return { grupo, bruto, mult, ajustado, total, dificuldade: dificuldadeDe(ajustado, nivel, jogadores) };
}

// ---------- Rolagem de dados em texto ("3d6", "1d4+1") ----------
export function rolarTexto(expr) {
  const m = String(expr).match(/^(\d+)d(\d+)(?:\+(\d+))?$/);
  if (!m) return Number(expr) || 1;
  let s = Number(m[3] || 0);
  for (let i = 0; i < Number(m[1]); i++) s += inteiro(1, Number(m[2]));
  return s;
}
export const d20 = () => inteiro(1, 20);
export const dadoDoLivro = () => inteiro(1, 12) + inteiro(1, 8); // d12 + d8 (resultado 2 a 20)

// ---------- Tabelas do livro (Maldição de Strahd, cap. 2) ----------
// qtd: expressão de dados; id: criatura da base; nota: resumo próprio, sem texto copiado.
const NADA_VIAJANDO = "Só acontece se o grupo estiver viajando; se estiverem parados, trate como sem encontro.";
const ARMADILHA = { nome: "Armadilha de caça", nota: `${NADA_VIAJANDO} Quem está na linha de frente faz Sabedoria (Sobrevivência) CD 15 para ver a armadilha de lobo. Se ninguém vê, alguém do grupo pisa nela.` };
const SEPULTURA = { nome: "Sepultura", nota: `${NADA_VIAJANDO} 25% de chance de estar intacta (restos de um soldado com armas estragadas); senão, foi violada e só há um buraco raso com ossos espalhados.` };
const BUGIGANGA = { nome: "Bugiganga", nota: "Um personagem aleatório acha algo no chão. Role na tabela de bugigangas do apêndice A do livro." };
const CADAVER = { nome: "Cadáver", nota: `${NADA_VIAJANDO} Role 1d6: 1-2 lobo morto por lanças e virotes; 3-5 baroviano despedaçado por lobos (os batedores, se estiverem com o grupo, reconhecem quem procuravam); 6 um duplo de um personagem sem equipamento, cuja carne derrete ao toque.` };
const PACOTE = { nome: "Pacote escondido", nota: `${NADA_VIAJANDO} Um pacote embrulhado em couro, no mato ou num tronco oco, com roupas simples de tamanho humano. São de um homem-corvo ou de um lobisomem.` };
const TRILHA = { nome: "Trilha falsa", nota: `${NADA_VIAJANDO} Pegadas deixadas por druidas malignos; seguir a trilha em qualquer direção leva a um fosso com estacas, escondido sob galhos e agulhas de pinheiro.` };
const CAVALEIRO = { nome: "Cavaleiro esquelético", ids: [["skeleton", 1], ["warhorse-skeleton", 1]], nota: "Cavaleiro e cavalo esqueléticos, condenados a vagar pelo vale. Ignoram o grupo, a menos que sejam atacados. Se os dois forem destruídos, o encontro não se repete." };

export const TABELA_DIA = {
  2: { nome: "Plebeus barovianos", qtd: "3d6", id: "commoner", nota: "Camponeses com tochas e forcados: uma família procurando abrigo ou uma turba indo contra Strahd. Raramente saem das vilas." },
  3: { nome: "Batedores barovianos", qtd: "1d6", id: "scout", nota: "Caçadores procurando um desaparecido. Se não forem atacados, pedem ajuda. Usam bestas leves." },
  4: ARMADILHA, 5: SEPULTURA, 6: TRILHA,
  7: { nome: "Bandidos vistani", qtd: "1d4+1", id: "bandit", nota: "Fumam e bebem pelo ermo. Oferecem guiar o grupo por 100 po; com eles, lobos e lobos atrozes não atacam." },
  8: CAVALEIRO, 9: BUGIGANGA, 10: PACOTE,
  11: { nome: "Morcegos ou homem-corvo (50%)", variante: [{ nome: "Enxames de morcegos", qtd: "1d4", id: "swarm-of-bats", nota: "Servos de Strahd: atacam sem serem provocados." }, { nome: "Homem-corvo", qtd: "1", id: "wereraven", nota: "Em forma de corvo, observa de longe. Faz parte dos Guardiões da Pluma." }] },
  12: { nome: "Lobos atrozes", qtd: "1d6", id: "dire-wolf", nota: "Servos de Strahd; não podem ser enfeitiçados nem amedrontados." },
  13: { nome: "Lobos", qtd: "3d6", id: "wolf", nota: "Sob o comando de Strahd; o grupo tem alguns minutos para se preparar." },
  14: { nome: "Furiosos", qtd: "1d4", id: "berserker", nota: "Selvagens cobertos de lama cinza. Evitam gente civilizada e só atacam se encurralados." },
  15: CADAVER,
  16: { nome: "Lobisomens (forma humana)", qtd: "1d6", id: "werewolf", nota: "Fingem ser caçadores para ver se o grupo tem armas de prata. Sem elas, atacam na forma híbrida." },
  17: { nome: "Druida com galhos infectados", ids: [["druid", "1"], ["twig-blight", "2d6"]], nota: "O druida foge se os galhos morrerem ou se perder mais da metade dos PV." },
  18: { nome: "Espetos infectados", qtd: "2d4", id: "needle-blight", nota: "Servos dos druidas. Dá para se esconder deles se o grupo estiver em silêncio e sem luz." },
  19: { nome: "Espantalhos", qtd: "1d6", id: "scarecrow", nota: "Feitos por Baba Lysaga para caçar corvos. Se ninguém tem Percepção passiva 11+, o grupo é surpreendido." },
  20: { nome: "Ressurgido", qtd: "1", id: "revenant", nota: "Ex-cavaleiro da Ordem do Dragão de Prata. Caça os lobos de Strahd e ataca quem parecer aliado dele. Pode levar o grupo a Argynvostholt." },
};
export const TABELA_NOITE = {
  2: { nome: "Fantasma", qtd: "1", id: "ghost", nota: "Vítima drenada por Strahd. Se possuir um personagem, leva o corpo aos portões de Ravenloft para jogá-lo no abismo." },
  3: ARMADILHA, 4: SEPULTURA, 5: BUGIGANGA, 6: CADAVER, 7: PACOTE, 8: CAVALEIRO,
  9: { nome: "Enxames de morcegos", qtd: "1d8", id: "swarm-of-bats", nota: "Servos de Strahd: atacam sem serem provocados." },
  10: { nome: "Lobos atrozes", qtd: "1d6", id: "dire-wolf", nota: "Servos de Strahd; não podem ser enfeitiçados nem amedrontados." },
  11: { nome: "Lobos", qtd: "3d6", id: "wolf", nota: "Sob o comando de Strahd; o grupo tem alguns minutos para se preparar." },
  12: { nome: "Furiosos", qtd: "1d4", id: "berserker", nota: "Selvagens cobertos de lama cinza. Evitam gente civilizada e só atacam se encurralados." },
  13: { nome: "Druida com galhos infectados", ids: [["druid", "1"], ["twig-blight", "2d6"]], nota: "O druida foge se os galhos morrerem ou se perder mais da metade dos PV." },
  14: { nome: "Espetos infectados", qtd: "2d4", id: "needle-blight", nota: "Servos dos druidas." },
  15: { nome: "Lobisomens (forma de lobo)", qtd: "1d6", id: "werewolf", nota: "Seguem o grupo de longe e atacam de surpresa no descanso, ou esperam o grupo se enfraquecer." },
  16: { nome: "Zumbis", qtd: "3d6", id: "zombie", nota: "" },
  17: { nome: "Espantalhos", qtd: "1d6", id: "scarecrow", nota: "Feitos por Baba Lysaga para caçar corvos." },
  18: { nome: "Zumbis de Strahd", qtd: "1d8", id: "strahd-zombie", nota: "" },
  19: { nome: "Fogo-fátuo", qtd: "1", id: "will-o-wisp", nota: "Só acontece uma vez; depois, trate como sem encontro. Atrai o grupo a uma torre em ruínas, onde um baú vazio esconde 3d6 zumbis." },
  20: { nome: "Ressurgido", qtd: "1", id: "revenant", nota: "Ex-cavaleiro da Ordem do Dragão de Prata. Caça os lobos de Strahd." },
};

// Resolve uma linha da tabela: rola as quantidades e devolve criaturas prontas para combate.
export function resolverLinha(linha) {
  let l = linha;
  if (l.variante) l = sorteio(l.variante);
  const criaturas = [];
  if (l.ids) for (const [id, q] of l.ids) { const c = porId(id); if (c) criaturas.push({ c, qtd: rolarTexto(q) }); }
  else if (l.id) { const c = porId(l.id); if (c) criaturas.push({ c, qtd: rolarTexto(l.qtd) }); }
  return { nome: l.nome, nota: l.nota || "", criaturas };
}
