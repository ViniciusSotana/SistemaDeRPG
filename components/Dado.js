// d20 desenhado em SVG (vista de frente de um icosaedro). Usado como marca da mesa e nas rolagens.
// valor: número mostrado na face central (opcional); rolando: aplica a animação de giro.
export default function Dado({ tamanho = 40, valor = 20, rolando = false, titulo = "d20", className = "" }) {
  const hex = [[50, 3], [91, 26.5], [91, 73.5], [50, 97], [9, 73.5], [9, 26.5]];
  const tri = [[50, 24], [25.5, 67], [74.5, 67]];
  const p = (l) => l.map((x) => x.join(",")).join(" ");
  const arestas = [[0, 0], [0, 1], [0, 5], [1, 5], [1, 4], [1, 3], [2, 1], [2, 2], [2, 3]];
  return (
    <svg className={`dado ${rolando ? "rolando" : ""} ${className}`} width={tamanho} height={tamanho} viewBox="0 0 100 100" role="img" aria-label={titulo}>
      <polygon points={p(hex)} className="dado-corpo" />
      <polygon points={p(tri)} className="dado-face" />
      {arestas.map(([t, h], i) => (
        <line key={i} x1={tri[t][0]} y1={tri[t][1]} x2={hex[h][0]} y2={hex[h][1]} className="dado-aresta" />
      ))}
      <polygon points={p(hex)} className="dado-contorno" />
      {valor !== null && valor !== undefined && (
        <text x="50" y="56" textAnchor="middle" dominantBaseline="middle" className="dado-numero"
          style={{ fontSize: String(valor).length > 2 ? 15 : 20 }}>{valor}</text>
      )}
    </svg>
  );
}
