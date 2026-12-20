"use client";
import { useState } from "react";
import Icone from "../Icone";
import Modal from "../Modal";
import { api, bonusProficiencia, modificador } from "../../lib/cliente";
import { MOEDAS } from "../../lib/dnd";

function iconeDoItem(item) {
  if (item.categoria === "Arma") return "combate";
  if (item.categoria === "Armadura") return "ca";
  if (item.sintonizado) return "inspiracao";
  return "mochila";
}

export default function AbaMochila({ f, podeEditar, aoAlterar, aoSalvarVarios, aoAviso }) {
  const [filtro, setFiltro] = useState("mochila");
  const [buscaSrd, setBuscaSrd] = useState("");
  const [tipoSrd, setTipoSrd] = useState("equipamentos"); // equipamentos | magicos
  const [resultados, setResultados] = useState([]);
  const [modalSrd, setModalSrd] = useState(false);
  const [modalItem, setModalItem] = useState(null);
  const [moedaEdit, setMoedaEdit] = useState(null);
  const [deltaMoeda, setDeltaMoeda] = useState("");

  const inventario = f.inventario || [];
  const equipados = inventario.filter((i) => !!i.equipado);
  const naMochila = inventario.filter((i) => !i.equipado);
  const sintonizados = inventario.filter((i) => i.sintonizado).length;
  const pesoTotal = Math.round(inventario.reduce((s, i) => s + (Number(i.peso) || 0) * (Number(i.qtd) || 1), 0) * 10) / 10;
  const cargaMax = Math.round((Number(f.atributos?.for) || 10) * 7.5);

  const filtrados = inventario.filter((i) => {
    if (filtro === "mochila") return !i.equipado;
    if (filtro === "arma") return i.categoria === "Arma";
    if (filtro === "armadura") return i.categoria === "Armadura";
    if (filtro === "sintonizado") return !!i.sintonizado;
    return true;
  });

  async function pesquisarSrd(termo = buscaSrd, tipo = tipoSrd) {
    const rota = tipo === "magicos" ? "/api/srd/itens-magicos" : "/api/srd/equipamentos";
    const r = await api(`${rota}?q=${encodeURIComponent(termo)}&limite=30`).catch(() => []);
    setResultados(Array.isArray(r) ? r : []);
  }

  function adicionarDoSrd(srd) {
    const novo = {
      id: Math.random().toString(36).slice(2, 9),
      srdId: srd.id,
      nome: srd.nome,
      categoria: srd.categoria || "Itens Gerais",
      qtd: 1,
      peso: Number(srd.peso) || 0,
      equipado: false,
      sintonizado: false,
      requerSintonizacao: !!srd.requerSintonizacao,
      notas: [srd.dano ? `${srd.dano} ${srd.tipoDano || ""}`.trim() : "", srd.ca ? `CA ${srd.ca}` : "", srd.raridade || ""].filter(Boolean).join(" · "),
      dados: srd,
    };
    aoAlterar("inventario", [...inventario, novo]);
    aoAviso(`${srd.nome} adicionado à mochila!`);
  }

  function criarAtaqueDeArma(item) {
    const props = String(item.dados?.propriedades || "").toLowerCase();
    const acuidade = props.includes("finesse") || props.includes("acuidade");
    const modFor = modificador(f.atributos?.for);
    const modDes = modificador(f.atributos?.des);
    const modAtr = acuidade ? Math.max(modFor, modDes) : modFor;
    const bonus = modAtr + bonusProficiencia(f.nivel);
    const danoBase = item.dados?.dano || "1d6";
    const dano = `${danoBase}${modAtr >= 0 ? `+${modAtr}` : modAtr}`;
    const atk = {
      id: Math.random().toString(36).slice(2, 9),
      nome: item.nome,
      bonus,
      dano,
      tipoDano: item.dados?.tipoDano || "",
      propriedades: item.dados?.propriedades || "",
      itemId: item.id,
    };
    aoAlterar("ataques", [...(f.ataques || []), atk]);
    aoAviso(`Ataque "${item.nome}" criado na aba Combate!`);
  }

  function alterarQtd(id, delta) {
    const lista = inventario.map((i) => (i.id === id ? { ...i, qtd: Math.max(0, (Number(i.qtd) || 0) + delta) } : i)).filter((i) => i.qtd > 0);
    aoAlterar("inventario", lista);
  }

  function alternarEquipado(item) {
    aoAlterar("inventario", inventario.map((i) => (i.id === item.id ? { ...i, equipado: !i.equipado } : i)));
  }

  function alternarSintonizar(item) {
    if (!item.sintonizado && sintonizados >= 3) {
      return aoAviso("Limite de 3 itens sintonizados atingido (regra 5e).");
    }
    aoAlterar("inventario", inventario.map((i) => (i.id === item.id ? { ...i, sintonizado: !i.sintonizado } : i)));
  }

  function aplicarMoeda(sinal) {
    const n = Math.max(0, Math.floor(Number(deltaMoeda) || 0));
    if (!n || !moedaEdit) return;
    const atual = Number(f.moedas?.[moedaEdit]) || 0;
    aoAlterar("moedas", { ...f.moedas, [moedaEdit]: Math.max(0, atual + sinal * n) });
    setDeltaMoeda("");
    setMoedaEdit(null);
  }

  function salvarItemManual() {
    if (!modalItem?.nome?.trim()) return;
    const existente = modalItem.id ? inventario.find((i) => i.id === modalItem.id) : null;
    const novo = {
      ...(existente || {}),
      id: modalItem.id || Math.random().toString(36).slice(2, 9),
      nome: modalItem.nome.trim(),
      categoria: modalItem.categoria || "Itens Gerais",
      qtd: Math.max(1, Number(modalItem.qtd) || 1),
      peso: Number(modalItem.peso) || 0,
      equipado: !!modalItem.equipado,
      sintonizado: !!modalItem.sintonizado,
      requerSintonizacao: !!modalItem.requerSintonizacao,
      notas: modalItem.notas || "",
    };
    const lista = modalItem.id
      ? inventario.map((i) => (i.id === modalItem.id ? novo : i))
      : [...inventario, novo];
    aoAlterar("inventario", lista);
    setModalItem(null);
  }

  return (
    <div className="ficha-aba-conteudo">
      {/* Itens Equipados em destaque */}
      <section className="secao equipados-secao">
        <div className="secao-cab">
          <h2><Icone nome="ca" tamanho={18} /> Itens Equipados</h2>
          <div className="linha" style={{ marginTop: 0, gap: ".35rem" }}>
            <span className="ficha-dropdown-badge">{equipados.length}</span>
            <span className="suave-min">Sint.: <b>{sintonizados}/3</b></span>
          </div>
        </div>
        {equipados.length === 0 ? (
          <p className="suave-min">Nenhum item equipado no momento. Clique em “Equipar” em qualquer item da mochila abaixo.</p>
        ) : (
          <div className="equipados-grade">
            {equipados.map((item) => (
              <div key={item.id} className="equipado-card">
                <div className="equipado-icone" aria-hidden="true">
                  <Icone nome={iconeDoItem(item)} tamanho={18} />
                </div>
                <div className="equipado-info">
                  <strong>
                    {item.nome}
                    {Number(item.qtd) > 1 && <small className="equipado-qtd"> ×{item.qtd}</small>}
                    {item.sintonizado && <span className="etiqueta destaque">Sintonizado</span>}
                  </strong>
                  <small>{[item.categoria, item.notas, item.peso ? `${item.peso} kg` : ""].filter(Boolean).join(" · ")}</small>
                  {podeEditar && (
                    <div className="equipado-acoes">
                      {item.categoria === "Arma" && (
                        <button type="button" className="chip" onClick={() => criarAtaqueDeArma(item)}>
                          + Ataque
                        </button>
                      )}
                      {item.requerSintonizacao && (
                        <button type="button" className={`chip ${item.sintonizado ? "ativo" : ""}`} onClick={() => alternarSintonizar(item)}>
                          {item.sintonizado ? "Sintonizado" : "Sintonizar"}
                        </button>
                      )}
                      <button type="button" className="chip" onClick={() => setModalItem({ ...item })}>
                        Editar
                      </button>
                      <button type="button" className="chip" onClick={() => alternarEquipado(item)}>
                        Guardar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Moedas (compacto) */}
      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="moedas" tamanho={18} /> Moedas</h2>
          {f.controlarPeso && (
            <span className="suave-min">Carga: <b>{pesoTotal}/{cargaMax} kg</b></span>
          )}
        </div>
        <div className="moedas-chips">
          {MOEDAS.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={!podeEditar}
              className="moeda-chip"
              onClick={() => { setMoedaEdit(m.id); setDeltaMoeda(""); }}
            >
              <small>{m.nome}</small>
              <strong>{f.moedas?.[m.id] || 0}</strong>
            </button>
          ))}
        </div>
        {f.controlarPeso && (
          <div style={{ marginTop: ".55rem" }}>
            <div className="barra"><span style={{ width: `${Math.min(100, (pesoTotal / Math.max(1, cargaMax)) * 100)}%` }} /></div>
          </div>
        )}
      </section>

      {/* Mochila (itens guardados) */}
      <section className="secao">
        <div className="secao-cab">
          <h2><Icone nome="mochila" tamanho={18} /> Mochila</h2>
          {podeEditar && (
            <div className="linha" style={{ marginTop: 0 }}>
              <button type="button" className="botao sec mini" onClick={() => { setModalSrd(true); pesquisarSrd("", tipoSrd); }}>
                <Icone nome="busca" tamanho={14} /> SRD
              </button>
              <button type="button" className="botao mini" onClick={() => setModalItem({ categoria: "Itens Gerais", qtd: 1, equipado: false })}>
                <Icone nome="maisUm" tamanho={14} /> Item
              </button>
            </div>
          )}
        </div>

        <div className="chips" style={{ marginBottom: ".65rem" }}>
          {[
            ["mochila", `Na Mochila (${naMochila.length})`],
            ["tudo", `Tudo (${inventario.length})`],
            ["arma", "Armas"],
            ["armadura", "Armaduras"],
            ["sintonizado", "Sintonizados"],
          ].map(([k, n]) => (
            <button key={k} type="button" className={`chip ${filtro === k ? "ativo" : ""}`} onClick={() => setFiltro(k)}>{n}</button>
          ))}
        </div>

        {filtrados.length === 0 ? (
          <p className="suave-min">
            {filtro === "mochila" && equipados.length > 0
              ? "Todos os seus itens estão equipados acima. Use “SRD” ou “Item” para adicionar mais."
              : "Nenhum item nesta lista. Use “SRD” para buscar armas, armaduras e itens mágicos offline."}
          </p>
        ) : (
          <ul className="lista-inventario">
            {filtrados.map((item) => (
              <li key={item.id} className="item-inv">
                <div className="item-inv-info">
                  <strong>
                    {item.nome}
                    {item.equipado && <span className="etiqueta">Equipado</span>}
                    {item.sintonizado && <span className="etiqueta destaque">Sintonizado</span>}
                  </strong>
                  <small>{[item.categoria, item.notas, item.peso ? `${item.peso} kg` : ""].filter(Boolean).join(" · ")}</small>
                  {podeEditar && (
                    <div className="chips pequenos" style={{ marginTop: ".3rem" }}>
                      <button
                        type="button"
                        className={`chip ${item.equipado ? "ativo" : ""}`}
                        onClick={() => alternarEquipado(item)}
                      >
                        {item.equipado ? "Guardar" : "Equipar"}
                      </button>
                      {item.requerSintonizacao && (
                        <button type="button" className={`chip ${item.sintonizado ? "ativo" : ""}`} onClick={() => alternarSintonizar(item)}>
                          {item.sintonizado ? "Sintonizado" : "Sintonizar"}
                        </button>
                      )}
                      {item.categoria === "Arma" && (
                        <button type="button" className="chip" onClick={() => criarAtaqueDeArma(item)}>
                          + Ataque
                        </button>
                      )}
                      <button type="button" className="chip" onClick={() => setModalItem({ ...item })}>
                        Editar
                      </button>
                    </div>
                  )}
                </div>
                <div className="item-inv-qtd">
                  {podeEditar && <button type="button" className="hud-btn-icon" onClick={() => alterarQtd(item.id, -1)} aria-label="Diminuir"><Icone nome="menosUm" tamanho={15} /></button>}
                  <b>{item.qtd}</b>
                  {podeEditar && <button type="button" className="hud-btn-icon" onClick={() => alterarQtd(item.id, 1)} aria-label="Aumentar"><Icone nome="maisUm" tamanho={15} /></button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Anotações livres de equipamento em dropdown */}
      {(f.equipamento || podeEditar) && (
        <details className="secao ficha-dropdown">
          <summary className="ficha-dropdown-cab">
            <span className="ficha-dropdown-titulo">
              <Icone nome="editar" tamanho={17} /> Anotações de equipamento
            </span>
            <span className="ficha-dropdown-meta">
              {f.equipamento?.trim() && <span className="ficha-dropdown-badge">Preenchido</span>}
              <span className="ficha-dropdown-seta" aria-hidden="true">▾</span>
            </span>
          </summary>
          <div className="ficha-dropdown-corpo">
            <textarea
              className="campo"
              rows={4}
              readOnly={!podeEditar}
              value={f.equipamento || ""}
              onChange={(e) => aoAlterar("equipamento", e.target.value)}
              placeholder="Anotações extras sobre itens e tesouros…"
            />
          </div>
        </details>
      )}

      {/* Modal Busca SRD */}
      <Modal aberto={modalSrd} titulo="Catálogo SRD 5.1 (Offline)" aoFechar={() => setModalSrd(false)} grande>
        <div className="chips" style={{ marginBottom: ".6rem" }}>
          <button type="button" className={`chip ${tipoSrd === "equipamentos" ? "ativo" : ""}`} onClick={() => { setTipoSrd("equipamentos"); pesquisarSrd(buscaSrd, "equipamentos"); }}>Equipamentos</button>
          <button type="button" className={`chip ${tipoSrd === "magicos" ? "ativo" : ""}`} onClick={() => { setTipoSrd("magicos"); pesquisarSrd(buscaSrd, "magicos"); }}>Itens Mágicos</button>
        </div>
        <div className="linha" style={{ marginTop: 0, marginBottom: ".7rem" }}>
          <input
            className="campo"
            style={{ flex: 1 }}
            placeholder="Buscar arma, armadura, poção…"
            value={buscaSrd}
            onChange={(e) => { setBuscaSrd(e.target.value); pesquisarSrd(e.target.value, tipoSrd); }}
          />
        </div>
        <ul className="lista-inventario">
          {resultados.map((srd) => (
            <li key={srd.id} className="item-inv">
              <div className="item-inv-info">
                <strong>{srd.nome}</strong>
                <small>{[srd.categoria, srd.subcategoria, srd.dano ? `${srd.dano} ${srd.tipoDano || ""}` : "", srd.ca ? `CA ${srd.ca}` : "", srd.raridade, srd.custo].filter(Boolean).join(" · ")}</small>
              </div>
              <button type="button" className="botao mini" onClick={() => adicionarDoSrd(srd)}>+</button>
            </li>
          ))}
          {resultados.length === 0 && <li className="suave-min">Nenhum item encontrado.</li>}
        </ul>
      </Modal>

      {/* Modal Item Manual / Editar */}
      <Modal
        aberto={!!modalItem}
        titulo={modalItem?.id ? "Editar Item" : "Adicionar Item"}
        aoFechar={() => setModalItem(null)}
        rodape={
          <>
            <button type="button" className="botao sec" onClick={() => setModalItem(null)}>Cancelar</button>
            <button type="button" className="botao" onClick={salvarItemManual}>Salvar</button>
          </>
        }
      >
        {modalItem && (
          <div className="formulario">
            <label className="rotulo largo"><span>Nome</span><input className="campo" value={modalItem.nome || ""} onChange={(e) => setModalItem({ ...modalItem, nome: e.target.value })} /></label>
            <label className="rotulo"><span>Categoria</span>
              <select className="campo" value={modalItem.categoria || "Itens Gerais"} onChange={(e) => setModalItem({ ...modalItem, categoria: e.target.value })}>
                <option value="Itens Gerais">Itens Gerais</option>
                <option value="Arma">Arma</option>
                <option value="Armadura">Armadura</option>
              </select>
            </label>
            <label className="rotulo"><span>Qtd</span><input className="campo" type="number" min="1" value={modalItem.qtd || 1} onChange={(e) => setModalItem({ ...modalItem, qtd: e.target.value })} /></label>
            <label className="rotulo"><span>Peso (kg)</span><input className="campo" type="number" step="0.1" value={modalItem.peso || 0} onChange={(e) => setModalItem({ ...modalItem, peso: e.target.value })} /></label>
            <label className="marcar"><input type="checkbox" checked={!!modalItem.equipado} onChange={(e) => setModalItem({ ...modalItem, equipado: e.target.checked })} /> Equipado agora</label>
            <label className="marcar"><input type="checkbox" checked={!!modalItem.requerSintonizacao} onChange={(e) => setModalItem({ ...modalItem, requerSintonizacao: e.target.checked })} /> Requer sintonização</label>
            <label className="rotulo largo"><span>Notas</span><input className="campo" value={modalItem.notas || ""} onChange={(e) => setModalItem({ ...modalItem, notas: e.target.value })} /></label>
          </div>
        )}
      </Modal>

      {/* Modal Ajuste de Moeda */}
      <Modal aberto={!!moedaEdit} titulo={moedaEdit ? `Ajustar ${moedaEdit.toUpperCase()}` : ""} aoFechar={() => setMoedaEdit(null)}>
        <p style={{ textAlign: "center", fontSize: "1.2rem" }}>Atual: <b>{moedaEdit ? f.moedas?.[moedaEdit] || 0 : 0}</b></p>
        <input className="campo input-vida" type="number" inputMode="numeric" autoFocus placeholder="0" value={deltaMoeda} onChange={(e) => setDeltaMoeda(e.target.value)} />
        <div className="acoes-vida" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <button type="button" className="botao perigo" onClick={() => aplicarMoeda(-1)}>Gastar −</button>
          <button type="button" className="botao" onClick={() => aplicarMoeda(1)}>Ganhar +</button>
        </div>
      </Modal>
    </div>
  );
}
