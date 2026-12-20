// /api/dados/<colecao>/<id>
//   GET    -> um item
//   PUT    -> substitui (só quem pode editar)
//   PATCH  -> atualização parcial segura por chave (evita lost update na ficha)
//   DELETE -> apaga (só quem pode editar)
import {
  sessaoAtual, lerDados, salvarDados, comFila, lerJson, erro, emitir, revelado, revogarRevelado,
} from "../../../../../lib/servidor";
import { REGRAS, paraCliente, mesclar, mesclarParcial } from "../../../../../lib/regras";

export const dynamic = "force-dynamic";

const pegarRegra = (colecao) => (Object.hasOwn(REGRAS, colecao) ? REGRAS[colecao] : null);

function recursoFoiRecuperado(antigo, novo, campo) {
  if (novo === undefined) return false;
  if (campo === "dvAtuais") return Number(novo) > Number(antigo ?? 0);
  if (campo === "dvTotal" || campo === "dvTipo") return Number(novo) !== Number(antigo);
  if (campo === "espacosGastos") {
    const antes = antigo && typeof antigo === "object" ? antigo : {};
    const depois = novo && typeof novo === "object" ? novo : {};
    for (const [k, v] of Object.entries(antes)) {
      if (!(k in depois) || Number(depois[k]) < Number(v)) return true;
    }
    return false;
  }
  if (campo === "espacos") {
    const antes = antigo && typeof antigo === "object" ? antigo : {};
    const depois = novo && typeof novo === "object" ? novo : {};
    for (const [k, v] of Object.entries(antes)) {
      const n = depois[k];
      if (!n || Number(n.max) !== Number(v.max) || Number(n.gastos) < Number(v.gastos)) return true;
    }
    return Object.keys(depois).length !== Object.keys(antes).length;
  }
  if (campo === "habilidades" || campo === "recursosClasse") {
    if (!Array.isArray(novo)) return true;
    const antes = Array.isArray(antigo) ? antigo : [];
    const chave = (item, i) => String(item?.id ?? `${item?.nome || "item"}-${i}`);
    const mapaAntes = new Map(antes.map((item, i) => [chave(item, i), item]));
    const mapaDepois = new Map(novo.map((item, i) => [chave(item, i), item]));
    for (const [id, item] of mapaAntes) {
      const proximo = mapaDepois.get(id);
      if (!proximo || Number(proximo.gastos) < Number(item.gastos)) return true;
      if (Number(proximo.max) !== Number(item.max) || proximo.nome !== item.nome || proximo.recarga !== item.recarga) return true;
    }
    for (const [id, item] of mapaDepois) {
      if (!mapaAntes.has(id) && Number(item.gastos) < 1) return true;
    }
    return false;
  }
  return false;
}

function preparar(params) {
  const regra = pegarRegra(params.colecao);
  if (!regra) return { falha: erro("Coleção desconhecida", 404) };
  const s = sessaoAtual();
  if (!s) return { falha: erro("Escolha quem você é primeiro", 401) };
  const itens = lerDados(params.colecao, []);
  const pos = itens.findIndex((i) => i.id === params.id);
  // Se a pessoa não pode ver, respondemos como se não existisse.
  if (pos < 0 || !regra.ver(itens[pos], s)) return { falha: erro("Não encontrado", 404) };
  return { regra, s, itens, pos };
}

export async function GET(req, { params }) {
  const p = preparar(params);
  if (p.falha) return p.falha;
  return Response.json(paraCliente(p.regra, p.itens[p.pos], p.s));
}

function atualizar(params, corpo, parcial) {
  return comFila(params.colecao, () => {
    const p = preparar(params);
    if (p.falha) return p.falha;
    const { regra, s, itens, pos } = p;
    const antigo = itens[pos];
    if (!regra.editar(antigo, s)) return erro("Você não pode editar isto", 403);

    // Durante combate compartilhado, o estado de batalha é administrado pelo mestre.
    // Fora dele, mantemos a flexibilidade de edição combinada para a mesa.
    if (params.colecao === "fichas" && !s.mestre) {
      const combate = lerDados("iniciativa", { mostrar: false });
      const camposControlados = ["pvAtual", "pvTemp", "pvMax", "mortes", "condicoes", "exaustao", "concentracao", "dvAtuais", "curaMaosGastos"];
      const camposRecebidos = Object.keys(corpo || {});
      const combateAtivo = combate?.ativo === undefined ? (!!combate?.mostrar && (combate?.combatentes || []).length > 0) : !!combate.ativo;
      if (combateAtivo && camposControlados.some((campo) => camposRecebidos.includes(campo))) {
        return erro("Durante o combate, solicite essa alteração ao mestre pela ficha. Ela aparecerá no painel de combate.", 409);
      }
      if (combateAtivo) {
        const camposDeRecurso = ["espacos", "espacosGastos", "habilidades", "recursosClasse", "dvAtuais", "dvTotal", "dvTipo"];
        if (camposDeRecurso.some((campo) => recursoFoiRecuperado(antigo[campo], corpo?.[campo], campo))) {
          return erro("Recursos não podem ser recuperados durante o combate. Encerre a batalha antes de registrar um descanso.", 409);
        }
      }
    }

    const estavaVisivel = antigo.visivel === true;
    const novo = parcial ? mesclarParcial(regra, antigo, corpo, s) : mesclar(regra, antigo, corpo, s);
    novo.atualizadoEm = new Date().toISOString();
    itens[pos] = novo;

    const ficouVisivel = novo.visivel === true;
    const soMestre = !!(regra.revelavel && !estavaVisivel && !ficouVisivel);
    salvarDados(params.colecao, itens, { soMestre });

    if (regra.revelavel) {
      if (!estavaVisivel && ficouVisivel) emitir(revelado(params.colecao, novo));
      else if (estavaVisivel && !ficouVisivel) revogarRevelado(params.colecao, novo.id);
    }
    return Response.json(paraCliente(regra, novo, s));
  });
}

export async function PUT(req, { params }) {
  const corpo = await lerJson(req);
  if (!corpo) return erro("JSON inválido", 400);
  return atualizar(params, corpo, false);
}

export async function PATCH(req, { params }) {
  const corpo = await lerJson(req);
  if (!corpo) return erro("JSON inválido", 400);
  return atualizar(params, corpo, true);
}

export async function DELETE(req, { params }) {
  return comFila(params.colecao, () => {
    const p = preparar(params);
    if (p.falha) return p.falha;
    const { regra, s, itens, pos } = p;
    const removido = itens[pos];
    if (!regra.editar(removido, s)) return erro("Você não pode apagar isto", 403);

    const eraVisivel = removido.visivel === true;
    itens.splice(pos, 1);
    const soMestre = !!(regra.revelavel && !eraVisivel);
    salvarDados(params.colecao, itens, { soMestre });
    if (regra.revelavel && eraVisivel) revogarRevelado(params.colecao, removido.id);
    return Response.json({ ok: true });
  });
}
