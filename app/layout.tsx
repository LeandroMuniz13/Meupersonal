import { PwaRegister } from "@/components/PwaRegister";
import { SCRIPT_RESET } from "@/lib/reset";
import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/sora/latin-600.css";
import "@fontsource/sora/latin-700.css";
import "@fontsource/sora/latin-800.css";
import "@fontsource/unbounded/latin-700.css";
import "@fontsource/unbounded/latin-800.css";
import "@fontsource/unbounded/latin-900.css";
import "./globals.css";

// Fontes servidas localmente (pacotes @fontsource) — o build não depende do Google Fonts

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "Meu Personal — Treino e Dieta",
  description: "Seu personal no bolso: avaliação de nível, treinos de musculação e calistenia, plano alimentar e evolução com fotos.",
  applicationName: "Meu Personal",
  referrer: "same-origin",
  authors: [{ name: "Leandro Muniz" }],
  creator: "Leandro Muniz",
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
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <meta httpEquiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://images.unsplash.com https://raw.githubusercontent.com; font-src 'self' data:; connect-src 'self' https://meu-personal-ia.leandromuniz.workers.dev; frame-src https://www.youtube-nocookie.com https://www.youtube.com; object-src 'none'; base-uri 'self'; form-action 'self'" />
        {/* reset geral (lib/reset.ts) antes de qualquer leitura do localStorage */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_RESET }} />
        <script dangerouslySetInnerHTML={{ __html: `try{var t=JSON.parse(localStorage.getItem("fitbio:tema")||"null");if(t==="vermelho")document.documentElement.dataset.tema=t}catch(e){}` }} />
      </head>
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
