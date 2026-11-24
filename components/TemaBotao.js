"use client";
import { useEffect, useState } from "react";

const TEMAS = [
  { id: "strahd", nome: "Strahd" },
  { id: "nevoa", nome: "Névoa" },
  { id: "pergaminho", nome: "Pergaminho" },
];

export default function TemaBotao() {
  const [tema, setTema] = useState("strahd");

  useEffect(() => {
    setTema(document.documentElement.dataset.tema || "strahd");
  }, []);

  function trocar() {
    const i = TEMAS.findIndex((t) => t.id === tema);
    const prox = TEMAS[(i + 1) % TEMAS.length].id;
    document.documentElement.dataset.tema = prox;
    try { localStorage.setItem("tema", prox); } catch (e) {}
    setTema(prox);
  }

  const atual = TEMAS.find((t) => t.id === tema) || TEMAS[0];
  return (
    <button className="tema-botao" onClick={trocar} title="Trocar tema">
      🎨 {atual.nome}
    </button>
  );
}
