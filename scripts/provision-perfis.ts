import { parseArgs } from 'node:util';
import { config } from 'dotenv';
import postgres from 'postgres';
import { createAdminClient } from '../lib/supabase/admin.ts';

// Cria ou atualiza o perfil (nome de exibição e cor) de uma conta do casal,
// achada pelo e-mail. O tema salvo não é tocado.
//
// Uso: npx tsx scripts/provision-perfis.ts --email <e> --nome <n> --cor <azul|rosa> [--env <arquivo>]
// `--env` padrão: .env.local (produção). Para o projeto de teste: --env .env.test.local

export type EntradaPerfil = { email: string; nome: string; cor: string };

export async function provisionarPerfil({ email, nome, cor }: EntradaPerfil): Promise<string> {
  if (cor !== 'azul' && cor !== 'rosa') throw new Error('--cor deve ser azul ou rosa.');
  if (nome.trim() === '') throw new Error('--nome não pode ser vazio.');

  const { data, error } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const conta = data.users.find((u) => u.email === email);
  if (!conta) throw new Error(`Nenhuma conta com o e-mail ${email}.`);

  const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  try {
    await sql`
      insert into perfil (usuario_id, nome_exibicao, cor)
      values (${conta.id}, ${nome.trim()}, ${cor})
      on conflict (usuario_id) do update set nome_exibicao = excluded.nome_exibicao, cor = excluded.cor`;
  } catch (erro) {
    if ((erro as { code?: string }).code === '23505') {
      throw new Error(`A cor ${cor} já pertence a outra conta.`);
    }
    throw erro;
  } finally {
    await sql.end();
  }
  return conta.id;
}

if (process.argv[1]?.endsWith('provision-perfis.ts')) {
  const { values } = parseArgs({
    options: {
      email: { type: 'string' },
      nome: { type: 'string' },
      cor: { type: 'string' },
      env: { type: 'string', default: '.env.local' },
    },
  });
  config({ path: values.env, quiet: true });
  if (!values.email || !values.nome || !values.cor) {
    console.error('Uso: --email <e> --nome <n> --cor <azul|rosa> [--env <arquivo>]');
    process.exit(1);
  }
  provisionarPerfil({ email: values.email, nome: values.nome, cor: values.cor })
    .then((id) => console.log(`[ok] ${values.email} (${id}) -> ${values.nome}, ${values.cor}`))
    .catch((erro) => {
      console.error('Falha ao provisionar perfil:', erro instanceof Error ? erro.message : erro);
      process.exitCode = 1;
    });
}
