"use client";
import { recursosDaClasse } from "../../lib/recursos-classe";

export default function RecursosClasse({ ficha, podeEditar, aoAlterar }) {
  const recursos = recursosDaClasse(ficha);
  const registrados = Array.isArray(ficha.recursosClasse) ? ficha.recursosClasse : [];
  const caracteristicas = Array.isArray(ficha.caracteristicasDesbloqueadas) ? [...ficha.caracteristicasDesbloqueadas].sort((a, b) => Number(a.nivel) - Number(b.nivel)) : [];
  const talentos = Array.isArray(ficha.talentos) ? ficha.talentos : [];
  const evolucoes = Array.isArray(ficha.evolucoes) ? [...ficha.evolucoes].sort((a, b) => Number(b.nivel) - Number(a.nivel)) : [];
  if (!recursos.length && !caracteristicas.length && !talentos.length && !evolucoes.length) return null;

  function marcar(id, indice) {
    if (!podeEditar) return;
    const recurso = recursos.find((r) => r.id === id);
    if (!recurso || !recurso.max) return;
    const atual = Math.min(recurso.max, Math.max(0, Number(recurso.gastos) || 0));
    const disponiveis = recurso.max - atual;
    const gastos = indice < disponiveis ? atual + 1 : Math.max(0, atual - 1);
    const proximo = registrados.filter((r) => r.id !== id);
    proximo.push({ id, gastos: Math.max(0, Math.min(recurso.max, gastos)) });
    aoAlterar("recursosClasse", proximo);
  }

  return (
    <div className="ficha-recursos-evolucao">
    {recursos.length > 0 && <section className="secao recursos-classe" aria-label="Recursos da classe">
      <div className="secao-cab">
        <div>
          <h2>Recursos da classe</h2>
          <p className="suave">Usos e recuperações de acordo com sua classe e nível.</p>
        </div>
      </div>
      <div className="recursos-classe-grade">
        {recursos.map((r) => (
          <article className="recurso-classe-card" key={r.id}>
            <div className="recurso-classe-topo">
              <strong>{r.nome}</strong>
              <small>{r.recarga === "curto" ? "Descanso curto" : r.recarga === "longo" ? "Descanso longo" : r.recarga === "ilimitado" ? "Uso ilimitado" : "Passivo"}</small>
            </div>
            {r.max ? (
              <div className="recurso-pips" role="group" aria-label={`${r.nome}: ${r.max - r.gastos} de ${r.max} disponíveis`}>
                {Array.from({ length: r.max }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`recurso-pip ${i < r.max - r.gastos ? "disponivel" : "gasto"}`}
                    disabled={!podeEditar}
                    onClick={() => marcar(r.id, i)}
                    aria-label={`${r.nome}, uso ${i + 1}, ${i < r.max - r.gastos ? "disponível" : "gasto"}`}
                    title="Toque para marcar ou recuperar um uso"
                  />
                ))}
                <b>{r.max - r.gastos}/{r.max}</b>
              </div>
            ) : <span className="recurso-passivo">{r.recarga === "ilimitado" ? "∞ Usos disponíveis" : "Característica passiva"}</span>}
            {r.detalhe && <p>{r.detalhe}</p>}
          </article>
        ))}
      </div>
    </section>}
    {caracteristicas.length > 0 && <section className="secao caracteristicas-desbloqueadas" aria-label="Características desbloqueadas">
      <div className="secao-cab"><h2>Características da classe</h2><span className="suave-min">Até o nível {ficha.nivel || 1}</span></div>
      <div className="caracteristicas-lista">
        {caracteristicas.map((item, i) => <article key={`${item.nivel}-${item.nome}-${i}`} className="caracteristica-desbloqueada"><span className="caracteristica-nivel">NV {item.nivel}</span><strong>{item.nome}</strong></article>)}
      </div>
    </section>}
    {talentos.length > 0 && <section className="secao talentos-ficha" aria-label="Talentos">
      <h2>Talentos</h2><div className="talentos-lista">{talentos.map((t, i) => <span className="talento-ficha" key={`${t.nome}-${i}`}>{t.nome}{t.nivel ? <small> · Nv {t.nivel}</small> : null}</span>)}</div>
    </section>}
    {evolucoes.length > 0 && <section className="secao historico-evolucao" aria-label="Histórico de evolução">
      <h2>Histórico de evolução</h2>
      <div className="evolucoes-lista">{evolucoes.map((e, i) => <article className="evolucao-registro" key={`${e.nivel}-${i}`}>
        <strong>Nível {e.nivel} <span>+{e.pvGanho || 0} PV</span></strong>
        {e.aumentoAtributos && <small>{e.aumentoAtributos.tipo === "talento" ? `Talento: ${e.aumentoAtributos.nome}` : e.aumentoAtributos.tipo === "mais2" ? `+2 ${e.aumentoAtributos.atributo?.toUpperCase()}` : `+1 ${e.aumentoAtributos.atributo1?.toUpperCase()} e +1 ${e.aumentoAtributos.atributo2?.toUpperCase()}`}</small>}
        {e.escolhas && <p>{e.escolhas}</p>}{e.magias && <p><b>Magias registradas na evolução:</b> {e.magias}</p>}{e.observacoes && <p>{e.observacoes}</p>}
      </article>)}</div>
    </section>}
    </div>
  );
}
