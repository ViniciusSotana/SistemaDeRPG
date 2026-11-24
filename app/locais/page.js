"use client";
import Catalogo from "../../components/Catalogo";
import { SECOES_LOCAIS } from "../../lib/dnd";

const CAMPOS = [
  { chave: "nome", rotulo: "Nome", largo: true },
  { chave: "imagem", rotulo: "Imagem (opcional)", tipo: "imagem" },
  { chave: "regiao", rotulo: "Seção (cidade ou região)", tipo: "select", opcoes: SECOES_LOCAIS },
  { chave: "codigo", rotulo: "Área no livro", soMestre: true, dica: "ex.: N2" },
  { chave: "geral", rotulo: "É a visão geral da seção", tipo: "marcar", soMestre: true, dica: "aparece primeiro na seção" },
  { chave: "descricao", rotulo: "Descrição (o que os jogadores sabem)", tipo: "area", largo: true },
  { chave: "segredo", rotulo: "Notas secretas do mestre", tipo: "area", largo: true, soMestre: true },
  { chave: "visivel", rotulo: "Visível para os jogadores", tipo: "marcar", soMestre: true, dica: "marque quando o grupo descobrir este lugar" },
];

// Visão geral primeiro; depois pela área do livro (N1, N2, N10…) e pelo nome.
function ordemLocal(a, b) {
  if (!!b.geral - !!a.geral) return !!b.geral - !!a.geral;
  const ca = String(a.codigo || "~"), cb = String(b.codigo || "~");
  const c = ca.localeCompare(cb, "pt-BR", { numeric: true });
  return c || String(a.nome).localeCompare(String(b.nome), "pt-BR");
}

export default function Locais() {
  return (
    <Catalogo
      colecao="locais"
      icone="🏰"
      titulo="Locais"
      campos={CAMPOS}
      subtitulo={(i, _, s) => (s?.mestre && i.codigo ? `Área ${i.codigo}` : "")}
      agruparPor="regiao"
      navegarPorGrupo
      ordemGrupos={SECOES_LOCAIS}
      ordenar={ordemLocal}
      etiquetas={(i, s) => [s.mestre && !i.visivel && "oculto", i.geral && "visão geral"]}
      textoVazio="Nenhum lugar descoberto ainda."
    />
  );
}
