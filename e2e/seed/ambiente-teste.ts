import fs from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';

// Projeto Supabase de TESTE. `.env.local` aponta para produção e nunca é
// usado por testes, seed ou servidor de teste.
export const REF_PROJETO_TESTE = 'pbhytylezamexxluuhut';
export const MENSAGEM_SEM_ENV_TESTE =
  'Crie .env.test.local com as chaves do projeto Supabase de teste.';

// Carrega `.env.test.local` por cima do ambiente e aborta se faltar o arquivo
// ou se alguma URL não for do projeto de teste.
export function carregarAmbienteTeste(): void {
  const arquivo = path.join(process.cwd(), '.env.test.local');
  if (!fs.existsSync(arquivo)) {
    throw new Error(MENSAGEM_SEM_ENV_TESTE);
  }
  config({ path: arquivo, override: true, quiet: true });
  assertProjetoTeste();
}

export function assertProjetoTeste(): void {
  for (const nome of ['NEXT_PUBLIC_SUPABASE_URL', 'DATABASE_URL']) {
    if (!process.env[nome]?.includes(REF_PROJETO_TESTE)) {
      throw new Error(`${nome} não é do projeto de teste (${REF_PROJETO_TESTE}). Abortando.`);
    }
  }
}
