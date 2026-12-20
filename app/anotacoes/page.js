"use client";
import Catalogo from "../../components/Catalogo";

const CAMPOS = [
  { chave: "titulo", rotulo: "Título", largo: true },
  { chave: "sessaoNum", rotulo: "Sessão nº", tipo: "numero" },
  { chave: "texto", rotulo: "Texto", tipo: "area", linhas: 10, largo: true },
  { chave: "privada", rotulo: "Anotação privada", tipo: "marcar", dica: "marque para que só você veja esta nota" },
];

const data = (iso) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "");

export default function Anotacoes() {
  return (
    <Catalogo
      colecao="anotacoes"
      icone="📖"
      titulo="Anotações"
      campos={CAMPOS}
      campoTitulo="titulo"
      podeCriar={() => true}
      // Mais recentes primeiro
      ordenar={(a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm))}
      subtitulo={(i) => [i.autorNome, i.sessaoNum && `sessão ${i.sessaoNum}`, data(i.criadoEm)].filter(Boolean).join(" · ")}
      etiquetas={(i) => [i.privada && "privada"]}
      textoVazio="O diário está em branco. Escreva a primeira anotação!"
    />
  );
}
