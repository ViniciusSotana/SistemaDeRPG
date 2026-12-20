// Regras de permissão de cada coleção (quem vê, quem cria, quem edita).
// "s" é a sessão atual: { quem, nome, mestre }.

const soMestre = (item, s) => s.mestre;
const todos = () => true;

export const REGRAS = {
  // Fichas: cada jogador vê e edita só a(s) sua(s); o mestre vê e edita todas.
  fichas: {
    ver: (item, s) => s.mestre || item.dono === s.quem,
    criar: todos,
    editar: (item, s) => s.mestre || item.dono === s.quem,
    // Campos que só o mestre pode mudar.
    protegidos: ["dono"],
    aoCriar: (dados, s) => (s.mestre ? dados : { ...dados, dono: s.quem }),
  },

  // NPCs, locais e itens: o mestre cadastra e decide o que os jogadores já descobriram.
  npcs: {
    ver: (item, s) => s.mestre || item.visivel === true,
    criar: soMestre,
    editar: soMestre,
    revelavel: true,
    // Jogadores não recebem as estatísticas de combate nem metadados internos dos NPCs.
    secretos: ["segredo", "ca", "pv", "nd", "fonte", "ref", "local"],
  },
  locais: {
    ver: (item, s) => s.mestre || item.visivel === true,
    criar: soMestre,
    editar: soMestre,
    revelavel: true,
    secretos: ["segredo", "codigo", "fonte", "ref", "geral"],
  },
  itens: {
    ver: (item, s) => s.mestre || item.visivel === true,
    criar: soMestre,
    editar: soMestre,
    revelavel: true,
    secretos: ["segredo", "portador", "fonte", "ref"],
  },

  // Magias personalizadas (fora do SRD): o mestre cadastra, todos veem.
  magias: {
    ver: todos,
    criar: soMestre,
    editar: soMestre,
  },

  // Anotações: cada um escreve as suas. Privadas só o autor vê.
  anotacoes: {
    ver: (item, s) => !item.privada || item.autor === s.quem,
    criar: todos,
    editar: (item, s) => item.autor === s.quem || (s.mestre && !item.privada),
    protegidos: ["autor", "autorNome"],
    aoCriar: (dados, s) => ({ ...dados, autor: s.quem, autorNome: s.nome }),
  },
};

// Campos que ninguém altera pela API.
const SISTEMA = ["id", "criadoEm"];

const ehObjetoPlano = (v) => v && typeof v === "object" && !Array.isArray(v);

// Prepara um item para enviar ao navegador: tira segredos e diz se a pessoa pode editar.
export function paraCliente(regra, item, s) {
  const copia = { ...item };
  if (!s.mestre) for (const c of regra.secretos || []) delete copia[c];
  copia._podeEditar = regra.editar(item, s);
  return copia;
}

// Junta o que veio do formulário com o item salvo, respeitando os campos protegidos.
export function mesclar(regra, antigo, novo, s) {
  const resultado = { ...antigo, ...novo };
  const travados = [...SISTEMA, ...(s.mestre ? [] : regra.protegidos || [])];
  for (const c of travados) {
    if (Object.hasOwn(antigo, c)) resultado[c] = antigo[c];
    else delete resultado[c];
  }
  for (const c of Object.keys(resultado)) if (c.startsWith("_")) delete resultado[c];
  return resultado;
}

// Merge parcial (PATCH): atualiza só as chaves enviadas; objetos planos de 1 nível
// (ex.: atributos, pericias, resistencias, moedas, espacosGastos, mortes) são mesclados.
export function mesclarParcial(regra, antigo, patch, s) {
  const travados = new Set([...SISTEMA, ...(s.mestre ? [] : regra.protegidos || [])]);
  const resultado = { ...antigo };
  for (const [k, v] of Object.entries(patch)) {
    if (k.startsWith("_") || travados.has(k)) continue;
    if (ehObjetoPlano(v) && ehObjetoPlano(antigo[k])) {
      resultado[k] = { ...antigo[k], ...v };
    } else {
      resultado[k] = v;
    }
  }
  return resultado;
}
