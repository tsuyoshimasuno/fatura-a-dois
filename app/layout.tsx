import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";

// Tipografia Meio a Meio (TEMA-01): Bricolage Grotesque em títulos e valores
// de destaque, Figtree no resto. Auto-hospedadas pelo next/font no build.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
      className={`dark ${bricolage.variable} ${figtree.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
