// Funções usadas só no servidor (rotas da API).
// Os dados da campanha ficam em arquivos JSON na pasta /data do projeto.
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { EventEmitter } from "events";

export const PASTA_DADOS = path.join(process.cwd(), "data");
export const PASTA_IMAGENS = path.join(PASTA_DADOS, "imagens");

// ---------- Eventos em tempo real ----------
// Um "alto-falante" único no servidor: quando algo é salvo, ele avisa todos os navegadores conectados
// (pela rota /api/eventos). Fica em globalThis para ser o mesmo objeto em todas as rotas do Next.
const eventos = globalThis.__mesaEventos || (globalThis.__mesaEventos = new EventEmitter());
eventos.setMaxListeners(200);

// Cada evento ganha um número de sequência e fica guardado num histórico curto.
// Assim, quem não consegue manter a conexão contínua (ex.: túnel rápido do Cloudflare, que não a suporta)
// pode perguntar de tempos em tempos "o que mudou depois do número N?" (rota /api/eventos?depois=N).
const HISTORICO_MAX = 300;
const estadoEventos = globalThis.__mesaHistorico || (globalThis.__mesaHistorico = { seq: 0, lista: [] });

export function emitir(evento) {
  const completo = { ...evento, seq: ++estadoEventos.seq };
  estadoEventos.lista.push(completo);
  if (estadoEventos.lista.length > HISTORICO_MAX) estadoEventos.lista.shift();
  eventos.emit("evento", completo);
}

export const seqAtual = () => estadoEventos.seq;

// Eventos depois do número "depois". "perdeu" = o histórico já não cobre tudo (o cliente deve recarregar);
// "reiniciou" = o servidor reiniciou desde a última consulta.
export function eventosDepois(depois) {
  const { seq, lista } = estadoEventos;
  if (depois > seq) return { seq, eventos: [], reiniciou: true };
  const maisAntigo = lista.length ? lista[0].seq : seq + 1;
  return { seq, eventos: lista.filter((e) => e.seq > depois), perdeu: depois + 1 < maisAntigo };
}

// Aviso de "algo foi revelado aos jogadores". Leva só o que já pode ser visto por todos.
export function revelado(colecao, item) {
  return { tipo: "revelado", colecao, id: item.id, nome: item.nome, secao: item.regiao || "", imagem: item.imagem || "" };
}

export function assinar(fn) {
  eventos.on("evento", fn);
  return () => eventos.off("evento", fn);
}

export function lerConfig() {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "config.json"), "utf8"));
}

// Descobre quem está usando o app a partir do cookie "sessao".
// Retorna { quem, nome, mestre } ou null.
export function sessaoAtual() {
  const valor = cookies().get("sessao")?.value;
  if (!valor) return null;
  if (valor === "mestre") return { quem: "mestre", nome: "Mestre", mestre: true };
  const j = lerConfig().jogadores.find((x) => x.id === valor);
  return j ? { quem: j.id, nome: j.nome, mestre: false } : null;
}

function arquivo(nome) {
  return path.join(PASTA_DADOS, `${nome}.json`);
}

// Lê um arquivo de dados. Se ainda não existir, devolve o valor padrão.
export function lerDados(nome, padrao) {
  try {
    return JSON.parse(fs.readFileSync(arquivo(nome), "utf8"));
  } catch (e) {
    if (e.code === "ENOENT") return padrao;
    throw e;
  }
}

// Grava primeiro num arquivo temporário e depois renomeia:
// assim, se o PC desligar no meio, o arquivo antigo não fica corrompido.
export function salvarDados(nome, dados) {
  fs.mkdirSync(PASTA_DADOS, { recursive: true });
  const tmp = arquivo(nome) + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(dados, null, 2), "utf8");
  fs.renameSync(tmp, arquivo(nome));
  emitir({ tipo: "mudou", colecao: nome });
}

export function novoId() {
  return crypto.randomBytes(6).toString("hex");
}

export function erro(mensagem, status) {
  return Response.json({ erro: mensagem }, { status });
}
