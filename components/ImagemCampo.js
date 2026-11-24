"use client";
// Campo para escolher uma imagem (opcional): mostra a prévia, permite trocar ou remover.
import { useRef, useState } from "react";
import { enviarImagem } from "../lib/cliente";

export default function ImagemCampo({ valor, mudar, rotulo = "Imagem (opcional)", editavel = true, redonda = false }) {
  const entrada = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function escolher(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro("");
    setEnviando(true);
    try {
      mudar(await enviarImagem(arquivo));
    } catch (x) {
      setErro(x.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className={`imagem-campo ${redonda ? "redonda" : ""}`}>
      {rotulo && <span className="suave-min">{rotulo}</span>}
      {valor ? (
        <img src={valor} alt="" className="imagem-previa" />
      ) : (
        editavel && (
          <button type="button" className="imagem-vazia" onClick={() => entrada.current?.click()} disabled={enviando}>
            {enviando ? "Enviando…" : "＋ Adicionar imagem"}
          </button>
        )
      )}
      {editavel && valor && (
        <div className="linha esquerda">
          <button type="button" className="botao sec" onClick={() => entrada.current?.click()} disabled={enviando}>
            {enviando ? "Enviando…" : "Trocar"}
          </button>
          <button type="button" className="botao sec" onClick={() => mudar("")}>Remover</button>
        </div>
      )}
      <input ref={entrada} type="file" accept="image/*" hidden onChange={escolher} />
      {erro && <p className="erro">{erro}</p>}
    </div>
  );
}
