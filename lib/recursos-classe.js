const semAcento = (valor) => String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const mod = (valor) => Math.floor((Number(valor ?? 10) - 10) / 2);
const nivelValido = (f) => Math.min(20, Math.max(1, Number(f?.nivel) || 1));

function usosFuria(n) { return n >= 17 ? 6 : n >= 12 ? 5 : n >= 6 ? 4 : n >= 3 ? 3 : 2; }
function usosIndomavel(n) { return n >= 17 ? 3 : n >= 13 ? 2 : n >= 9 ? 1 : 0; }

// Recursos-base do D&D 5e (2014). Habilidades de subclasse ficam no controle
// personalizável da ficha, pois dependem da escolha individual do personagem.
export function recursosDaClasse(ficha) {
  const n = nivelValido(ficha);
  const classe = semAcento(ficha?.classe);
  const car = mod(ficha?.atributos?.car);
  const atuais = Array.isArray(ficha?.recursosClasse) ? ficha.recursosClasse : [];
  const usados = (id) => Math.max(0, Number(atuais.find((r) => r.id === id)?.gastos) || 0);
  const itens = [];
  const add = (id, nome, max, recarga, detalhe = "") => {
    if (max > 0) itens.push({ id, nome, max, gastos: Math.min(max, usados(id)), recarga, detalhe });
  };

  if (classe.includes("barbaro")) {
    const dano = n >= 16 ? 4 : n >= 9 ? 3 : 2;
    const detalhe = `+${dano} de dano nos ataques corpo a corpo com Força; vantagem em testes e salvaguardas de Força; resistência a dano contundente, cortante e perfurante enquanto durar.`;
    if (n >= 20) itens.push({ id: "furia", nome: "Fúria", max: null, gastos: 0, recarga: "ilimitado", detalhe: `Usos ilimitados. ${detalhe}` });
    else add("furia", "Fúria", usosFuria(n), "longo", detalhe);
  }
  if (classe.includes("bardo")) {
    const dado = n >= 15 ? "d12" : n >= 10 ? "d10" : n >= 5 ? "d8" : "d6";
    add("inspiracao-bardo", "Inspiração de Bardo", Math.max(1, car), n >= 5 ? "curto" : "longo", `Dado ${dado}. Recupera em descanso ${n >= 5 ? "curto ou longo" : "longo"}.`);
  }
  if (classe.includes("clerigo")) add("canalizar-divindade", "Canalizar Divindade", n >= 18 ? 3 : n >= 6 ? 2 : n >= 2 ? 1 : 0, "curto", "Recupera os usos em descanso curto ou longo.");
  if (classe.includes("druida")) {
    const limite = n >= 8 ? "ND 1" : n >= 4 ? "ND 1/2" : "ND 1/4";
    const restricao = n >= 8 ? "" : n >= 4 ? "; sem deslocamento de voo" : "; sem natação ou voo";
    const detalhe = `Até ${limite}${restricao}. O Círculo da Lua altera esses limites e libera formas de combate; conferir as regras da subclasse.`;
    if (n >= 20) itens.push({ id: "forma-selvagem", nome: "Forma Selvagem", max: null, gastos: 0, recarga: "ilimitado", detalhe: `Usos ilimitados. ${detalhe}` });
    else add("forma-selvagem", "Forma Selvagem", n >= 2 ? 2 : 0, "curto", detalhe);
  }
  if (classe.includes("guerreiro")) {
    add("segundo-folego", "Segundo Fôlego", 1, "curto", `Recupere 1d10 + ${n} PV. Role o d10 físico e some seu nível de Guerreiro; recupera em descanso curto ou longo.`);
    add("surto-acao", "Surto de Ação", n >= 17 ? 2 : n >= 2 ? 1 : 0, "curto", "Recupera em descanso curto ou longo.");
    add("indomavel", "Indomável", usosIndomavel(n), "longo", "Recupera todos os usos em descanso longo.");
  }
  if (classe.includes("ladino")) {
    const d = Math.ceil(n / 2);
    itens.push({ id: "ataque-furtivo", nome: "Ataque Furtivo", max: null, gastos: 0, recarga: "passivo", detalhe: `${d}d6 uma vez por turno, se os requisitos forem atendidos. Verifique vantagem ou aliado adjacente e demais condições.` });
  }
  if (classe.includes("monge")) add("ki", "Pontos de Ki", n, "curto", `Pontos iguais ao nível de Monge. CD das técnicas = 8 + proficiência + modificador de Sabedoria. ${n >= 20 ? "Ao rolar iniciativa sem pontos, recupera 4 Ki (Eu Perfeito). " : ""}Recupera em descanso curto ou longo.`);
  if (classe.includes("paladino")) {
    add("sentido-divino", "Sentido Divino", Math.max(1, 1 + car), "longo", "Recupera todos os usos em descanso longo.");
    if (n >= 3) add("canalizar-divindade-paladino", "Canalizar Divindade", 1, "curto", "As opções disponíveis dependem do Juramento Sagrado escolhido.");
  }
  if (classe.includes("feiticeiro")) add("pontos-feitiçaria", "Pontos de Feitiçaria", n >= 2 ? n : 0, "longo", `Pontos iguais ao nível de Feiticeiro. Usados para Metamagia e conversão de espaços.${n >= 20 ? " No nível 20, recupera até 4 pontos em descanso curto." : ""}`);
  if (classe.includes("mago")) add("recuperacao-arcanica", "Recuperação Arcana", 1, "longo", `Uma vez por dia após descanso curto: recupere espaços cujos círculos somem até ${Math.ceil(n / 2)}, sem recuperar espaço acima do 5º círculo.`);
  if (classe.includes("bruxo")) {
    for (const [nivel, circulo] of [[11, 6], [13, 7], [15, 8], [17, 9]]) {
      if (n >= nivel) add(`arcanum-${circulo}`, `Mistério Místico (${circulo}º)`, 1, "longo", `Uma magia de ${circulo}º círculo escolhida para o Mistério Místico.`);
    }
  }
  return itens;
}

export function recuperarRecursosClasse(ficha, tipo) {
  const atuais = Array.isArray(ficha?.recursosClasse) ? ficha.recursosClasse : [];
  const definicoes = recursosDaClasse({ ...ficha, recursosClasse: [] });
  const mapa = new Map(definicoes.map((r) => [r.id, r]));
  return atuais.map((r) => {
    const definicao = mapa.get(r.id);
    if (!definicao) return r;
    if (tipo === "longo") return { ...r, gastos: 0 };
    if (tipo === "curto" && definicao.recarga === "curto") return { ...r, gastos: 0 };
    if (tipo === "curto" && r.id === "pontos-feitiçaria" && nivelValido(ficha) >= 20) {
      return { ...r, gastos: Math.max(0, (Number(r.gastos) || 0) - 4) };
    }
    return r;
  });
}
