import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { perfil } from '@/db/schema';
import type { Tema } from '@/lib/meio-a-meio/tema';
import { listarContasCasal } from '@/server/ingestao/mapear-cartao';
import { primeiroNome } from '@/lib/pessoa';

export type Cor = 'azul' | 'rosa';

export type Pessoa = {
  usuarioId: string;
  nome: string;
  cor: Cor;
  inicial: string;
};

// As pessoas do casal, com nome e cor vindos do perfil de cada conta
// (PES-01, PES-06), azul primeiro. A cor é sempre a de `perfil.cor`, nunca a
// ordem dos e-mails. Contas sem perfil não têm cor e ficam de fora.
export async function obterPessoas(): Promise<Pessoa[]> {
  const [perfis, contas] = await Promise.all([db.select().from(perfil), listarContasCasal()]);
  const emailPorId = new Map(contas.map((conta) => [conta.id, conta.email]));

  return perfis
    .map((p) => {
      // Fallback de PES-07 inline por enquanto; a regra pura vem em
      // lib/meio-a-meio/pessoas.ts (T12).
      const nome = p.nomeExibicao ?? primeiroNome(emailPorId.get(p.usuarioId) ?? '(sem e-mail)');
      return { usuarioId: p.usuarioId, nome, cor: p.cor as Cor, inicial: nome.charAt(0).toUpperCase() };
    })
    .sort((a, b) => (a.cor === b.cor ? 0 : a.cor === 'azul' ? -1 : 1));
}

// Grava o tema escolhido no perfil da conta (TEMA-03). Devolve false quando a
// conta não tem perfil: sem ele não há onde guardar o tema.
export async function gravarTema(usuarioId: string, tema: Tema): Promise<boolean> {
  const atualizados = await db
    .update(perfil)
    .set({ tema })
    .where(eq(perfil.usuarioId, usuarioId))
    .returning({ usuarioId: perfil.usuarioId });
  return atualizados.length > 0;
}

// O tema salvo na conta, ou null para seguir o aparelho (TEMA-04).
export async function obterTemaSalvo(usuarioId: string): Promise<Tema | null> {
  const [linha] = await db.select({ tema: perfil.tema }).from(perfil).where(eq(perfil.usuarioId, usuarioId));
  return linha?.tema === 'claro' || linha?.tema === 'escuro' ? linha.tema : null;
}
