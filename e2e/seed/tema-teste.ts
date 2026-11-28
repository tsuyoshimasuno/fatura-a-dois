import postgres from 'postgres';
import { assertProjetoTeste } from './ambiente-teste.ts';

// Grava (ou limpa, com null) o tema salvo no perfil de uma conta de teste.
// Só no projeto Supabase de teste.
export async function definirTemaSalvo(email: string, tema: 'claro' | 'escuro' | null): Promise<void> {
  assertProjetoTeste();
  const cliente = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  try {
    const linhas = await cliente`
      update perfil set tema = ${tema}
      from auth.users u
      where u.id = perfil.usuario_id and u.email = ${email}
      returning perfil.usuario_id`;
    if (linhas.length === 0) {
      throw new Error(`Perfil de ${email} não existe no projeto de teste. Rode: npx tsx e2e/seed/seed.ts`);
    }
  } finally {
    await cliente.end();
  }
}
