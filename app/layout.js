import "./globals.css";
import BarraTopo from "../components/BarraTopo";
import NavInferior from "../components/NavInferior";
import Avisos from "../components/Avisos";

export const metadata = {
  title: "Mesa de Baróvia",
  description: "Mesa de RPG para a campanha Maldição de Strahd (D&D 5e)",
  appleWebApp: { capable: true, title: "Baróvia", statusBarStyle: "black-translucent" },
};

// viewport-fit=cover deixa o app usar a tela inteira do iPhone (respeitando o notch via safe-area).
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#14080c",
};

// Aplica o tema salvo antes da página aparecer (evita "piscar" o tema padrão).
const iniciarTema = `try{var t=localStorage.getItem('tema');if(t)document.documentElement.dataset.tema=t;}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" data-tema="strahd">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Grenze+Gotisch:wght@500;700&family=Alegreya:ital,wght@0,400;0,600;0,700;1,400&family=IM+Fell+English:ital@0;1&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: iniciarTema }} />
      </head>
      <body>
        <BarraTopo />
        <div className="conteudo">{children}</div>
        <NavInferior />
        <Avisos />
      </body>
    </html>
  );
}
