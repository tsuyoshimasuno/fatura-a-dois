import { spawn } from 'node:child_process';
import { carregarAmbienteTeste } from '../e2e/seed/ambiente-teste.ts';

// Sobe o app local contra o projeto Supabase de TESTE, na porta 3100.
// Usado pelo webServer do Playwright. Recusa rodar sem `.env.test.local`.
// O Next não sobrescreve variáveis já definidas no ambiente, então os valores
// de `.env.test.local` carregados aqui prevalecem sobre `.env.local`.
//
// Uso: node scripts/dev-test.mts

try {
  carregarAmbienteTeste();
} catch (erro) {
  console.error((erro as Error).message);
  process.exit(1);
}

const filho = spawn('npx next dev -p 3100', {
  stdio: 'inherit',
  shell: true,
  env: process.env,
});

filho.on('exit', (codigo) => process.exit(codigo ?? 0));
for (const sinal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sinal, () => filho.kill(sinal));
}
