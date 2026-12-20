// Motor de dados D&D 5e — zero dependências externas.
// Suporta: "1d20+5", "2d6+3", "1d8+4 + 1d6", "d12-1", vantagem/desvantagem e crítico (dobra só os dados).

export function rolarDado(lados) {
  const n = Math.max(1, Math.floor(Number(lados) || 20));
  return 1 + Math.floor(Math.random() * n);
}

// Extrai o primeiro trecho rolável de textos como "1d8+4 cortante" ou "1d6 + 1d4 fogo".
export function limparExpressao(texto) {
  const t = String(texto || "").trim().toLowerCase().replace(/,/g, ".");
  const match = t.match(/^[+\-\s\dd()]+/);
  return (match ? match[0] : "").trim();
}

// Dobra apenas a quantidade de dados (regra D&D 5e de acerto crítico), preservando modificadores fixos.
export function dobrarDados(expressao) {
  const limpa = limparExpressao(expressao) || String(expressao || "").trim();
  return limpa.replace(/(\d*)d(\d+)/gi, (_, qtd, lados) => `${(Number(qtd) || 1) * 2}d${lados}`);
}

// Analisa e rola uma expressão de dados.
// Opções: { critico?: boolean, modo?: "normal" | "vantagem" | "desvantagem" }
export function rolarExpressao(expressaoOriginal, { critico = false, modo = "normal" } = {}) {
  const bruta = limparExpressao(expressaoOriginal) || "1d20";
  const expr = critico ? dobrarDados(bruta) : bruta;
  const compacta = expr.replace(/\s+/g, "");

  // Caso especial: 1d20 com vantagem ou desvantagem
  const matchD20 = compacta.match(/^1?d20([+\-]\d+)?$/i);
  if (matchD20 && (modo === "vantagem" || modo === "desvantagem") && !critico) {
    const mod = Number(matchD20[1] || 0);
    const a = rolarDado(20);
    const b = rolarDado(20);
    const escolhido = modo === "vantagem" ? Math.max(a, b) : Math.min(a, b);
    return {
      expressao: compacta,
      modo,
      critico: escolhido === 20,
      desastre: escolhido === 1,
      dados: [a, b],
      escolhido,
      mod,
      total: escolhido + mod,
      detalhe: `[${a}, ${b}] → ${escolhido}${mod ? (mod > 0 ? `+${mod}` : mod) : ""}`,
    };
  }

  // Expressão geral: sequência de termos + / - (XdY ou número fixo)
  const tokens = compacta.match(/[+\-]?(\d*d\d+|\d+)/gi);
  if (!tokens || !tokens.length) {
    const d = rolarDado(20);
    return { expressao: "1d20", modo: "normal", critico: d === 20, desastre: d === 1, dados: [d], escolhido: d, mod: 0, total: d, detalhe: `[${d}]` };
  }

  let total = 0;
  let mod = 0;
  const dados = [];
  const partes = [];
  let unicoD20 = null;
  let totalDadosD20 = 0;

  for (const tok of tokens) {
    const sinal = tok.startsWith("-") ? -1 : 1;
    const limpo = tok.replace(/^[+\-]/, "");
    const m = limpo.match(/^(\d*)d(\d+)$/i);
    if (m) {
      const qtd = Math.min(50, Math.max(1, Number(m[1]) || 1));
      const lados = Math.min(1000, Math.max(2, Number(m[2])));
      const vals = [];
      for (let i = 0; i < qtd; i++) {
        const v = rolarDado(lados);
        vals.push(v);
        dados.push(v);
        total += sinal * v;
      }
      if (lados === 20 && qtd === 1 && sinal === 1 && tokens.filter((x) => /d/i.test(x)).length === 1) {
        unicoD20 = vals[0];
        totalDadosD20 = 1;
      }
      partes.push(`${sinal < 0 ? "-" : partes.length ? "+" : ""}[${vals.join(",")}]`);
    } else {
      const n = Number(limpo) || 0;
      mod += sinal * n;
      total += sinal * n;
      if (n !== 0 || partes.length === 0) {
        partes.push(`${sinal < 0 ? "-" : partes.length ? "+" : ""}${n}`);
      }
    }
  }

  return {
    expressao: expr,
    modo: critico ? "critico" : modo,
    critico: critico || (totalDadosD20 === 1 && unicoD20 === 20),
    desastre: !critico && totalDadosD20 === 1 && unicoD20 === 1,
    dados,
    escolhido: unicoD20,
    mod,
    total,
    detalhe: partes.join(" "),
  };
}
