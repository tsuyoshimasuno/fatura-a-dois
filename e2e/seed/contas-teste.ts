import { createClient } from '@supabase/supabase-js';
import { assertProjetoTeste } from './ambiente-teste.ts';

// As duas contas do casal no projeto de teste. A senha vem de
// E2E_SENHA_TESTE em `.env.test.local`.
export const CONTA_TSUYOSHI = 'tsuyoshi.teste@fatura-a-dois.test';
export const CONTA_MILENA = 'milena.teste@fatura-a-dois.test';
export const CONTAS_TESTE = [CONTA_TSUYOSHI, CONTA_MILENA];

export function senhaTeste(): string {
  const senha = process.env.E2E_SENHA_TESTE;
  if (!senha) throw new Error('E2E_SENHA_TESTE não definida em .env.test.local.');
  return senha;
}

// Cria as contas que faltam e retorna o id de cada uma, por e-mail.
// Idempotente: conta existente só tem a senha realinhada. Sem realinhar a
// senha (testes e2e no meio da suíte), as sessões abertas continuam valendo:
// trocar a senha encerra as sessões da conta.
export async function garantirContasTeste({ realinharSenha = true } = {}): Promise<Map<string, string>> {
  assertProjetoTeste();
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
  const senha = senhaTeste();
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;

  const ids = new Map<string, string>();
  for (const email of CONTAS_TESTE) {
    const existente = data.users.find((u) => u.email === email);
    if (existente && !realinharSenha) {
      ids.set(email, existente.id);
      continue;
    }
    if (existente) {
      const { error: e } = await admin.auth.admin.updateUserById(existente.id, { password: senha });
      if (e) throw e;
      ids.set(email, existente.id);
      continue;
    }
    const { data: criada, error: e } = await admin.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
    });
    if (e) throw e;
    ids.set(email, criada.user.id);
  }
  return ids;
}

