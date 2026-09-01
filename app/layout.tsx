import type { Metadata } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Story 9.1 -- 2a família tipográfica, escopada a título/valor-destaque
// (ver `h1, h2, h3` e `.valor-destaque` em app/globals.css). Nunca via CDN --
// next/font/google (mesmo padrão já usado para Geist Sans/Mono acima).
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Fatura a Dois",
  description: "Gastos do cartão de crédito do casal, organizados por competência.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      // Tema único, sempre escuro (Story 9.1) -- classe `dark` FIXA, nunca
      // condicional a `prefers-color-scheme` nem a um toggle (nenhum
      // existe). Ver `@custom-variant dark` em app/globals.css.
      className={`dark ${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
