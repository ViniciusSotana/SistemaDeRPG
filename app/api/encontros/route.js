// /api/encontros — Gerador e tabelas de encontros (server-only, exclusivo do mestre).
// Mantém lib/encontros.js e lib/criaturas.json fora do bundle JS dos jogadores.
import { sessaoAtual, lerJson, erro } from "../../../lib/servidor";
import {
  AMBIENTES, DIFICULDADES, LIMITES_XP, TABELA_DIA, TABELA_NOITE,
  dadoDoLivro, dificuldadeDe, gerarEncontro, limitesDoGrupo, montarResultado, resolverLinha,
} from "../../../lib/encontros";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre acessa encontros", 403);
  return Response.json({ AMBIENTES, DIFICULDADES, LIMITES_XP });
}

export async function POST(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Só o mestre acessa encontros", 403);
  const corpo = await lerJson(req);
  if (!corpo) return erro("JSON inválido", 400);

  const nivel = Math.min(20, Math.max(1, Number(corpo.nivel) || 1));
  const jogadores = Math.min(12, Math.max(1, Number(corpo.jogadores) || 1));

  if (corpo.modo === "gerar") {
    const dificuldade = Math.min(3, Math.max(0, Number(corpo.dificuldade) || 0));
    const ambiente = String(corpo.ambiente || "todos");
    const resultado = gerarEncontro({ nivel, jogadores, dificuldade, ambiente });
    return Response.json({ resultado, limites: limitesDoGrupo(nivel, jogadores) });
  }

  if (corpo.modo === "tabela") {
    const periodo = corpo.periodo === "noite" ? "noite" : "dia";
    const tabela = periodo === "dia" ? TABELA_DIA : TABELA_NOITE;
    const rolagem = Number(corpo.rolagem) || dadoDoLivro();
    const linha = { rolagem, ...resolverLinha(tabela[rolagem]) };
    let avaliacao = null;
    if (linha.criaturas.length > 0) {
      const r = montarResultado(linha.criaturas, nivel, jogadores);
      avaliacao = { ajustado: r.ajustado, dificuldade: dificuldadeDe(r.ajustado, nivel, jogadores) };
    }
    return Response.json({ linha, avaliacao });
  }

  return erro("Modo inválido", 400);
}
