// Temas visuais da mesa. "cor" é usada na barra do navegador do celular (theme-color)
// e "amostra" nas bolinhas do seletor de tema.
export const TEMAS = [
  { id: "strahd", nome: "Strahd", descricao: "Vinho, veludo e ouro velho do Castelo Ravenloft", cor: "#14080c", amostra: ["#14080c", "#9e1b32", "#c9a45c"] },
  { id: "nevoa", nome: "Névoa de Baróvia", descricao: "Ardósia fria e a névoa que cerca o vale", cor: "#0d1317", amostra: ["#0d1317", "#5f8796", "#c9d6dc"] },
  { id: "pergaminho", nome: "Pergaminho", descricao: "Papel envelhecido e tinta sépia, bom para ler de dia", cor: "#e6d7b6", amostra: ["#e6d7b6", "#8a1c1c", "#5c4320"] },
  { id: "floresta", nome: "Floresta Svalich", descricao: "Musgo, pinheiros e uivos ao longe", cor: "#0b120d", amostra: ["#0b120d", "#3f7a4f", "#c2bd78"] },
  { id: "ambar", nome: "Templo Âmbar", descricao: "Pedra escura iluminada por âmbar e segredos", cor: "#120b05", amostra: ["#120b05", "#d98a1f", "#f2c66d"] },
];

export const temaPadrao = "strahd";

export function aplicarTema(id) {
  const tema = TEMAS.find((t) => t.id === id) || TEMAS[0];
  document.documentElement.dataset.tema = tema.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tema.cor);
  try { localStorage.setItem("tema", tema.id); } catch {}
  return tema.id;
}
