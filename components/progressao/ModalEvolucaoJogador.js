"use client";
import { useEffect, useState } from "react";
import Modal from "../Modal";

const ATRIBUTOS = [
  ["for", "Força"], ["des", "Destreza"], ["con", "Constituição"],
  ["int", "Inteligência"], ["sab", "Sabedoria"], ["car", "Carisma"],
];

export default function ModalEvolucaoJogador({ aberto, processo, participante, aoEnviar }) {
  const [dado, setDado] = useState("");
  const [escolhas, setEscolhas] = useState("");
  const [magias, setMagias] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [tipoAumento, setTipoAumento] = useState("mais2");
  const [atributo, setAtributo] = useState("for");
  const [atributo1, setAtributo1] = useState("for");
  const [atributo2, setAtributo2] = useState("des");
  const [talento, setTalento] = useState("");
  const [talentoCon, setTalentoCon] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  useEffect(() => {
    if (aberto) {
      setDado(""); setEscolhas(""); setMagias(""); setObservacoes("");
      setTipoAumento("mais2"); setAtributo("for"); setAtributo1("for"); setAtributo2("des"); setTalento(""); setTalentoCon(false); setEnviando(false); setErroEnvio("");
    }
  }, [aberto, participante?.fichaId]);
  if (!aberto || !participante) return null;
  const precisaAumento = (participante.desbloqueios || []).includes("Aumento no Valor de Atributo ou talento");
  const atributosAtuais = participante.atributos || {};
  const validoMais2 = Number(atributosAtuais[atributo] ?? 10) + 2 <= 20;
  const validoDois = atributo1 !== atributo2 && Number(atributosAtuais[atributo1] ?? 10) + 1 <= 20 && Number(atributosAtuais[atributo2] ?? 10) + 1 <= 20;
  const aumentoValido = !precisaAumento || (tipoAumento === "mais2" ? validoMais2 : tipoAumento === "doisMais1" ? validoDois : !!talento.trim() && (!talentoCon || Number(atributosAtuais.con ?? 10) < 20));
  let conDepoisScore = Number(atributosAtuais.con ?? 10);
  if (precisaAumento && tipoAumento === "mais2" && atributo === "con") conDepoisScore += 2;
  if (precisaAumento && tipoAumento === "doisMais1" && [atributo1, atributo2].includes("con")) conDepoisScore += 1;
  if (precisaAumento && tipoAumento === "talento" && talentoCon) conDepoisScore += 1;
  const modConAntes = Math.floor((Number(atributosAtuais.con ?? 10) - 10) / 2);
  const modConDepois = Math.floor((Math.min(20, conDepoisScore) - 10) / 2);
  const ajusteRetroativoCon = Math.max(0, modConDepois - modConAntes) * Math.max(0, Number(participante.nivelDestino) - 1);
  const ganho = Math.max(1, (Number(dado) || 0) + modConDepois) + ajusteRetroativoCon;

  async function enviar() {
    const n = Number(dado);
    if (!Number.isInteger(n) || n < 1 || n > participante.dadoVida || !aumentoValido) return;
    const aumentoAtributos = !precisaAumento ? null : tipoAumento === "talento"
      ? { tipo: "talento", nome: talento.trim(), bonusCon: talentoCon ? 1 : 0 }
      : tipoAumento === "mais2" ? { tipo: "mais2", atributo }
      : { tipo: "doisMais1", atributo1, atributo2 };
    setEnviando(true);
    setErroEnvio("");
    try {
      await aoEnviar({ resultadoDado: n, escolhas, magias, observacoes, aumentoAtributos });
    } catch (e) {
      setErroEnvio(e.message || "Não foi possível enviar a evolução. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal aberto={aberto} titulo={`Você chegou ao nível ${participante.nivelDestino}`} grande>
      <div className="evolucao-jogador">
        <div className="evolucao-hero">
          <span className="evolucao-selo">✦ NOVO CAPÍTULO</span>
          <strong>{participante.fichaNome}</strong>
          <span>{participante.classe} · Nível {participante.nivelAtual} → {participante.nivelDestino}</span>
        </div>
        {participante.motivoRevisao && <p className="aviso">O mestre pediu uma revisão: {participante.motivoRevisao}</p>}
        <section className="evolucao-bloco">
          <h3>O que seu personagem desbloqueia</h3>
          {participante.desbloqueios?.length ? (
            <ul className="evolucao-desbloqueios">{participante.desbloqueios.map((x, i) => <li key={`${i}-${x}`}>{x}</li>)}</ul>
          ) : <p className="suave">Nenhum recurso novo automático listado para este nível. Revise sua classe e subclasse com o mestre.</p>}
          <p className="suave-min">Guia de progressão D&D 5e (2014). Escolhas que dependem da subclasse ou da mesa são revisadas pelo mestre.</p>
        </section>
        <section className="evolucao-bloco">
          <h3>Seus pontos de vida</h3>
          <p className="suave-min">Role fisicamente seu dado de vida e informe o resultado abaixo.</p>
          <div className="evolucao-pv-grid">
            <label className="rotulo"><span>Resultado do d{participante.dadoVida}</span><input className="campo evolucao-dado" inputMode="numeric" pattern="[0-9]*" type="number" min="1" max={participante.dadoVida} value={dado} onChange={(e) => setDado(e.target.value)} placeholder="Ex.: 6" /></label>
            <div className="evolucao-conta"><span>Mod. CON após escolhas</span><strong>{modConDepois >= 0 ? "+" : ""}{modConDepois}</strong></div>
            <div className="evolucao-conta destaque"><span>PV que serão adicionados</span><strong>+{dado ? ganho : "—"}</strong></div>
          </div>
          {dado && (!Number.isInteger(Number(dado)) || Number(dado) < 1 || Number(dado) > participante.dadoVida) && <p className="erro">O resultado precisa ser um número inteiro entre 1 e {participante.dadoVida}.</p>}
          {ajusteRetroativoCon > 0 && <p className="suave-min">O aumento de Constituição também acrescenta {ajusteRetroativoCon} PV pelos níveis anteriores.</p>}
        </section>
        {precisaAumento && (
          <section className="evolucao-bloco">
            <h3>Aumento de atributo ou talento</h3>
            <p className="suave-min">Este nível concede essa escolha. O aumento será aplicado somente depois da aprovação do mestre.</p>
            <div className="evolucao-opcoes-aumento">
              <label className={`evolucao-opcao ${tipoAumento === "mais2" ? "ativa" : ""}`}><input type="radio" name="tipo-aumento" checked={tipoAumento === "mais2"} onChange={() => setTipoAumento("mais2")}/><span>+2 em um atributo</span></label>
              <label className={`evolucao-opcao ${tipoAumento === "doisMais1" ? "ativa" : ""}`}><input type="radio" name="tipo-aumento" checked={tipoAumento === "doisMais1"} onChange={() => setTipoAumento("doisMais1")}/><span>+1 em dois atributos</span></label>
              <label className={`evolucao-opcao ${tipoAumento === "talento" ? "ativa" : ""}`}><input type="radio" name="tipo-aumento" checked={tipoAumento === "talento"} onChange={() => setTipoAumento("talento")}/><span>Escolher um talento</span></label>
            </div>
            {tipoAumento === "mais2" && <label className="rotulo"><span>Atributo (+2)</span><select className="campo" value={atributo} onChange={(e) => setAtributo(e.target.value)}>{ATRIBUTOS.map(([id, nome]) => <option key={id} value={id} disabled={Number(atributosAtuais[id] ?? 10) + 2 > 20}>{nome} · atual {atributosAtuais[id] ?? 10}</option>)}</select></label>}
            {tipoAumento === "doisMais1" && <div className="evolucao-pv-grid"><label className="rotulo"><span>Primeiro atributo (+1)</span><select className="campo" value={atributo1} onChange={(e) => setAtributo1(e.target.value)}>{ATRIBUTOS.map(([id, nome]) => <option key={id} value={id} disabled={Number(atributosAtuais[id] ?? 10) + 1 > 20}>{nome}</option>)}</select></label><label className="rotulo"><span>Segundo atributo (+1)</span><select className="campo" value={atributo2} onChange={(e) => setAtributo2(e.target.value)}>{ATRIBUTOS.map(([id, nome]) => <option key={id} value={id} disabled={id === atributo1 || Number(atributosAtuais[id] ?? 10) + 1 > 20}>{nome}</option>)}</select></label></div>}
            {tipoAumento === "talento" && <>
              <label className="rotulo"><span>Nome do talento</span><input className="campo" value={talento} onChange={(e) => setTalento(e.target.value)} maxLength={100} placeholder="Informe o talento escolhido"/></label>
              <label className="evolucao-opcao"><input type="checkbox" checked={talentoCon} onChange={(e) => setTalentoCon(e.target.checked)}/><span>Este talento aumenta Constituição em +1</span></label>
            </>}
            {!aumentoValido && <p className="erro">Verifique a escolha. O atributo não pode passar de 20 e os dois atributos precisam ser diferentes.</p>}
          </section>
        )}
        <section className="evolucao-bloco">
          <h3>Outras escolhas</h3>
          <label className="rotulo"><span>Habilidades, opções de classe ou subclasse</span><textarea className="campo" rows={3} value={escolhas} onChange={(e) => setEscolhas(e.target.value)} placeholder="Registre escolhas que precisam ser revisadas pelo mestre…" /></label>
          <label className="rotulo"><span>Magias aprendidas, escolhidas ou preparadas</span><textarea className="campo" rows={3} value={magias} onChange={(e) => setMagias(e.target.value)} placeholder="Uma magia por linha ou separe por vírgula. O mestre revisa antes de adicionar ao grimório…" /></label>
          <label className="rotulo"><span>Observações (opcional)</span><textarea className="campo" rows={2} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Dúvidas ou detalhes para o mestre…" /></label>
        </section>
        {erroEnvio && <p className="erro" role="alert">{erroEnvio}</p>}
        <div className="evolucao-rodape">
          <p className="suave-min">O mestre revisa sua evolução. Nível, PV e escolhas só mudam depois da aprovação.</p>
          <button type="button" className="botao destaque" disabled={enviando || !dado || !Number.isInteger(Number(dado)) || Number(dado) < 1 || Number(dado) > participante.dadoVida || !aumentoValido} onClick={enviar}>{enviando ? "Enviando…" : "Enviar evolução ao mestre"}</button>
        </div>
      </div>
    </Modal>
  );
}
