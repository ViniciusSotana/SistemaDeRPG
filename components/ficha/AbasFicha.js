"use client";
import Icone from "../Icone";

const ABAS = [
  { id: "combate", nome: "Combate", icone: "combate" },
  { id: "atributos", nome: "Atributos", icone: "dado" },
  { id: "magias", nome: "Magias", icone: "magia" },
  { id: "mochila", nome: "Mochila", icone: "mochila" },
  { id: "perfil", nome: "Perfil", icone: "ficha" },
];

export default function AbasFicha({ aba, aoMudar, alertaMorte = false, qtdMagias = 0 }) {
  return (
    <nav className="ficha-abas" role="tablist" aria-label="Abas da ficha">
      {ABAS.map((a) => {
        const ativa = aba === a.id;
        return (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={ativa}
            className={`ficha-aba ${ativa ? "ativa" : ""} ${a.id === "combate" && alertaMorte ? "is-alerta" : ""}`}
            onClick={() => aoMudar(a.id)}
          >
            <Icone nome={a.icone} tamanho={20} />
            <span>{a.nome}</span>
            {a.id === "magias" && qtdMagias > 0 && <i className="ficha-aba-badge">{qtdMagias}</i>}
          </button>
        );
      })}
    </nav>
  );
}
