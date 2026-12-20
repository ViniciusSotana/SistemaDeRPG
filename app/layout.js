import { Grenze_Gotisch, Alegreya, IM_Fell_English } from "next/font/google";
import "./globals.css";
import { SessaoProvider } from "../components/SessaoProvider";
import BarraTopo from "../components/BarraTopo";
import NavInferior from "../components/NavInferior";
import Avisos from "../components/Avisos";
import LogRolagens from "../components/LogRolagens";
import AudioProvider from "../components/AudioProvider";
import BotaoFlutuante from "../components/BotaoFlutuante";
import SoundboardModal from "../components/SoundboardModal";
import ProgressaoGlobal from "../components/progressao/ProgressaoGlobal";
import OverlayStatusGlobal from "../components/ficha/OverlayStatusGlobal";

const fonteTitulo = Grenze_Gotisch({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-titulo",
  display: "swap",
});
const fonteTexto = Alegreya({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-texto",
  display: "swap",
});
const fontePergaminho = IM_Fell_English({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-pergaminho",
  display: "swap",
});

export const metadata = {
  title: "Mesa de Baróvia",
  description: "Companheiro de mesa para campanha de D&D 5e gótica",
  appleWebApp: { capable: true, title: "Baróvia", statusBarStyle: "black-translucent" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#14080c",
};

// Aplica o tema salvo e a cor da barra do celular antes da primeira pintura (zero flash).
const iniciarTema = `try{var c={strahd:'#14080c',nevoa:'#0d1317',pergaminho:'#e6d7b6',floresta:'#0b120d',ambar:'#120b05'};var t=localStorage.getItem('tema');if(t&&c[t]){document.documentElement.dataset.tema=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',c[t]);}}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="pt-BR"
      data-tema="strahd"
      suppressHydrationWarning
      className={`${fonteTitulo.variable} ${fonteTexto.variable} ${fontePergaminho.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: iniciarTema }} />
      </head>
      <body>
        <SessaoProvider>
          <BarraTopo />
          <div className="conteudo">{children}</div>
          <NavInferior />
          <Avisos />
          <LogRolagens />
          <AudioProvider />
          <BotaoFlutuante />
          <SoundboardModal />
          <ProgressaoGlobal />
          <OverlayStatusGlobal />
        </SessaoProvider>
      </body>
    </html>
  );
}
