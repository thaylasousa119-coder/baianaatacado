import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Baiana Celular Atacado Digital", template: "%s · Baiana Celular Atacado" },
  description: "Atacado exclusivo para lojistas, revendedores e assistências técnicas. Acessórios premium, linha Apple, peças e ferramentas. Mossoró–RN, desde 2013.",
  applicationName: "Baiana Atacado",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#071B3C",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Ativa as animações de entrada antes da primeira pintura (evita piscar). */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js-reveal')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
