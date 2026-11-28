import fs from 'node:fs';
import path from 'node:path';
import { config as carregarEnv } from 'dotenv';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// Testes de integração contra o projeto Supabase de TESTE. Nunca produção:
// `.env.local` aponta para produção e não é lido aqui.
const REF_PROJETO_TESTE = 'pbhytylezamexxluuhut';
const ARQUIVO_ENV_TESTE = path.join(process.cwd(), '.env.test.local');

if (!fs.existsSync(ARQUIVO_ENV_TESTE)) {
  throw new Error('Crie .env.test.local com as chaves do projeto Supabase de teste.');
}

carregarEnv({ path: ARQUIVO_ENV_TESTE, override: true, quiet: true });

for (const nome of ['NEXT_PUBLIC_SUPABASE_URL', 'DATABASE_URL']) {
  if (!process.env[nome]?.includes(REF_PROJETO_TESTE)) {
    throw new Error(
      `${nome} de .env.test.local não é do projeto de teste (${REF_PROJETO_TESTE}). Abortando.`,
    );
  }
}

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    include: ['server/**/*.integ.test.ts', 'scripts/*.integ.test.ts', 'e2e/seed/*.integ.test.ts'],
    environment: 'node',
    // Todos os testes compartilham um único banco: rodam em série.
    pool: 'forks',
    fileParallelism: false,
    maxWorkers: 1,
    passWithNoTests: true,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
