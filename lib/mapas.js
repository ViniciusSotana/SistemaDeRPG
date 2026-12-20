// Atlas Completo de Baróvia & Cenários (24 mapas reais HD em data/mapas-originais/, fora de /public).
// - Jogadores recebem a versão achatada com nuvens renderizadas no servidor (sharp).
// - Memória persistente: mapas liberados (liberado: true) ficam salvos para sempre no Atlas do jogador!
import fs from "fs";
import path from "path";
import { lerDados, PASTA_DADOS, PASTA_IMAGENS, salvarDados } from "./servidor";

export const PASTA_MAPAS_ORIGINAIS = path.join(PASTA_DADOS, "mapas-originais");

export const CATEGORIAS_MAPA = [
  "Vale",
  "Cidades",
  "Igrejas",
  "Estradas",
  "Ermos",
  "Interiores",
];

export const MAPAS_BASE = [
  // Vale de Baróvia
  { id: "vale-brumas-padrao", nome: "Vale de Baróvia (Completo)", categoria: "Vale", imagemUrl: "privado:barovia-vale-oficial.webp", cobertoInicial: true, visivel: true, liberado: true, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.52, visivel: true }, pins: [], tokens: [] },
  { id: "barovia-pergaminho-padrao", nome: "Baróvia — Pergaminho Limpo", categoria: "Vale", imagemUrl: "privado:barovia-regional.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.52, visivel: false }, pins: [], tokens: [] },

  // Vilas & Cidades
  { id: "vila-barovia-padrao", nome: "Vila de Baróvia", categoria: "Cidades", imagemUrl: "privado:vila-barovia.webp", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "cidade-nevoa-padrao", nome: "Cidade Murada na Névoa", categoria: "Cidades", imagemUrl: "privado:cidade-nevoa.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "praca-gotica-padrao", nome: "Praça da Cidade Gótica", categoria: "Cidades", imagemUrl: "privado:praca-gotica.webp", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "portoes-cidade-padrao", nome: "Portões da Cidade Murada", categoria: "Cidades", imagemUrl: "privado:portoes-cidade.webp", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "cidade-pergaminho-padrao", nome: "Cidade Histórica (Pergaminho)", categoria: "Cidades", imagemUrl: "privado:cidade-pergaminho.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },

  // Igrejas & Catedrais
  { id: "igreja-gotica-padrao", nome: "Igreja Gótica (Térreo)", categoria: "Igrejas", imagemUrl: "privado:igreja-gotica.webp", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "catedral-abandonada-padrao", nome: "Catedral Abandonada", categoria: "Igrejas", imagemUrl: "privado:catedral-abandonada.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },

  // Estradas & Pontes
  { id: "encruzilhada-nevoa-padrao", nome: "Encruzilhada na Névoa", categoria: "Estradas", imagemUrl: "privado:encruzilhada-nevoa.webp", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "ponte-garganta-padrao", nome: "Ponte de Pedra e Garganta", categoria: "Estradas", imagemUrl: "privado:ponte-garganta.webp", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "estrada-ponte-padrao", nome: "Estrada e Ponte sobre o Rio", categoria: "Estradas", imagemUrl: "privado:estrada-ponte.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "estrada-floresta-padrao", nome: "Estrada na Floresta Sombria", categoria: "Estradas", imagemUrl: "privado:estrada-floresta.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.72, visivel: false }, pins: [], tokens: [] },
  { id: "estrada-neblina-padrao", nome: "Trilha Nebulosa na Mata", categoria: "Estradas", imagemUrl: "privado:estrada-floresta-neblina.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },

  // Cemitérios & Ermos
  { id: "cemiterio-barovia-padrao", nome: "Cemitério Baroviano", categoria: "Ermos", imagemUrl: "privado:cemiterio-barovia.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "entrada-mausoleu-padrao", nome: "Entrada do Mausoléu", categoria: "Ermos", imagemUrl: "privado:entrada-mausoleu.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "pantano-nebuloso-padrao", nome: "Pântano / Brejo Nebuloso", categoria: "Ermos", imagemUrl: "privado:pantano-nebuloso.webp", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "acampamento-lago-padrao", nome: "Acampamento na Margem do Lago", categoria: "Ermos", imagemUrl: "privado:acampamento-lago.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },

  // Interiores (Taverna, Mansões, Criptas & Castelo)
  { id: "taverna-padrao", nome: "Taverna Medieval (Noite)", categoria: "Interiores", imagemUrl: "privado:taverna-noite.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.55, visivel: false }, pins: [], tokens: [] },
  { id: "mansao-nobre-padrao", nome: "Mansão Nobre (Térreo)", categoria: "Interiores", imagemUrl: "privado:mansao-nobre.webp", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "mansao-padrao", nome: "Mansão Gótica", categoria: "Interiores", imagemUrl: "privado:mansao-gotica.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.75, visivel: false }, pins: [], tokens: [] },
  { id: "masmorra-padrao", nome: "Cripta / Masmorra de Pedra", categoria: "Interiores", imagemUrl: "privado:cripta-masmorra.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "cripta-circular-padrao", nome: "Cripta Circular", categoria: "Interiores", imagemUrl: "privado:cripta-circular.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.5, visivel: false }, pins: [], tokens: [] },
  { id: "castelo-padrao", nome: "Fortaleza / Castelo Gótico", categoria: "Interiores", imagemUrl: "privado:castelo-salao.jpg", cobertoInicial: true, visivel: true, liberado: false, versao: 3, tracos: [], grupo: { x: 0.5, y: 0.6, visivel: false }, pins: [], tokens: [] },
];

const MIGRACAO_SVG = new Map([
  ["/mapa-barovia-padrao.svg", "privado:barovia-vale-oficial.webp"],
  ["/mapa-estrada.svg", "privado:estrada-floresta.jpg"],
  ["/mapa-taverna.svg", "privado:taverna-noite.jpg"],
  ["/mapa-masmorra.svg", "privado:cripta-masmorra.jpg"],
]);

function clonar(obj) { return JSON.parse(JSON.stringify(obj)); }

function migrarImagemEnviada(url) {
  const m = /^\/api\/imagens\/([a-f0-9]{16}\.(jpg|png|webp|gif))$/i.exec(String(url || ""));
  if (!m) return null;
  const nomeOrigem = path.basename(m[1]);
  const origem = path.join(PASTA_IMAGENS, nomeOrigem);
  if (!fs.existsSync(origem)) return null;
  const nomePrivado = `mapa-${nomeOrigem}`;
  const destino = path.join(PASTA_MAPAS_ORIGINAIS, nomePrivado);
  if (!fs.existsSync(destino)) {
    fs.mkdirSync(PASTA_MAPAS_ORIGINAIS, { recursive: true });
    fs.copyFileSync(origem, destino);
  }
  return `privado:${nomePrivado}`;
}

function migrarImagemPublica(url) {
  const m = /^\/mapas\/([a-z0-9._-]+\.(?:jpg|jpeg|png|webp))$/i.exec(String(url || ""));
  if (!m) return null;
  const nome = path.basename(m[1]);
  const origem = path.join(process.cwd(), "public", "mapas", nome);
  const destino = path.join(PASTA_MAPAS_ORIGINAIS, nome);
  if (fs.existsSync(destino)) return `privado:${nome}`;
  if (fs.existsSync(origem)) {
    fs.mkdirSync(PASTA_MAPAS_ORIGINAIS, { recursive: true });
    fs.copyFileSync(origem, destino);
  }
  return fs.existsSync(destino) ? `privado:${nome}` : null;
}

export function lerMapas() {
  const base = clonar(MAPAS_BASE);
  const porIdBase = new Map(base.map((m) => [m.id, m]));
  const salvo = lerDados("mapas", null);
  if (!salvo || !Array.isArray(salvo.mapas) || salvo.mapas.length === 0) {
    return { ativoId: base[0].id, mapas: base };
  }

  let alterado = false;
  const mapasMigrados = salvo.mapas.map((m) => {
    const copia = clonar(m);
    const svg = MIGRACAO_SVG.get(copia.imagemUrl);
    if (svg) {
      copia.imagemUrl = svg;
      alterado = true;
    }
    if (String(copia.imagemUrl || "").startsWith("/mapas/")) {
      const privada = migrarImagemPublica(copia.imagemUrl);
      if (privada) { copia.imagemUrl = privada; alterado = true; }
    }
    if (String(copia.imagemUrl || "").startsWith("/api/imagens/")) {
      const privada = migrarImagemEnviada(copia.imagemUrl);
      if (privada) { copia.imagemUrl = privada; alterado = true; }
    }
    // Atualiza o mapa regional padrão para a edição 2600px de Baróvia se não tiver imagem custom
    const b = porIdBase.get(copia.id);
    if (b && !copia.categoria) { copia.categoria = b.categoria; alterado = true; }
    if (b && copia.id === "vale-brumas-padrao" && copia.imagemUrl === "privado:barovia-regional.jpg" && fs.existsSync(path.join(PASTA_MAPAS_ORIGINAIS, "barovia-vale-oficial.webp"))) {
      copia.imagemUrl = b.imagemUrl;
      copia.nome = b.nome;
      alterado = true;
    }
    if (!copia.categoria) copia.categoria = "Interiores";
    if (copia.liberado === undefined) {
      // Se já foi ativado/revelado antes, marca como liberado no Atlas!
      copia.liberado = copia.id === salvo.ativoId || copia.cobertoInicial === false || (Array.isArray(copia.tracos) && copia.tracos.length > 0);
      alterado = true;
    }
    if (!Array.isArray(copia.tracos)) copia.tracos = [];
    if (!Array.isArray(copia.pins)) copia.pins = [];
    if (!Array.isArray(copia.tokens)) copia.tokens = [];
    return copia;
  });

  const idsSalvos = new Set(mapasMigrados.map((m) => m.id));
  const faltantes = base.filter((b) => !idsSalvos.has(b.id));
  if (faltantes.length) alterado = true;
  const todos = [...mapasMigrados, ...faltantes];
  const ativoId = todos.some((m) => m.id === salvo.ativoId) ? salvo.ativoId : todos[0]?.id || null;
  if (alterado) salvarDados("mapas", { ativoId, mapas: todos }, { emitirEvento: false });
  return { ativoId, mapas: todos };
}

export function urlImagemMapa(mapa, versionada = true) {
  const base = `/api/mapas/${encodeURIComponent(mapa.id)}/imagem`;
  if (!versionada) return base;
  const versao = Number(mapa.versao) || 1;
  return `${base}?v=${versao}`;
}
