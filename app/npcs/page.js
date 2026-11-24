"use client";
import Catalogo from "../../components/Catalogo";
import { REGIOES } from "../../lib/dnd";

const CAMPOS = [
  { chave: "nome", rotulo: "Nome", largo: true },
  { chave: "imagem", rotulo: "Imagem (opcional)", tipo: "imagem" },
  { chave: "tipo", rotulo: "Relação", tipo: "select", opcoes: ["Aliado", "Neutro", "Hostil", "Monstro", "Desconhecido"] },
  { chave: "regiao", rotulo: "Região", tipo: "select", opcoes: REGIOES },
  { chave: "local", rotulo: "Onde encontrar" },
  { chave: "ca", rotulo: "CA", tipo: "numero", soMestre: true },
  { chave: "pv", rotulo: "PV máximo", tipo: "numero", soMestre: true },
  { chave: "nd", rotulo: "Nível de desafio (ND)", soMestre: true },
  { chave: "descricao", rotulo: "Descrição (o que os jogadores sabem)", tipo: "area", largo: true },
  { chave: "segredo", rotulo: "Notas secretas do mestre", tipo: "area", largo: true, soMestre: true },
  { chave: "visivel", rotulo: "Visível para os jogadores", tipo: "marcar", soMestre: true, dica: "marque quando o grupo conhecer este NPC" },
];

export default function Npcs() {
  return (
    <Catalogo
      colecao="npcs"
      icone="🧛"
      titulo="NPCs"
      campos={CAMPOS}
      subtitulo={(i) => [i.tipo, i.regiao].filter(Boolean).join(" · ")}
      filtros={[{ chave: "regiao", rotulo: "Região" }, { chave: "tipo", rotulo: "Relação" }]}
      etiquetas={(i, s) => [s.mestre && !i.visivel && "oculto"]}
      textoVazio="Nenhum NPC conhecido ainda."
    />
  );
}
