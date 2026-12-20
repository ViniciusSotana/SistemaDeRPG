"use client";
// Funções usadas nas telas (rodam no navegador).
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSessaoContext } from "../components/SessaoProvider";

// Chamada à API que já trata JSON e erros.
export async function api(url, metodo = "GET", corpo) {
  const r = await fetch(url, {
    method: metodo,
    headers: corpo ? { "Content-Type": "application/json" } : undefined,
    body: corpo ? JSON.stringify(corpo) : undefined,
    cache: "no-store",
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(dados.erro || `Erro ${r.status}`);
  return dados;
}

// Sessão atual. Se ninguém escolheu quem é, volta para a tela inicial.
// Com { soMestre: true }, jogadores também são mandados de volta.
export function useSessao({ soMestre = false } = {}) {
  const { sessao, carregando } = useSessaoContext();
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;
  useEffect(() => {
    if (carregando) return;
    if (!sessao || (soMestre && !sessao.mestre)) routerRef.current.replace("/");
  }, [sessao, carregando, soMestre]);
  if (carregando || !sessao || (soMestre && !sessao.mestre)) return null;
  return sessao;
}

// ---------- Tempo real ----------
// Uma única conexão com /api/eventos por aba do navegador, compartilhada por todas as telas.
// Quem quiser saber das mudanças chama assinarEventos(fn) e recebe cada evento do servidor.
//
// Dois caminhos, para funcionar em qualquer rede:
//  1. Conexão contínua (EventSource): instantânea. Não funciona em alguns túneis (ex.: túnel rápido do Cloudflare).
//  2. Consulta rápida: se a conexão contínua ficar muda por mais de 20 s, o navegador passa a perguntar
//     ao servidor a cada 1,5 s o que mudou. Volta sozinho para o caminho 1 quando ele voltar a funcionar.
// Os eventos têm número de sequência, então nunca são entregues duas vezes.
const ouvintes = new Set();
let fonte = null;
let ultimaSeq = null;      // último evento já entregue às telas
let sinalContinuo = 0;     // quando a conexão contínua falou por último
let consultando = false;
let relogio = null;

function entregar(ev) {
  if (ev.seq != null) {
    if (ultimaSeq != null && ev.seq <= ultimaSeq) return; // já entregue
    ultimaSeq = ev.seq;
  }
  if (ev.tipo === "vivo") return;
  ouvintes.forEach((fn) => fn(ev));
}

async function consultar() {
  if (consultando || !ouvintes.size) return;
  consultando = true;
  try {
    const r = await fetch(`/api/eventos?depois=${ultimaSeq ?? ""}`, { cache: "no-store" });
    if (!r.ok) return;
    const d = await r.json();
    if (ultimaSeq == null) { ultimaSeq = d.seq; return; }
    if (d.reiniciou || d.perdeu) { ultimaSeq = d.seq; ouvintes.forEach((fn) => fn({ tipo: "reconectado" })); return; }
    (d.eventos || []).forEach(entregar);
    // Avança sempre o cursor mesmo se todos os eventos vierem filtrados (soMestre).
    if (d.seq != null && (ultimaSeq == null || d.seq > ultimaSeq)) ultimaSeq = d.seq;
  } catch {} finally { consultando = false; }
}

function iniciarRelogio() {
  if (relogio || typeof window === "undefined") return;
  relogio = setInterval(() => {
    if (document.hidden || !ouvintes.size) return;
    // Só consulta se a conexão contínua estiver muda (ou nunca tiver falado).
    if (Date.now() - sinalContinuo > 20000) consultar();
  }, 1500);
  // Ao voltar para a aba (ex.: celular desbloqueado), confere na hora o que mudou.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) consultar(); });
}

function conectar() {
  if (typeof window === "undefined") return;
  iniciarRelogio();
  if (fonte) return;
  fonte = new EventSource("/api/eventos");
  let caiu = false;
  fonte.onmessage = (m) => {
    try {
      sinalContinuo = Date.now();
      const ev = JSON.parse(m.data);
      // Se o sinal de vida mostra eventos que não vimos, pergunta o que foi.
      if (ev.tipo === "vivo" && ultimaSeq != null) {
        // Número menor que o que já vimos = o servidor reiniciou e a contagem recomeçou.
        if (ev.seq < ultimaSeq) { ultimaSeq = ev.seq; ouvintes.forEach((fn) => fn({ tipo: "reconectado" })); return; }
        if (ev.seq > ultimaSeq) consultar();
      }
      entregar(ev);
    } catch {}
  };
  fonte.onerror = () => {
    caiu = true; // normalmente o navegador tenta reconectar sozinho…
    if (fonte.readyState === EventSource.CLOSED) {
      // …mas se o servidor recusou (ex.: ninguém escolhido ainda), tentamos de novo daqui a pouco.
      fonte = null;
      setTimeout(() => { if (ouvintes.size) conectar(); }, 5000);
    }
  };
  fonte.onopen = () => {
    // Depois de uma queda, pede para todo mundo recarregar (pode ter perdido algum evento).
    if (caiu) ouvintes.forEach((fn) => fn({ tipo: "reconectado" }));
    caiu = false;
  };
}

export function assinarEventos(fn) {
  conectar();
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}

// Atalho em forma de hook: chama fn a cada evento enquanto o componente estiver na tela.
export function useEventos(fn, ativo = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!ativo) return;
    return assinarEventos((ev) => ref.current(ev));
  }, [ativo]);
}

// Lista de uma coleção. Recarrega na hora quando o servidor avisa que ela mudou
// (e, por segurança, também a cada 60 segundos).
export function useColecao(nome, { intervalo = 60000, ativo = true } = {}) {
  const [itens, setItens] = useState(null);
  const [erro, setErro] = useState("");
  const recarregar = useCallback(async () => {
    try {
      setItens(await api(`/api/dados/${nome}`));
      setErro("");
    } catch (e) {
      setErro(e.message);
    }
  }, [nome]);

  useEffect(() => {
    if (!ativo) return;
    recarregar();
    const t = setInterval(recarregar, intervalo);
    return () => clearInterval(t);
  }, [recarregar, intervalo, ativo]);

  useEventos((ev) => {
    if (ev.colecao === nome || ev.tipo === "reconectado") recarregar();
  }, ativo);

  return { itens, erro, recarregar };
}

// ---------- Imagens ----------
// Reduz a foto no próprio navegador (fotos de celular costumam ter 5–10 MB)
// e envia para o servidor. Devolve o endereço da imagem salva.
export async function enviarImagem(arquivo, ladoMaximo = 1200) {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem");
  let envio = arquivo;
  if (arquivo.type !== "image/gif") {
    const url = URL.createObjectURL(arquivo);
    try {
      const img = await new Promise((ok, falha) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => falha(new Error("Não foi possível ler a imagem"));
        i.src = url;
      });
      const escala = Math.min(1, ladoMaximo / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((ok) => canvas.toBlob(ok, "image/webp", 0.85));
      if (blob && blob.type === "image/webp") envio = blob;
      else envio = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const form = new FormData();
  form.append("imagem", envio, "imagem");
  const r = await fetch("/api/imagens", { method: "POST", body: form });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(dados.erro || "Erro ao enviar a imagem");
  return dados.url;
}

export function useJogadores() {
  const [jogadores, setJogadores] = useState([]);
  useEffect(() => { api("/api/jogadores").then(setJogadores); }, []);
  return jogadores;
}

// Executa "fn" só depois que a pessoa parar de digitar por "ms" milissegundos.
// Se a pessoa sair da tela antes disso, executa na hora (para não perder a última edição).
export function useAtraso(fn, ms = 800) {
  const t = useRef(null);
  const pendente = useRef(null);
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => () => {
    clearTimeout(t.current);
    if (pendente.current) ref.current(...pendente.current);
  }, []);
  return useCallback((...args) => {
    clearTimeout(t.current);
    pendente.current = args;
    t.current = setTimeout(() => {
      pendente.current = null;
      ref.current(...args);
    }, ms);
  }, [ms]);
}

// ----- Regras de D&D 5e -----
export const modificador = (valor) => {
  const n = valor === "" || valor == null ? 10 : Number(valor);
  return Math.floor(((Number.isFinite(n) ? n : 10) - 10) / 2);
};
export const comSinal = (n) => (n >= 0 ? `+${n}` : `${n}`);
export const bonusProficiencia = (nivel) => 2 + Math.floor((Math.max(1, Number(nivel) || 1) - 1) / 4);
export const rolar = (lados) => 1 + Math.floor(Math.random() * lados);
