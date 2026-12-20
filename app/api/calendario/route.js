// /api/calendario — data atual da campanha (calendário baroviano) e eventos marcados nos dias.
//   GET -> todos (jogadores só recebem eventos visíveis, sem segredos nem notas de mestre das luas)
//   PUT -> só o mestre; substitui o estado. Se a data mudar, avisa as telas na hora.
import { sessaoAtual, lerDados, salvarDados, lerJson, erro, emitir, novoId } from "../../../lib/servidor";
import { PADRAO, PERIODOS, diaAbsoluto, diasPorLua, faseDaLua, formatarData } from "../../../lib/calendario";
import { NOTAS_LUA_MESTRE } from "../../../lib/calendario-mestre";

export const dynamic = "force-dynamic";

const ler = () => ({ ...PADRAO, ...lerDados("calendario", PADRAO) });

const inteiro = (v, min, max, padrao) => {
  if (v === "" || v == null) return padrao;
  const num = Math.round(Number(v));
  return Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : padrao;
};

export async function GET() {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const estado = ler();
  if (s.mestre) return Response.json({ ...estado, notasLuaMestre: NOTAS_LUA_MESTRE });
  return Response.json({
    ...estado,
    eventos: estado.eventos.filter((e) => e.visivel).map(({ segredo, ...e }) => e),
  });
}

export async function PUT(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre muda o calendário", 403);
  const c = await lerJson(req);
  if (!c) return erro("Formato inválido", 400);

  const n = diasPorLua(c);
  const chegadaValida = c.chegada && typeof c.chegada === "object"
    && Number.isFinite(Number(c.chegada.ano))
    && Number.isFinite(Number(c.chegada.lua))
    && Number.isFinite(Number(c.chegada.dia));

  const novo = {
    ano: inteiro(c.ano, 0, 99999, 735),
    lua: inteiro(c.lua, 1, 12, 1),
    dia: inteiro(c.dia, 1, n, 1),
    periodo: PERIODOS.some((x) => x.id === c.periodo) ? c.periodo : "manha",
    diasPorLua: n,
    chegada: chegadaValida ? {
      ano: inteiro(c.chegada.ano, 0, 99999, 735),
      lua: inteiro(c.chegada.lua, 1, 12, 1),
      dia: inteiro(c.chegada.dia, 1, n, 1),
    } : null,
    eventos: (Array.isArray(c.eventos) ? c.eventos : []).map((e) => ({
      id: e.id || novoId(),
      ano: inteiro(e.ano, 0, 99999, 735),
      lua: inteiro(e.lua, 1, 12, 1),
      dia: inteiro(e.dia, 1, n, 1),
      titulo: String(e.titulo || "").slice(0, 200),
      descricao: String(e.descricao || "").slice(0, 4000),
      segredo: String(e.segredo || "").slice(0, 4000),
      visivel: !!e.visivel,
    })),
  };

  const antes = ler();
  const mudouDia = diaAbsoluto(antes, antes.diasPorLua) !== diaAbsoluto(novo, n);
  const mudouPeriodo = antes.periodo !== novo.periodo;
  const mudouEventosPublicos = JSON.stringify(antes.eventos.filter((e) => e.visivel))
    !== JSON.stringify(novo.eventos.filter((e) => e.visivel));
  const soMestre = !mudouDia && !mudouPeriodo && !mudouEventosPublicos;

  salvarDados("calendario", novo, { soMestre });

  if (mudouDia || mudouPeriodo) {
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
  return Response.json({ ...novo, notasLuaMestre: NOTAS_LUA_MESTRE });
}
