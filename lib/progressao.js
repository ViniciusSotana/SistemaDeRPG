// Guia de marcos de progressão para D&D 5e (2014).
// O módulo sinaliza características para revisão; escolhas específicas continuam com jogador e mestre.
import { espacosPorClasse } from "./dnd";
import { encontrarSubclasse } from "./subclasses";

const NORMALIZAR = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const MARCOS = {
  barbaro: {
    2: ["Ataque Descuidado", "Sentido do Perigo"], 3: ["Caminho Primitivo"], 5: ["Ataque Extra", "Movimento Rápido"],
    6: ["Característica do Caminho Primitivo"], 7: ["Instinto Feral"], 9: ["Crítico Brutal (+1 dado)"], 10: ["Característica do Caminho Primitivo"], 11: ["Fúria Implacável"], 13: ["Crítico Brutal (+2 dados)"], 14: ["Característica do Caminho Primitivo"], 15: ["Fúria Persistente"], 17: ["Crítico Brutal (+3 dados)"], 18: ["Força Indomável"], 20: ["Campeão Primitivo"],
  },
  bardo: {
    2: ["Versatilidade", "Canção de Descanso d6"], 3: ["Colégio de Bardo", "Especialização"], 5: ["Inspiração de Bardo d8", "Fonte de Inspiração"],
    6: ["Contracanto", "Característica do Colégio"], 9: ["Canção de Descanso d8"], 10: ["Segredos Mágicos", "Inspiração de Bardo d10", "Especialização"],
    13: ["Canção de Descanso d10"], 14: ["Segredos Mágicos", "Característica do Colégio"], 15: ["Inspiração de Bardo d12"],
    17: ["Canção de Descanso d12"], 18: ["Segredos Mágicos"], 20: ["Inspiração Superior"],
  },
  bruxo: {
    2: ["Invocações Místicas (2 opções)"], 3: ["Dádiva do Pacto"], 5: ["Invocação Mística adicional", "Espaços de Magia de Pacto de 3º círculo"],
    6: ["Característica do Patrono"], 7: ["Invocação Mística adicional", "Espaços de Magia de Pacto de 4º círculo"],
    9: ["Invocação Mística adicional", "Espaços de Magia de Pacto de 5º círculo"], 10: ["Característica do Patrono"],
    11: ["Arcano Místico (6º círculo)"], 12: ["Invocação Mística adicional"], 13: ["Arcano Místico (7º círculo)"],
    14: ["Característica do Patrono"], 15: ["Invocação Mística adicional", "Arcano Místico (8º círculo)"],
    17: ["Arcano Místico (9º círculo)"], 18: ["Invocação Mística adicional"], 20: ["Mestre Místico"],
  },
  clerigo: {
    2: ["Canalizar Divindade"], 5: ["Destruir Mortos-Vivos (ND 1/2)"], 6: ["Característica do Domínio"],
    8: ["Destruir Mortos-Vivos (ND 1)", "Golpe Divino ou Conjuração Potente", "Característica do Domínio"],
    10: ["Intervenção Divina"], 11: ["Destruir Mortos-Vivos (ND 2)"], 14: ["Destruir Mortos-Vivos (ND 3)"],
    17: ["Destruir Mortos-Vivos (ND 4)", "Característica do Domínio"],
  },
  druida: {
    2: ["Forma Selvagem", "Círculo Druídico"], 4: ["Melhoria da Forma Selvagem"], 6: ["Característica do Círculo"],
    8: ["Melhoria da Forma Selvagem"], 10: ["Característica do Círculo"], 14: ["Característica do Círculo"],
    18: ["Corpo Atemporal", "Magias da Besta"], 20: ["Arquedruida"],
  },
  feiticeiro: {
    2: ["Fonte de Magia"], 3: ["Metamagia"], 6: ["Característica da Origem Feiticeira"],
    10: ["Opção adicional de Metamagia"], 14: ["Característica da Origem Feiticeira"], 17: ["Opção adicional de Metamagia"],
    18: ["Característica da Origem Feiticeira"], 20: ["Restauração Mística"],
  },
  guerreiro: {
    2: ["Surto de Ação"], 3: ["Arquétipo Marcial"], 5: ["Ataque Extra"],
    7: ["Característica do Arquétipo"], 9: ["Indomável (1 uso)"], 10: ["Característica do Arquétipo"], 11: ["Ataque Extra (2)"],
    13: ["Indomável (2 usos)"], 15: ["Característica do Arquétipo"], 17: ["Indomável (3 usos)", "Surto de Ação adicional"], 18: ["Característica do Arquétipo"], 20: ["Ataque Extra (3)"],
  },
  ladino: {
    2: ["Ação Ardilosa"], 3: ["Arquétipo de Ladino", "Ataque Furtivo 2d6"], 5: ["Esquiva Sobrenatural", "Ataque Furtivo 3d6"],
    7: ["Evasão", "Ataque Furtivo 4d6"], 9: ["Característica do Arquétipo de Ladino", "Ataque Furtivo 5d6"],
    11: ["Talento Confiável", "Ataque Furtivo 6d6"], 13: ["Característica do Arquétipo de Ladino", "Ataque Furtivo 7d6"],
    14: ["Sentido Cego"], 15: ["Mente Escorregadia", "Ataque Furtivo 8d6"],
    17: ["Característica do Arquétipo de Ladino", "Ataque Furtivo 9d6"], 18: ["Elusivo"], 19: ["Ataque Furtivo 10d6"], 20: ["Golpe de Sorte"],
  },
  mago: {
    2: ["Tradição Arcana"], 6: ["Característica da Tradição Arcana"], 10: ["Característica da Tradição Arcana"],
    14: ["Característica da Tradição Arcana"], 18: ["Maestria em Magia"], 20: ["Magias Assinadas"],
  },
  monge: {
    2: ["Ki", "Movimento sem Armadura aprimorado"], 3: ["Tradição Monástica", "Defletir Projéteis"],
    4: ["Queda Lenta"], 5: ["Ataque Extra", "Atordoar", "Artes Marciais d6"], 6: ["Ataques de Ki", "Característica da Tradição", "Movimento sem Armadura aprimorado"],
    7: ["Evasão", "Quietude da Mente"], 9: ["Movimento sem Armadura aprimorado"], 10: ["Pureza Corporal", "Movimento sem Armadura aprimorado"],
    11: ["Característica da Tradição", "Artes Marciais d8"], 14: ["Alma de Diamante", "Movimento sem Armadura aprimorado"],
    17: ["Característica da Tradição", "Artes Marciais d10"], 18: ["Corpo Vazio", "Movimento sem Armadura aprimorado"], 20: ["Eu Perfeito"],
  },
  paladino: {
    2: ["Estilo de Luta", "Conjuração", "Destruição Divina"], 3: ["Saúde Divina", "Juramento Sagrado", "Canalizar Divindade"],
    5: ["Ataque Extra"], 6: ["Aura de Proteção"], 10: ["Aura de Coragem"],
    11: ["Destruição Divina Aprimorada"], 14: ["Toque Purificador"],
    18: ["Auras com alcance ampliado"], 20: ["Característica Suprema do Juramento"],
  },
  patrulheiro: {
    2: ["Estilo de Luta", "Conjuração"], 3: ["Arquétipo de Patrulheiro", "Consciência Primitiva"], 5: ["Ataque Extra"],
    7: ["Característica do Arquétipo"], 8: ["Passo da Terra"], 10: ["Esconder-se à Plena Vista"], 11: ["Característica do Arquétipo"],
    14: ["Desaparecer"], 15: ["Característica do Arquétipo"], 18: ["Sentidos Selvagens"], 20: ["Matador de Inimigos"],
  },
};

const DADOS_VIDA = {
  barbaro: 12,
  guerreiro: 10,
  paladino: 10,
  patrulheiro: 10,
  bardo: 8,
  clerigo: 8,
  druida: 8,
  ladino: 8,
  monge: 8,
  bruxo: 8,
  feiticeiro: 6,
  mago: 6,
};

function chaveClasse(classe) {
  const nome = NORMALIZAR(classe).trim();
  if (MARCOS[nome]) return nome;
  // Prioriza nomes mais longos: "paladino" contém "ladino" como substring.
  return Object.keys(MARCOS).sort((a, b) => b.length - a.length).find((k) => nome.includes(k)) || "";
}

export function dadoVidaDaClasse(classe, existente) {
  return DADOS_VIDA[chaveClasse(classe)] || Number(existente) || 8;
}

export function modificadorAtributo(valor) {
  return Math.floor(((Number(valor) || 10) - 10) / 2);
}

export function desbloqueiosNivel(ficha, nivelDestino) {
  const classe = chaveClasse(ficha?.classe);
  const nivel = Number(nivelDestino) || 1;
  const itens = [...(MARCOS[classe]?.[nivel] || [])];

  // Aumento de atributo/talento para as classes que seguem a progressão geral do PHB 2014.
  if ([4, 8, 12, 16, 19].includes(nivel) && !["guerreiro", "ladino"].includes(classe)) {
    itens.push("Aumento no Valor de Atributo ou talento");
  }
  if (classe === "guerreiro" && [4, 6, 8, 12, 14, 16, 19].includes(nivel)) itens.push("Aumento no Valor de Atributo ou talento");
  if (classe === "ladino" && [4, 8, 10, 12, 16, 19].includes(nivel)) itens.push("Aumento no Valor de Atributo ou talento");

  if (classe === "paladino" && [3, 7, 15, 20].includes(nivel)) {
    const sub = encontrarSubclasse(ficha.classe, ficha.subclasse);
    const nota = sub?.notas?.find((n) => new RegExp(`^Nv\\s*${nivel}\\s*[—-]`, "i").test(n));
    if (nota) itens.push(nota.replace(/^Nv\s*\d+\s*[—-]\s*/i, ""));
    else itens.push("Revise a característica específica do Juramento escolhido neste nível.");
  }

  const anterior = espacosPorClasse(ficha?.classe, Math.max(1, nivel - 1));
  const atual = espacosPorClasse(ficha?.classe, nivel);
  if (atual) {
    const antes = anterior?.max || {};
    for (let circulo = 1; circulo <= 9; circulo++) {
      const diferenca = (Number(atual.max[circulo]) || 0) - (Number(antes[circulo]) || 0);
      if (diferenca > 0) itens.push(`Espaços de magia: +${diferenca} no ${circulo}º círculo`);
    }
  }
  return [...new Set(itens)];
}
