"use client";
import { useEffect, useState } from "react";
import Modal from "../Modal";
import Icone from "../Icone";

/** Interface rápida para registrar dados físicos lançados na mesa. */
export default function SheetDadoFisico({ entrada, aoFechar, aoConfirmar }) {
  const [primeiro, setPrimeiro] = useState("");
  const [segundo, setSegundo] = useState("");
  const [totalDano, setTotalDano] = useState("");

  useEffect(() => {
    setPrimeiro("");
    setSegundo("");
    setTotalDano("");
  }, [entrada?.id]);

  if (!entrada) return null;

  const ehDano = entrada.tipo === "dano";
  const precisaDois = entrada.tipo === "d20" && entrada.modo !== "normal";
  const a = Number(primeiro);
  const b = Number(segundo);
  const validoD20 = Number.isInteger(a) && a >= 1 && a <= 20 && (!precisaDois || (Number.isInteger(b) && b >= 1 && b <= 20));
  const validoDano = Number.isFinite(Number(totalDano)) && totalDano !== "" && Number(totalDano) >= 0;

  function confirmar() {
    if (ehDano) {
      if (!validoDano) return;
      aoConfirmar({ total: Math.floor(Number(totalDano)) });
      return;
    }
    if (!validoD20) return;
    aoConfirmar({ primeiro: a, segundo: precisaDois ? b : null });
  }

  return (
    <Modal
      aberto
      titulo={ehDano ? "Registrar dano dos dados físicos" : "Registrar resultado do d20"}
      aoFechar={aoFechar}
      className="sheet-dado-fisico"
      rodape={(
        <>
          <button type="button" className="botao sec" onClick={aoFechar}>Cancelar</button>
          <button type="button" className="botao" onClick={confirmar} disabled={ehDano ? !validoDano : !validoD20}>
            <Icone nome="check" tamanho={16}/> Confirmar resultado
          </button>
        </>
      )}
    >
      <div className="dado-fisico-contexto">
        <span className="dado-fisico-selo"><Icone nome="dado" tamanho={22}/></span>
        <div>
          <strong>{entrada.titulo}</strong>
          <small>{ehDano ? `Fórmula: ${entrada.formula}` : `Bônus aplicado automaticamente: ${entrada.bonus >= 0 ? "+" : ""}${entrada.bonus}`}</small>
        </div>
      </div>

      {ehDano ? (
        <label className="rotulo largo dado-fisico-campo">
          <span>Some os dados físicos e informe o dano total</span>
          <input className="campo input-dado-fisico" type="number" inputMode="numeric" min="0" max="999" autoFocus value={totalDano} onChange={(e) => setTotalDano(e.target.value)} placeholder="Ex.: 12" onKeyDown={(e) => e.key === "Enter" && confirmar()}/>
        </label>
      ) : (
        <div className={`dado-fisico-dados ${precisaDois ? "dois" : "um"}`}>
          <label className="rotulo">
            <span>{precisaDois ? "Primeiro d20" : "Resultado do d20"}</span>
            <input className="campo input-dado-fisico" type="number" inputMode="numeric" min="1" max="20" autoFocus value={primeiro} onChange={(e) => setPrimeiro(e.target.value)} placeholder="1–20" onKeyDown={(e) => e.key === "Enter" && confirmar()}/>
          </label>
          {precisaDois && (
            <label className="rotulo">
              <span>Segundo d20</span>
              <input className="campo input-dado-fisico" type="number" inputMode="numeric" min="1" max="20" value={segundo} onChange={(e) => setSegundo(e.target.value)} placeholder="1–20" onKeyDown={(e) => e.key === "Enter" && confirmar()}/>
            </label>
          )}
        </div>
      )}

      {!ehDano && precisaDois && (
        <p className="dado-fisico-ajuda">{entrada.modo === "vantagem" ? "Role dois d20 e informe os dois resultados. O maior será usado." : "Role dois d20 e informe os dois resultados. O menor será usado."}</p>
      )}
      {!ehDano && !precisaDois && <p className="dado-fisico-ajuda">Role na mesa. O aplicativo soma o modificador e mostra a conta.</p>}
      {ehDano && <p className="dado-fisico-ajuda">O resultado é registrado, não rolado pelo celular. O mestre continua responsável por aplicar o dano no alvo.</p>}
    </Modal>
  );
}
