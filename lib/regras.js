// Regras de permissão de cada coleção (quem vê, quem cria, quem edita).
// "s" é a sessão atual: { quem, nome, mestre }.

const soMestre = (item, s) => s.mestre;
const todos = () => true;

export const REGRAS = {
  // Fichas: todo mundo vê as fichas do grupo; cada jogador edita só a sua.
  fichas: {
    ver: todos,
    criar: todos,
    editar: (item, s) => s.mestre || item.dono === s.quem,
    // Campos que só o mestre pode mudar.
    protegidos: ["dono", "condicoes", "exaustao"],
    aoCriar: (dados, s) => (s.mestre ? dados : { ...dados, dono: s.quem }),
  },

  // NPCs, locais e itens: o mestre cadastra e decide o que os jogadores já descobriram.
  npcs: {
    ver: (item, s) => s.mestre || item.visivel === true,
    criar: soMestre,
    editar: soMestre,
    // Jogadores não recebem as estatísticas de combate dos NPCs.
    secretos: ["segredo", "ca", "pv", "nd"],
  },
  locais: {
    ver: (item, s) => s.mestre || item.visivel === true,
    criar: soMestre,
    editar: soMestre,
    secretos: ["segredo", "codigo"],
  },
  itens: {
    ver: (item, s) => s.mestre || item.visivel === true,
    criar: soMestre,
    editar: soMestre,
    secretos: ["segredo"],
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
    if (c in antigo) resultado[c] = antigo[c];
    else delete resultado[c];
  }
  for (const c of Object.keys(resultado)) if (c.startsWith("_")) delete resultado[c];
  return resultado;
}
