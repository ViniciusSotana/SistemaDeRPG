// /api/calendario — data atual da campanha (calendário baroviano) e eventos marcados nos dias.
//   GET -> todos (jogadores só recebem eventos visíveis, sem as notas secretas)
//   PUT -> só o mestre; substitui o estado. Se a data mudar, avisa as telas na hora.
import { sessaoAtual, lerDados, salvarDados, erro, emitir, novoId } from "../../../lib/servidor";
import { PADRAO, PERIODOS, diaAbsoluto, diasPorLua, faseDaLua, formatarData } from "../../../lib/calendario";

export const dynamic = "force-dynamic";

const ler = () => ({ ...PADRAO, ...lerDados("calendario", PADRAO) });

export async function GET() {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const estado = ler();
  if (s.mestre) return Response.json(estado);
  return Response.json({
    ...estado,
    eventos: estado.eventos.filter((e) => e.visivel).map(({ segredo, ...e }) => e),
  });
}

export async function PUT(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre muda o calendário", 403);
  const c = await req.json().catch(() => null);
  if (!c) return erro("Formato inválido", 400);

  const n = diasPorLua(c);
  const inteiro = (v, min, max, padrao) => Math.min(max, Math.max(min, Math.round(Number(v)) || padrao));
  const novo = {
    ano: inteiro(c.ano, 0, 99999, 735),
    lua: inteiro(c.lua, 1, 12, 1),
    dia: inteiro(c.dia, 1, n, 1),
    periodo: PERIODOS.some((x) => x.id === c.periodo) ? c.periodo : "manha",
    diasPorLua: n,
    chegada: c.chegada && c.chegada.ano != null ? { ano: +c.chegada.ano, lua: +c.chegada.lua, dia: +c.chegada.dia } : null,
    eventos: (Array.isArray(c.eventos) ? c.eventos : []).map((e) => ({
      id: e.id || novoId(),
      ano: +e.ano, lua: +e.lua, dia: +e.dia,
      titulo: String(e.titulo || "").slice(0, 200),
      descricao: String(e.descricao || "").slice(0, 4000),
      visivel: !!e.visivel,
    })),
  };

  const antes = ler();
  salvarDados("calendario", novo);

  // Mudou o dia ou o período? Avisa todo mundo (ex.: "Anoitece em Baróvia").
  const mudouDia = diaAbsoluto(antes, antes.diasPorLua) !== diaAbsoluto(novo, n);
  if (mudouDia || antes.periodo !== novo.periodo) {
    const fase = faseDaLua(novo.dia, n);
    emitir({
      tipo: "tempo",
      mudouDia,
      data: formatarData(novo),
      periodo: PERIODOS.find((x) => x.id === novo.periodo).nome,
      fase: fase.nome,
      p: fase.p,
    });
  }
  return Response.json(novo);
}
