import Link from "next/link";

// Cabeçalho padrão das telas internas.
export default function Topo({ icone, titulo, sessao, voltar = "/", children }) {
  return (
    <header className="topo">
      <div>
        <Link href={voltar} className="voltar">← Voltar</Link>
        <h1>{icone} {titulo}</h1>
        {sessao && <p className="suave">{sessao.mestre ? "Modo Mestre" : sessao.nome}</p>}
      </div>
      <div className="linha">{children}</div>
    </header>
  );
}
