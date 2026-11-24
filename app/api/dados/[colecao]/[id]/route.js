// /api/dados/<colecao>/<id>
//   GET    -> um item
//   PUT    -> atualiza (só quem pode editar)
//   DELETE -> apaga (só quem pode editar)
import { sessaoAtual, lerDados, salvarDados, erro, emitir, revelado } from "../../../../../lib/servidor";
import { REGRAS, paraCliente, mesclar } from "../../../../../lib/regras";

export const dynamic = "force-dynamic";

function preparar(params) {
  const regra = REGRAS[params.colecao];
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

export async function PUT(req, { params }) {
  const corpo = await req.json().catch(() => ({}));
  const p = preparar(params);
  if (p.falha) return p.falha;
  const { regra, s, itens, pos } = p;
  if (!regra.editar(itens[pos], s)) return erro("Você não pode editar isto", 403);

  const estavaOculto = !itens[pos].visivel;
  itens[pos] = { ...mesclar(regra, itens[pos], corpo, s), atualizadoEm: new Date().toISOString() };
  salvarDados(params.colecao, itens);
  // Se acabou de ficar visível, avisa as telas dos jogadores na hora.
  if ("visivel" in itens[pos] && estavaOculto && itens[pos].visivel) emitir(revelado(params.colecao, itens[pos]));
  return Response.json(paraCliente(regra, itens[pos], s));
}

export async function DELETE(req, { params }) {
  const p = preparar(params);
  if (p.falha) return p.falha;
  const { regra, s, itens, pos } = p;
  if (!regra.editar(itens[pos], s)) return erro("Você não pode apagar isto", 403);

  itens.splice(pos, 1);
  salvarDados(params.colecao, itens);
  return Response.json({ ok: true });
}
