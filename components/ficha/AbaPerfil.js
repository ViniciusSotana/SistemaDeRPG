"use client";
import { useState } from "react";
import Link from "next/link";
import ImagemCampo from "../ImagemCampo";
import Icone from "../Icone";
import { CLASSES } from "../../lib/dnd";
import { subclassesDaClasse } from "../../lib/subclasses";

export default function AbaPerfil({ f, podeEditar, ehMestre, jogadores, aoAlterar, aoApagar }) {
  const [confirmar, setConfirmar] = useState(false);
  const subclasses = subclassesDaClasse(f.classe);

  return (
    <div className="ficha-aba-conteudo">
      <section className="secao">
        <div className="formulario">
          <div className="retrato">
            <ImagemCampo
              valor={f.imagem}
              podeEditar={podeEditar}
              redonda
              aoMudar={(url) => aoAlterar("imagem", url)}
            />
          </div>
          <label className="rotulo"><span>Nome</span><input className="campo" readOnly={!podeEditar} value={f.nome || ""} onChange={(e) => aoAlterar("nome", e.target.value)} /></label>
          <label className="rotulo"><span>Classe</span>
            <input className="campo" list="lista-classes" readOnly={!podeEditar} value={f.classe || ""} onChange={(e) => aoAlterar("classe", e.target.value)} />
            <datalist id="lista-classes">{CLASSES.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <label className="rotulo"><span>Subclasse</span>
            <input className="campo" list="lista-subclasses" readOnly={!podeEditar} value={f.subclasse || ""} onChange={(e) => aoAlterar("subclasse", e.target.value)} placeholder="Ex.: Juramento da Vingança" />
            <datalist id="lista-subclasses">{subclasses.map((s) => <option key={s.id} value={s.nome} />)}</datalist>
          </label>
          <label className="rotulo"><span>Nível · progressão pelo mestre</span><input className="campo" type="number" min="1" max="20" readOnly value={f.nivel ?? 1} title="O nível é atualizado pelo fluxo Evolução na central do mestre." /></label>
          <label className="rotulo"><span>Raça</span><input className="campo" readOnly={!podeEditar} value={f.raca || ""} onChange={(e) => aoAlterar("raca", e.target.value)} /></label>
          <label className="rotulo"><span>Antecedente</span><input className="campo" readOnly={!podeEditar} value={f.antecedente || ""} onChange={(e) => aoAlterar("antecedente", e.target.value)} /></label>
          <label className="rotulo"><span>Alinhamento</span><input className="campo" readOnly={!podeEditar} value={f.alinhamento || ""} onChange={(e) => aoAlterar("alinhamento", e.target.value)} /></label>
          <label className="rotulo"><span>XP</span><input className="campo" type="number" readOnly={!podeEditar} value={f.xp ?? 0} onChange={(e) => aoAlterar("xp", Number(e.target.value))} /></label>
          <label className="rotulo"><span>CA</span><input className="campo" type="number" readOnly={!podeEditar} value={f.ca ?? 10} onChange={(e) => aoAlterar("ca", Number(e.target.value))} /></label>
          <label className="rotulo"><span>PV Máx.</span><input className="campo" type="number" readOnly={!podeEditar} value={f.pvMax ?? 10} onChange={(e) => aoAlterar("pvMax", Number(e.target.value))} /></label>
          <label className="rotulo"><span>Deslocamento</span><input className="campo" readOnly={!podeEditar} value={f.deslocamento || ""} onChange={(e) => aoAlterar("deslocamento", e.target.value)} /></label>
          <label className="rotulo"><span>Bônus Iniciativa</span><input className="campo" type="number" readOnly={!podeEditar} value={f.iniciativaBonus ?? 0} onChange={(e) => aoAlterar("iniciativaBonus", Number(e.target.value))} /></label>
          {ehMestre && (
            <label className="rotulo"><span>Jogador</span>
              <select className="campo" value={f.dono || ""} onChange={(e) => aoAlterar("dono", e.target.value)}>
                <option value="">— sem jogador —</option>
                {jogadores.map((j) => <option key={j.id} value={j.id}>{j.nome}</option>)}
              </select>
            </label>
          )}
        </div>
      </section>

      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="pena" tamanho={18} /> Anotações Pessoais</h2>
          <Link href="/anotacoes" className="botao sec mini">
            <Icone nome="diario" tamanho={14} /> Diário da Mesa
          </Link>
        </div>
        <p className="suave-min" style={{ marginBottom: ".45rem" }}>
          Rascunho exclusivo da sua ficha (só você e o Mestre veem). Para notas compartilhadas ou por sessão, use o Diário da Mesa.
        </p>
        <textarea
          className="campo"
          rows={6}
          readOnly={!podeEditar}
          value={f.anotacoesPessoais || ""}
          onChange={(e) => aoAlterar("anotacoesPessoais", e.target.value)}
          placeholder="Pistas, promessas, nomes importantes, planos do personagem…"
        />
      </section>

      <section className="secao">
        <h2>Características &amp; Talentos</h2>
        <textarea className="campo" rows={5} readOnly={!podeEditar} value={f.caracteristicas || ""} onChange={(e) => aoAlterar("caracteristicas", e.target.value)} />
        <h2 style={{ marginTop: "1rem" }}>Idiomas &amp; Proficiências</h2>
        <textarea className="campo" rows={3} readOnly={!podeEditar} value={f.idiomas || ""} onChange={(e) => aoAlterar("idiomas", e.target.value)} />
      </section>

      <section className="secao">
        <h2>História &amp; Traços</h2>
        <div className="formulario">
          <label className="rotulo largo"><span>Traços de Personalidade</span><textarea className="campo" rows={2} readOnly={!podeEditar} value={f.personalidade || ""} onChange={(e) => aoAlterar("personalidade", e.target.value)} /></label>
          <label className="rotulo"><span>Ideais</span><textarea className="campo" rows={2} readOnly={!podeEditar} value={f.ideais || ""} onChange={(e) => aoAlterar("ideais", e.target.value)} /></label>
          <label className="rotulo"><span>Vínculos</span><textarea className="campo" rows={2} readOnly={!podeEditar} value={f.vinculos || ""} onChange={(e) => aoAlterar("vinculos", e.target.value)} /></label>
          <label className="rotulo"><span>Defeitos</span><textarea className="campo" rows={2} readOnly={!podeEditar} value={f.defeitos || ""} onChange={(e) => aoAlterar("defeitos", e.target.value)} /></label>
          <label className="rotulo largo"><span>História</span><textarea className="campo" rows={5} readOnly={!podeEditar} value={f.historia || ""} onChange={(e) => aoAlterar("historia", e.target.value)} /></label>
        </div>
      </section>

      {podeEditar && (
        <section className="secao">
          <div className="linha esquerda" style={{ marginTop: 0 }}>
            <label className="marcar" style={{ gridColumn: "auto" }}>
              <input type="checkbox" checked={!!f.controlarPeso} onChange={(e) => aoAlterar("controlarPeso", e.target.checked)} />
              Controlar peso/carga na Mochila
            </label>
            <span className="espaco" />
            <button
              type="button"
              className={`botao ${confirmar ? "perigo" : "sec"}`}
              onClick={() => (confirmar ? aoApagar() : setConfirmar(true))}
            >
              <Icone nome="apagar" tamanho={16} /> {confirmar ? "Confirmar exclusão?" : "Apagar ficha"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
