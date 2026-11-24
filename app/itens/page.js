"use client";
// Itens: três categorias — Arma, Armadura e Itens Gerais.
// Cada categoria mostra só os campos que fazem sentido para ela (ex.: dano só em Arma).
import Catalogo from "../../components/Catalogo";
import { ARMAS_BASE, ARMADURAS_BASE, CATEGORIAS_ITENS } from "../../lib/dnd";

const eArma = (d) => d.categoria === "Arma";
const eArmadura = (d) => d.categoria === "Armadura";
const eGeral = (d) => d.categoria === "Itens Gerais";

const CAMPOS = [
  { chave: "nome", rotulo: "Nome", largo: true },
  { chave: "imagem", rotulo: "Imagem (opcional)", tipo: "imagem" },
  { chave: "categoria", rotulo: "Categoria", tipo: "select", opcoes: CATEGORIAS_ITENS },
  // --- Itens gerais ---
  { chave: "tipo", rotulo: "Tipo", tipo: "select", mostrarSe: eGeral,
    opcoes: ["Relíquia", "Item de enredo", "Documento", "Item maravilhoso", "Anel", "Varinha/Cajado", "Poção", "Pergaminho", "Tesouro", "Outro"] },
  // --- Arma ---
  { chave: "armaBase", rotulo: "Tipo de arma", tipo: "select", opcoes: ARMAS_BASE.map((a) => a.nome), mostrarSe: eArma },
  { chave: "dano", rotulo: "Dano", mostrarSe: eArma },
  { chave: "danoExtra", rotulo: "Dano extra", largo: true, mostrarSe: eArma },
  { chave: "propriedades", rotulo: "Propriedades (alcance, versátil, acuidade…)", largo: true, mostrarSe: eArma },
  // --- Armadura ---
  { chave: "tipoArmadura", rotulo: "Tipo de armadura", tipo: "select", opcoes: ARMADURAS_BASE.map((a) => a.nome), mostrarSe: eArmadura },
  { chave: "ca", rotulo: "Classe de Armadura (CA)", mostrarSe: eArmadura },
  { chave: "forcaMin", rotulo: "Força mínima", tipo: "numero", mostrarSe: eArmadura },
  { chave: "furtividade", rotulo: "Desvantagem em Furtividade", tipo: "marcar", mostrarSe: eArmadura },
  // --- Comuns ---
  { chave: "bonus", rotulo: "Bônus mágico (+)", tipo: "numero", mostrarSe: (d) => eArma(d) || eArmadura(d) },
  { chave: "raridade", rotulo: "Raridade", tipo: "select", opcoes: ["Comum", "Incomum", "Raro", "Muito raro", "Lendário", "Artefato"] },
  { chave: "portador", rotulo: "Com quem está", tipo: "jogador" },
  { chave: "sintonia", rotulo: "Requer sintonização", tipo: "marcar" },
  { chave: "descricao", rotulo: "Descrição e efeitos", tipo: "area", linhas: 6, largo: true },
  { chave: "segredo", rotulo: "Notas secretas do mestre", tipo: "area", largo: true, soMestre: true },
  { chave: "visivel", rotulo: "Visível para os jogadores", tipo: "marcar", soMestre: true, dica: "marque quando o grupo encontrar o item" },
];

const mais = (n) => (Number(n) > 0 ? ` +${n}` : "");

function subtitulo(i, { nomeJogador }) {
  let detalhe;
  if (eArma(i)) detalhe = [`${i.armaBase || "Arma"}${mais(i.bonus)}`, i.dano];
  else if (eArmadura(i)) detalhe = [`${i.tipoArmadura || "Armadura"}${mais(i.bonus)}`, i.ca && `CA ${i.ca}`];
  else detalhe = [i.tipo];
  return [...detalhe, i.raridade, i.portador && `com ${nomeJogador(i.portador)}`].filter(Boolean).join(" · ");
}

export default function Itens() {
  return (
    <Catalogo
      colecao="itens"
      icone="🎒"
      titulo="Itens"
      campos={CAMPOS}
      novoPadrao={{ categoria: "Itens Gerais" }}
      subtitulo={subtitulo}
      etiquetas={(i, s) => [s.mestre && !i.visivel && "oculto", i.categoria, i.sintonia && "sintonia"]}
      filtros={[
        { chave: "categoria", rotulo: "Categoria", opcoes: CATEGORIAS_ITENS, abas: true },
        { chave: "raridade", rotulo: "Raridade" },
      ]}
      textoVazio="Nenhum item encontrado ainda."
    />
  );
}
