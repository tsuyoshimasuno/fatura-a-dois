import { test as base, type BrowserContext } from '@playwright/test';
import { CONTA_TSUYOSHI, senhaTeste } from '../seed/contas-teste';

// A suíte roda contra o projeto Supabase de TESTE (playwright.config.ts carrega
// `.env.test.local`), então pode entrar sozinha com a conta de teste do
// Tsuyoshi pela tela de login real. Nunca usa contas de produção.

type EstadoSessao = Awaited<ReturnType<BrowserContext['storageState']>>;

export const test = base.extend<object, { sessaoTsuyoshi: EstadoSessao }>({
  // Entra uma vez por worker pela página /login e guarda a sessão.
  sessaoTsuyoshi: [
    async ({ browser }, use, workerInfo) => {
      const context = await browser.newContext({ baseURL: workerInfo.project.use.baseURL });
      const page = await context.newPage();
      await page.goto('/login');
      await page.getByLabel('E-mail').fill(CONTA_TSUYOSHI);
      await page.getByLabel('Senha').fill(senhaTeste());
      await page.getByRole('button', { name: 'Entrar' }).click();
      await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 });
      const estado = await context.storageState();
      await context.close();
      // O cookie `tema` é do aparelho, não da sessão: o login o grava a partir
      // do tema salvo naquele momento. Fora da sessão guardada, cada teste
      // começa como um aparelho novo, que segue o tema salvo na conta.
      await use({ ...estado, cookies: estado.cookies.filter((c) => c.name !== 'tema') });
    },
    { scope: 'worker' },
  ],

  // Todo contexto do teste nasce com a sessão do Tsuyoshi.
  storageState: async ({ sessaoTsuyoshi }, use) => {
    await use(sessaoTsuyoshi);
  },
});

export { expect } from '@playwright/test';
