import postgres from 'postgres';
import { assertProjetoTeste } from './ambiente-teste.ts';

type Sql = ReturnType<typeof postgres>;

// Roda SQL direto no banco do projeto Supabase de TESTE, para os testes
// montarem estados que o seed não traz (e desfazerem com `semear()`).
// Nunca toca produção: aborta se as variáveis não forem do projeto de teste.
export async function comBancoTeste<T>(fn: (sql: Sql) => Promise<T>): Promise<T> {
  assertProjetoTeste();
  const cliente = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  try {
    return await fn(cliente);
  } finally {
    await cliente.end();
  }
}

// Id da conta de teste pelo e-mail.
export async function idDaConta(sql: Sql, email: string): Promise<string> {
  const [linha] = await sql<{ id: string }[]>`select id from auth.users where email = ${email}`;
  if (!linha) throw new Error(`Conta ${email} não existe no projeto de teste. Rode: npx tsx e2e/seed/seed.ts`);
  return linha.id;
}
