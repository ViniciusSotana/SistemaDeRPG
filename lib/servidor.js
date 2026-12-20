// Funções usadas só no servidor (rotas da API).
// Os dados da campanha ficam em arquivos JSON na pasta /data do projeto.
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { EventEmitter } from "events";

export const PASTA_DADOS = path.join(process.cwd(), "data");
export const PASTA_IMAGENS = path.join(PASTA_DADOS, "imagens");
export const PASTA_AUDIO = path.join(PASTA_DADOS, "audio");

// ---------- Eventos em tempo real ----------
// Um "alto-falante" único no servidor: quando algo é salvo, ele avisa os navegadores conectados
// (pela rota /api/eventos). Fica em globalThis para ser o mesmo objeto em todas as rotas do Next.
const eventos = globalThis.__mesaEventos || (globalThis.__mesaEventos = new EventEmitter());
eventos.setMaxListeners(200);

// Cada evento ganha um número de sequência e fica guardado num histórico curto.
// Assim, quem não consegue manter a conexão contínua (ex.: túnel rápido do Cloudflare)
// pode perguntar de tempos em tempos "o que mudou depois do número N?" (rota /api/eventos?depois=N).
const HISTORICO_MAX = 300;
const estadoEventos = globalThis.__mesaHistorico || (globalThis.__mesaHistorico = { seq: 0, lista: [] });

export function emitir(evento) {
  const completo = { ...evento, seq: ++estadoEventos.seq };
  estadoEventos.lista.push(completo);
  if (estadoEventos.lista.length > HISTORICO_MAX) estadoEventos.lista.shift();
  eventos.emit("evento", completo);
  return completo;
}

export const seqAtual = () => estadoEventos.seq;

// Remove do histórico qualquer aviso "revelado" de um item que foi ocultado/apagado
// e avisa as telas abertas para fechar o toast imediatamente (evita spoiler em polling).
export function revogarRevelado(colecao, id) {
  estadoEventos.lista = estadoEventos.lista.filter(
    (e) => !(e.tipo === "revelado" && e.colecao === colecao && e.id === id)
  );
  emitir({ tipo: "ocultado", colecao, id });
}

// Eventos depois do número "depois". "perdeu" = o histórico já não cobre tudo (o cliente deve recarregar);
// "reiniciou" = o servidor reiniciou desde a última consulta.
export function eventosDepois(depois, isMestre = false) {
  const { seq, lista } = estadoEventos;
  if (depois > seq) return { seq, eventos: [], reiniciou: true };
  const maisAntigo = lista.length ? lista[0].seq : seq + 1;
  const filtrados = lista.filter((e) => e.seq > depois && (!e.soMestre || isMestre));
  return { seq, eventos: filtrados, perdeu: depois + 1 < maisAntigo };
}

// Aviso de "algo foi revelado aos jogadores". Leva só o que já pode ser visto por todos.
export function revelado(colecao, item) {
  return { tipo: "revelado", colecao, id: item.id, nome: item.nome, secao: item.regiao || "", imagem: item.imagem || "" };
}

export function assinar(fn) {
  eventos.on("evento", fn);
  return () => eventos.off("evento", fn);
}

// ---------- Config com cache por mtime ----------
const CAMINHO_CONFIG = path.join(process.cwd(), "config.json");
const cacheConfig = globalThis.__mesaConfig || (globalThis.__mesaConfig = { mtimeMs: -1, dados: null });

export function lerConfig() {
  const st = fs.statSync(CAMINHO_CONFIG);
  if (cacheConfig.dados && cacheConfig.mtimeMs === st.mtimeMs) return cacheConfig.dados;
  const dados = JSON.parse(fs.readFileSync(CAMINHO_CONFIG, "utf8"));
  cacheConfig.mtimeMs = st.mtimeMs;
  cacheConfig.dados = dados;
  return dados;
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

// ---------- Persistência segura no Windows ----------
const filas = globalThis.__mesaFilas || (globalThis.__mesaFilas = new Map());

function arquivo(nome) {
  return path.join(PASTA_DADOS, `${nome}.json`);
}

function esperarSync(ms) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) { /* backoff curtíssimo para retry de EPERM no Windows */ }
}

function renomearComRetry(origem, destino) {
  let ultimoErro;
  for (let i = 0; i < 5; i++) {
    try {
      fs.renameSync(origem, destino);
      return;
    } catch (e) {
      ultimoErro = e;
      if (!["EPERM", "EBUSY", "EACCES"].includes(e.code)) throw e;
      esperarSync(15 * (i + 1));
    }
  }
  try { fs.unlinkSync(origem); } catch {}
  throw ultimoErro;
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

// Grava primeiro num arquivo temporário único e depois renomeia com retry para Windows:
// assim, se o PC desligar no meio ou houver concorrência, o arquivo antigo não fica corrompido.
export function salvarDados(nome, dados, { soMestre = false, emitirEvento = true } = {}) {
  fs.mkdirSync(PASTA_DADOS, { recursive: true });
  const destino = arquivo(nome);
  const sufixo = `${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString("hex")}`;
  const tmp = `${destino}.${sufixo}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(dados, null, 2), "utf8");
  renomearComRetry(tmp, destino);
  if (emitirEvento) {
    emitir({ tipo: "mudou", colecao: nome, ...(soMestre ? { soMestre: true } : {}) });
  }
}

// Serializa operações assíncronas read-modify-write por coleção (evita lost update).
export function comFila(nome, fn) {
  const anterior = filas.get(nome) || Promise.resolve();
  const proxima = anterior.then(fn, fn);
  filas.set(nome, proxima.finally(() => {
    if (filas.get(nome) === proxima) filas.delete(nome);
  }));
  return proxima;
}

// Lê o corpo JSON garantindo objeto plano; retorna null se inválido.
export async function lerJson(req) {
  try {
    const corpo = await req.json();
    if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) return null;
    return corpo;
  } catch {
    return null;
  }
}

export function novoId() {
  return crypto.randomBytes(6).toString("hex");
}

export function erro(mensagem, status) {
  return Response.json({ erro: mensagem }, { status });
}
