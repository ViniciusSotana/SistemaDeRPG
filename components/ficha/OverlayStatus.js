"use client";
// Overlay de estado crítico. Jogadores aguardam a intervenção do mestre;
// somente o mestre pode minimizar para continuar administrando a ficha.
import { useState } from "react";
import Icone from "../Icone";

const VIGNETTES = {
  envenenado: "status-veneno",
  amedrontado: "status-medo",
  paralisado: "status-gelo",
  atordoado: "status-gelo",
  inconsciente: "status-gelo",
  petrificado: "status-gelo",
  cego: "status-cego",
  invisivel: "status-invisivel",
  enfeiticado: "status-encanto",
};

export default function OverlayStatus({ f, podeEditar, ehMestre = false, aoRolarMorte, aoAlterarMortes }) {
  const [minimizado, setMinimizado] = useState(false);
  const emZero = f.pvAtual !== "" && f.pvAtual != null && Number(f.pvAtual) <= 0;
  const condicoes = f.condicoes || [];
  const classeVinheta = condicoes.map((id) => VIGNETTES[id]).find(Boolean) || "";
  const sucessos = Number(f.mortes?.sucessos) || 0;
  const falhas = Number(f.mortes?.falhas) || 0;
  const estabilizado = sucessos >= 3;

  return (
    <>
      {classeVinheta && !emZero && <div className={`overlay-vinheta ${classeVinheta}`} aria-hidden="true" />}

      {emZero && (!ehMestre || !minimizado) && (
        <div className="overlay-morte overlay-morte-bloqueio" role="alertdialog" aria-modal="true" aria-label="Personagem com zero pontos de vida">
          <div className="morte-caveiras" aria-hidden="true">
            <span className="caveira c1"><Icone nome="morte" tamanho={68} /></span>
            <span className="caveira c2"><Icone nome="morte" tamanho={46} /></span>
            <span className="caveira c3"><Icone nome="morte" tamanho={52} /></span>
            <span className="caveira c4"><Icone nome="morte" tamanho={40} /></span>
          </div>
          <div className="overlay-morte-card">
            <span className="morte-icone-central"><Icone nome="morte" tamanho={56} /></span>
            <h2>{estabilizado ? "Estável, mas inconsciente" : falhas >= 3 ? "Estado crítico" : "À Beira da Morte"}</h2>
            <p className="suave">{ehMestre ? "O destino do personagem está em suas mãos." : "O mestre está acompanhando seu estado. Aguarde a resolução do teste na mesa."}</p>

            <div className="overlay-morte-contadores">
              <div>
                <small>Sucessos</small>
                <div className="morte-bolinhas">
                  {[1, 2, 3].map((n) => (
                    <button key={n} type="button" disabled={!ehMestre || !podeEditar} className={`morte-bolinha ok ${sucessos >= n ? "cheia" : ""}`} onClick={() => aoAlterarMortes({ ...f.mortes, sucessos: sucessos === n ? n - 1 : n })} aria-label={`${n} sucessos`} />
                  ))}
                </div>
              </div>
              <div>
                <small>Falhas</small>
                <div className="morte-bolinhas">
                  {[1, 2, 3].map((n) => (
                    <button key={n} type="button" disabled={!ehMestre || !podeEditar} className={`morte-bolinha falha ${falhas >= n ? "cheia" : ""}`} onClick={() => aoAlterarMortes({ ...f.mortes, falhas: falhas === n ? n - 1 : n })} aria-label={`${n} falhas`} />
                  ))}
                </div>
              </div>
            </div>

            {estabilizado && <p style={{ color: "var(--sucesso)", fontWeight: 700 }}>O personagem está estável. Ainda permanece com 0 PV.</p>}
            {falhas >= 3 && <p style={{ color: "var(--perigo)", fontWeight: 700 }}>Três falhas registradas. O mestre deve resolver o estado do personagem.</p>}

            {ehMestre ? (
              <div className="overlay-morte-acoes">
                <button type="button" className="botao" onClick={aoRolarMorte}><Icone nome="dado" tamanho={18}/> Registrar teste</button>
                <button type="button" className="botao sec" onClick={() => setMinimizado(true)}>Minimizar para administrar a mesa</button>
              </div>
            ) : (
              <div className="overlay-morte-acoes">
                <span className="morte-aguarde"><Icone nome="trancado" tamanho={16}/> Aguardando o mestre</span>
              </div>
            )}
          </div>
        </div>
      )}

      {emZero && ehMestre && minimizado && (
        <button type="button" className="btn-reabrir-morte" onClick={() => setMinimizado(false)}>
          <Icone nome="morte" tamanho={18}/> {f.nome}: 0 PV ({sucessos}/3 ✓ · {falhas}/3 ✕)
        </button>
      )}
    </>
  );
}
