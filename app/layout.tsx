import { PwaRegister } from "@/components/PwaRegister";
import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const sora = Sora({ subsets: ["latin"], variable: "--font-display", weight: ["600", "700", "800"], display: "swap" });

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "Meu Personal — Treino e Dieta",
  description: "Seu personal no bolso: avaliação de nível, treinos de musculação e calistenia, plano alimentar e evolução com fotos.",
  applicationName: "Meu Personal",
  manifest: `${base}/manifest.webmanifest`,
  icons: { icon: `${base}/icon.svg`, apple: `${base}/icon.svg` },
  appleWebApp: { capable: true, title: "Meu Personal", statusBarStyle: "black-translucent" }
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${sora.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=JSON.parse(localStorage.getItem("fitbio:tema")||"null");if(t==="vermelho")document.documentElement.dataset.tema=t}catch(e){}` }} />
      </head>
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
