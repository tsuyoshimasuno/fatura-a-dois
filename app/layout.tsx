import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { resolverTema, type Tema } from "@/lib/meio-a-meio/tema";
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

// Sem cookie e sem tema salvo, segue o aparelho (TEMA-04): copia
// `prefers-color-scheme` para a classe antes da primeira pintura, para os
// utilitários `dark:` valerem também.
const SCRIPT_TEMA_DO_APARELHO = `(function(){try{var d=window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.add(d?'dark':'light')}catch(e){}})()`;

// Tema da conta sem cookie neste aparelho: grava o cookie para as próximas
// páginas não precisarem ler o perfil (um Server Component não grava cookie).
function scriptGravarCookie(tema: Tema): string {
  return `document.cookie='tema=${tema}; path=/; max-age=${UM_ANO_EM_SEGUNDOS}; samesite=lax'`;
}

// O tema da conta de quem está logado, ou null (sem sessão, sem tema salvo
// ou falha ao ler: segue o aparelho).
async function temaDaConta(): Promise<Tema | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ? await obterTemaSalvo(user.id) : null;
  } catch (error) {
    console.error("Falha ao ler o tema salvo:", error);
    return null;
  }
}

// TEMA-07: o tema escolhido (cookie `tema`, espelho de `perfil.tema`) ou o
// salvo na conta já sai no HTML do servidor, sem piscar o outro tema.
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookie = (await cookies()).get("tema")?.value;
  const doCookie = resolverTema(cookie, null);
  const tema = doCookie ?? resolverTema(null, await temaDaConta());
  const classeTema = tema === "escuro" ? "dark" : tema === "claro" ? "light" : "";
  const script = tema === null ? SCRIPT_TEMA_DO_APARELHO : doCookie === null ? scriptGravarCookie(tema) : null;

  return (
    <html
      lang="pt-BR"
      // O script do aparelho acrescenta a classe antes da hidratação.
      suppressHydrationWarning
      className={`${classeTema} ${bricolage.variable} ${figtree.variable}`.trim()}
    >
      <head>{script && <script dangerouslySetInnerHTML={{ __html: script }} />}</head>
      <body>{children}</body>
    </html>
  );
}
