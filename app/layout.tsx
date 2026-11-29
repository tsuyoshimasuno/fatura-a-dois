import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { COOKIE_TEMA, COOKIE_TEMA_PENDENTE, decidirTemaDaPagina, type Tema } from "@/lib/meio-a-meio/tema";
import { obterTemaSalvo } from "@/server/perfil/perfil";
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

const UM_ANO_EM_SEGUNDOS = 60 * 60 * 24 * 365;

// Sem tema decidido, segue o aparelho (TEMA-04): copia
// `prefers-color-scheme` para a classe antes da primeira pintura, para os
// utilitários `dark:` valerem também.
const SCRIPT_TEMA_DO_APARELHO = `(function(){try{var d=window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.add(d?'dark':'light')}catch(e){}})()`;

// Regrava (ou apaga, com '') o cache `tema` deste navegador, já que um
// Server Component não grava cookie.
function scriptGravarCookie(valor: string): string {
  const idade = valor === "" ? 0 : UM_ANO_EM_SEGUNDOS;
  return `document.cookie='${COOKIE_TEMA}=${valor}; path=/; max-age=${idade}; samesite=lax'`;
}

// Quem está logado e o tema salvo na conta. `salvo` é undefined quando a
// leitura falha (vale então o cache do cookie desta conta).
async function contaETema(): Promise<{ usuarioId: string | null; salvo: Tema | null | undefined }> {
  let usuarioId: string | null = null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { usuarioId: null, salvo: null };
    usuarioId = user.id;
    return { usuarioId, salvo: await obterTemaSalvo(user.id) };
  } catch (error) {
    console.error("Falha ao ler o tema salvo:", error);
    return { usuarioId, salvo: undefined };
  }
}

// AD-002 / TEMA-03 / TEMA-07: com sessão, o tema salvo na conta já sai no
// HTML do servidor, sem piscar o outro tema. O cookie `tema` é só cache da
// primeira pintura, amarrado à conta e regravado quando discorda dela.
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jar = await cookies();
  const { usuarioId, salvo } = await contaETema();
  const { tema, gravarCookie } = decidirTemaDaPagina({
    usuarioId,
    salvo,
    cookie: jar.get(COOKIE_TEMA)?.value,
    pendente: jar.get(COOKIE_TEMA_PENDENTE)?.value,
  });
  const classeTema = tema === "escuro" ? "dark" : tema === "claro" ? "light" : "";
  const scripts = [tema === null ? SCRIPT_TEMA_DO_APARELHO : null, gravarCookie === null ? null : scriptGravarCookie(gravarCookie)]
    .filter(Boolean)
    .join(";");

  return (
    <html
      lang="pt-BR"
      // O script do aparelho acrescenta a classe antes da hidratação.
      suppressHydrationWarning
      className={`${classeTema} ${bricolage.variable} ${figtree.variable}`.trim()}
      // A conta dona dos cookies de tema que o botão de tema grava.
      data-conta={usuarioId ?? undefined}
    >
      <head>{scripts ? <script dangerouslySetInnerHTML={{ __html: scripts }} /> : null}</head>
      <body>{children}</body>
    </html>
  );
}
