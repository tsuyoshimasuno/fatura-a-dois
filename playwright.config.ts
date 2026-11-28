import { defineConfig, devices } from '@playwright/test';
import { carregarAmbienteTeste } from './e2e/seed/ambiente-teste';

// Testes rodam contra o projeto Supabase de TESTE, nunca produção. Sem
// `.env.test.local` a suíte para aqui com a mensagem de como resolver.
carregarAmbienteTeste();

// Suíte de QA automatizada (Story 7.1) -- pré-requisito bloqueante do Epic 7
// (migração de design system para shadcn/ui). Roda sempre contra o app local
// (`scripts/dev-test.mts`, porta 3100, projeto Supabase de teste), nunca contra produção -- ver Boundaries do
// spec-7-1-suite-qa-automatizada.md.
export default defineConfig({
  testDir: './e2e',
  // Onde o `toHaveScreenshot()` (e2e/visual/visual.spec.ts) guarda/compara os
  // baselines de screenshot. Só o template padrão do Playwright (não
  // introduzimos pixelmatch/pngjs -- decisão já tomada, ver epic-7-context.md).
  snapshotDir: './e2e/__snapshots__',
  // Todos os specs compartilham um único banco de teste: serial evita que um
  // teste que escreve dados interfira em outro.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3100',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Sobe o app contra o projeto de teste (scripts/dev-test.mts) se
  // `localhost:3100` ainda não estiver de pé.
  webServer: {
    command: 'node scripts/dev-test.mts',
    url: 'http://localhost:3100',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
