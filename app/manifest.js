// Permite "Adicionar à tela de início" no celular e abrir a mesa como um app.
export default function manifest() {
  return {
    name: "Mesa de Baróvia",
    short_name: "Baróvia",
    description: "Mesa de RPG para a campanha Maldição de Strahd",
    start_url: "/",
    display: "standalone",
    background_color: "#14080c",
    theme_color: "#14080c",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
