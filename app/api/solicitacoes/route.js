// Solicitações de alterações de estado feitas por jogadores durante combate.
// O jogador informa o que aconteceu; o mestre decide e aplica no painel.
import { sessaoAtual, lerDados, salvarDados, comFila, lerJson, emitir, novoId, erro } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

const CAMPOS_PERMITIDOS = new Set(["pvAtual", "pvTemp", "pvMax", "mortes", "condicoes", "exaustao", "concentracao", "dvAtuais", "curaMaosGastos"]);
const VAZIO = [];

function limparAlteracoes(origem) {
  const saida = {};
  for (const [campo, valor] of Object.entries(origem || {})) {
    if (!CAMPOS_PERMITIDOS.has(campo)) continue;
    if (["pvAtual", "pvTemp", "pvMax"].includes(campo)) {
      const n = Number(valor);
      if (Number.isFinite(n)) saida[campo] = Math.max(campo === "pvMax" ? 1 : 0, Math.min(9999, Math.floor(n)));
    } else if (campo === "dvAtuais") {
      saida.dvAtuais = Math.max(0, Math.min(20, Math.floor(Number(valor) || 0)));
    } else if (campo === "curaMaosGastos") {
      saida.curaMaosGastos = Math.max(0, Math.min(1000, Math.floor(Number(valor) || 0)));
    } else if (campo === "mortes" && valor && typeof valor === "object") {
      saida.mortes = {
        sucessos: Math.max(0, Math.min(3, Math.floor(Number(valor.sucessos) || 0))),
        falhas: Math.max(0, Math.min(3, Math.floor(Number(valor.falhas) || 0))),
      };
    } else if (campo === "condicoes" && Array.isArray(valor)) {
      saida.condicoes = valor.filter((v) => typeof v === "string").slice(0, 30);
    } else if (campo === "exaustao") {
      saida.exaustao = Math.max(0, Math.min(6, Math.floor(Number(valor) || 0)));
    } else if (campo === "concentracao") {
      saida.concentracao = String(valor || "").slice(0, 120);
    }
  }
  return saida;
}

export async function GET() {
  const s = sessaoAtual();
  if (!s) return erro("Escolha quem você é primeiro", 401);
  const itens = lerDados("solicitacoes", VAZIO);
  if (s.mestre) return Response.json(itens);
  return Response.json(itens.filter((r) => r.autor === s.quem));
}

export async function POST(req) {
  const s = sessaoAtual();
  if (!s || s.mestre) return erro("Somente jogadores podem enviar solicitações", 403);
  const corpo = await lerJson(req);
  if (!corpo?.fichaId) return erro("Informe a ficha", 400);
  const salvo = lerDados("iniciativa", { mostrar: false });
  const combateAtivo = salvo?.ativo === undefined ? (!!salvo?.mostrar && (salvo?.combatentes || []).length > 0) : !!salvo.ativo;
  if (!combateAtivo) return erro("Solicitações só são necessárias durante um combate ativo", 409);

  const fichas = lerDados("fichas", []);
  const ficha = fichas.find((f) => f.id === corpo.fichaId && f.dono === s.quem);
  if (!ficha) return erro("Ficha não encontrada", 404);
  const alteracoes = limparAlteracoes(corpo.alteracoes);
  if (!Object.keys(alteracoes).length) return erro("Nenhuma alteração válida foi informada", 400);

  return comFila("solicitacoes", () => {
    const lista = lerDados("solicitacoes", []);
    const item = {
      id: novoId(),
      fichaId: ficha.id,
      fichaNome: ficha.nome,
      autor: s.quem,
      autorNome: s.nome,
      alteracoes,
      estadoAnterior: {
        pvAtual: ficha.pvAtual,
        pvTemp: ficha.pvTemp,
        pvMax: ficha.pvMax,
        dvAtuais: ficha.dvAtuais,
        curaMaosGastos: ficha.curaMaosGastos,
        mortes: ficha.mortes || { sucessos: 0, falhas: 0 },
        condicoes: ficha.condicoes || [],
        exaustao: ficha.exaustao || 0,
        concentracao: ficha.concentracao || "",
      },
      status: "pendente",
      criadoEm: new Date().toISOString(),
    };
    lista.unshift(item);
    salvarDados("solicitacoes", lista.slice(0, 100), { emitirEvento: false });
    emitir({ tipo: "solicitacao_jogador", soMestre: true, id: item.id, fichaNome: item.fichaNome, autorNome: item.autorNome });
    return Response.json(item, { status: 201 });
  });
}

export async function PATCH(req) {
  const s = sessaoAtual();
  if (!s?.mestre) return erro("Somente o mestre pode resolver solicitações", 403);
  const corpo = await lerJson(req);
  if (!corpo?.id || !["aprovar", "recusar"].includes(corpo.acao)) return erro("Informe a solicitação e a decisão", 400);

  return comFila("solicitacoes", () => {
    const lista = lerDados("solicitacoes", []);
    const pedido = lista.find((r) => r.id === corpo.id);
    if (!pedido) return erro("Solicitação não encontrada", 404);
    if (pedido.status !== "pendente") return erro("Esta solicitação já foi resolvida", 409);

    if (corpo.acao === "aprovar") {
      const fichas = lerDados("fichas", []);
      const ficha = fichas.find((f) => f.id === pedido.fichaId);
      if (!ficha) return erro("A ficha não existe mais", 404);
      const antes = Number(ficha.pvAtual) || 0;
      Object.assign(ficha, pedido.alteracoes);
      if (pedido.alteracoes.dvAtuais !== undefined) ficha.dvAtuais = Math.min(Math.max(1, Number(ficha.dvTotal) || Number(ficha.nivel) || 1), pedido.alteracoes.dvAtuais);
      if (pedido.alteracoes.pvMax !== undefined) ficha.pvAtual = Math.min(Number(ficha.pvAtual) || 0, Number(ficha.pvMax));
      if (antes <= 0 && Number(ficha.pvAtual) > 0 && !pedido.alteracoes.mortes) ficha.mortes = { sucessos: 0, falhas: 0 };
      ficha.atualizadoEm = new Date().toISOString();
      salvarDados("fichas", fichas);

      const iniciativa = lerDados("iniciativa", { combatentes: [] });
      let mudouCombate = false;
      for (const c of iniciativa.combatentes || []) {
        if (c.fichaId !== ficha.id) continue;
        if (pedido.alteracoes.pvAtual !== undefined) c.pv = ficha.pvAtual;
        if (pedido.alteracoes.pvTemp !== undefined) c.pvTemp = ficha.pvTemp;
        if (pedido.alteracoes.pvMax !== undefined) c.pvMax = ficha.pvMax;
        if (pedido.alteracoes.condicoes !== undefined) c.estados = ficha.condicoes || [];
        if (pedido.alteracoes.exaustao !== undefined) c.exaustao = ficha.exaustao || 0;
        if (pedido.alteracoes.mortes !== undefined) c.mortes = ficha.mortes || { sucessos: 0, falhas: 0 };
        if (pedido.alteracoes.concentracao !== undefined) c.concentracao = ficha.concentracao || "";
        mudouCombate = true;
      }
      if (mudouCombate) salvarDados("iniciativa", iniciativa);
      pedido.status = "aprovada";
      pedido.resolvidaEm = new Date().toISOString();
      pedido.resolvidaPor = s.nome;
    } else {
      pedido.status = "recusada";
      pedido.resolvidaEm = new Date().toISOString();
      pedido.resolvidaPor = s.nome;
    }

    salvarDados("solicitacoes", lista, { emitirEvento: false });
    emitir({ tipo: "solicitacao_resolvida", id: pedido.id, fichaId: pedido.fichaId });
    return Response.json(pedido);
  });
}
