// Desenho da lua (SVG) para qualquer fase.
// p = fração do ciclo: 0 = nova, 0,25 = quarto crescente, 0,5 = cheia, 0,75 = quarto minguante.
// A parte iluminada é desenhada como meia circunferência + uma meia elipse (o "terminador").
export default function Lua({ p, tamanho = 40, titulo }) {
  const r = 45, c = 50;
  const k = Math.cos(2 * Math.PI * p); // 1 = nova, -1 = cheia
  const crescendo = p < 0.5;           // crescendo: lado direito iluminado (hemisfério norte)
  const rx = Math.abs(k) * r;
  const arcoExterno = crescendo ? 1 : 0;
  const arcoInterno = crescendo ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
  const iluminada = `M ${c} ${c - r} A ${r} ${r} 0 0 ${arcoExterno} ${c} ${c + r} A ${rx} ${r} 0 0 ${arcoInterno} ${c} ${c - r} Z`;
  const quaseNova = p < 0.02 || p > 0.98;
  return (
    <svg className="lua" width={tamanho} height={tamanho} viewBox="0 0 100 100" role="img" aria-label={titulo}>
      {titulo && <title>{titulo}</title>}
      <defs>
        <radialGradient id="brilhoLua" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fbf6e6" />
          <stop offset="100%" stopColor="#d9cfae" />
        </radialGradient>
      </defs>
      <circle cx={c} cy={c} r={r} fill="#1d1a22" stroke="#4a4452" strokeWidth="1.5" />
      {!quaseNova && <path d={iluminada} fill="url(#brilhoLua)" />}
    </svg>
  );
}
