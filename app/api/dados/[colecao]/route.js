// /api/dados/<colecao>
//   GET  -> lista os itens que a pessoa pode ver
//   POST -> cria um item novo
import { sessaoAtual, lerDados, salvarDados, novoId, erro, emitir, revelado } from "../../../../lib/servidor";
import { REGRAS, paraCliente, mesclar } from "../../../../lib/regras";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const regra = REGRAS[params.colecao];
  if (!regra) return erro("Coleção desconhecida", 404);
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);

  const itens = lerDados(params.colecao, []);
  return Response.json(itens.filter((i) => regra.ver(i, s)).map((i) => paraCliente(regra, i, s)));
}

export async function POST(req, { params }) {
  const regra = REGRAS[params.colecao];
  if (!regra) return erro("Coleção desconhecida", 404);
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  if (!regra.criar(null, s)) return erro("Só o mestre pode criar aqui", 403);

  const corpo = await req.json().catch(() => ({}));
  let item = mesclar(regra, {}, corpo, s);
  if (regra.aoCriar) item = regra.aoCriar(item, s);
  item = { ...item, id: novoId(), criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString() };

  const itens = lerDados(params.colecao, []);
  itens.push(item);
  salvarDados(params.colecao, itens);
  if (item.visivel === true) emitir(revelado(params.colecao, item));
  return Response.json(paraCliente(regra, item, s), { status: 201 });
}
