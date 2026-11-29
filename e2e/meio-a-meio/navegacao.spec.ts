import type { Page, Request } from '@playwright/test';
import { expect, test } from '../fixtures/auth';
import { CONTA_MILENA, CONTA_TSUYOSHI, senhaTeste } from '../seed/contas-teste';
import { definirTemaSalvo } from '../seed/tema-teste';

// Fundo da página em cada tema (captures/inicio-claro.png e inicio-escuro.png).
const FUNDO_CLARO = 'rgb(251, 251, 248)';
const FUNDO_ESCURO = 'rgb(18, 19, 24)';
const MENSAGEM_TEMA_05 = 'Não foi possível salvar o tema. Ele vale só neste aparelho por enquanto.';

const ehServerAction = (request: Request) => request.method() === 'POST' && 'next-action' in request.headers();

function botaoTema(page: Page) {
  return page.getByRole('button', { name: 'Alternar tema claro/escuro' });
}

test.describe('tema pelo botão de lua/sol', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async () => {
    await definirTemaSalvo(CONTA_TSUYOSHI, 'claro');
  });

  test.afterAll(async () => {
    await definirTemaSalvo(CONTA_TSUYOSHI, null);
  });

  test('TEMA-02: o botão troca entre claro e escuro sem recarregar a página', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 800 });
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_CLARO);

    // Marca na página: some se ela recarregar.
    await page.evaluate(() => ((window as unknown as { semRecarga: boolean }).semRecarga = true));

    await botaoTema(page).click();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_ESCURO);

    await botaoTema(page).click();
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_CLARO);

    expect(await page.evaluate(() => (window as unknown as { semRecarga?: boolean }).semRecarga)).toBe(true);
  });

  test('TEMA-03: o tema trocado abre igual em outra sessão da mesma conta', async ({ page, browser, sessaoTsuyoshi }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\blight\b/);

    const salvo = page.waitForResponse((r) => ehServerAction(r.request()));
    await botaoTema(page).click();
    expect((await salvo).ok()).toBe(true);

    // Outro aparelho: sem o cookie deste, e com o sistema no modo claro.
    const outro = await browser.newContext({ storageState: sessaoTsuyoshi, colorScheme: 'light' });
    try {
      expect((await outro.cookies()).some((c) => c.name === 'tema')).toBe(false);
      const outraPagina = await outro.newPage();
      await outraPagina.goto('/');
      await expect(outraPagina.locator('html')).toHaveClass(/\bdark\b/);
      await expect(outraPagina.locator('body')).toHaveCSS('background-color', FUNDO_ESCURO);
    } finally {
      await outro.close();
    }
  });

  test('TEMA-03: um aparelho que já tem o cookie abre no tema salvo depois na conta, e o cookie é regravado', async ({ page, context }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    // Este aparelho já guardou o cookie de tema.
    await expect.poll(async () => (await context.cookies()).find((c) => c.name === 'tema')?.value ?? '').toMatch(/\.claro$/);

    // Outro aparelho troca o tema da conta.
    await definirTemaSalvo(CONTA_TSUYOSHI, 'escuro');
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_ESCURO);
    await expect.poll(async () => (await context.cookies()).find((c) => c.name === 'tema')?.value ?? '').toMatch(/\.escuro$/);
  });

  test('TEMA-03: uma segunda conta no mesmo navegador abre no tema dela', async ({ page, context }) => {
    await definirTemaSalvo(CONTA_TSUYOSHI, 'escuro');
    await definirTemaSalvo(CONTA_MILENA, 'claro');
    try {
      await page.goto('/');
      await expect(page.locator('html')).toHaveClass(/\bdark\b/);
      await expect.poll(async () => (await context.cookies()).some((c) => c.name === 'tema')).toBe(true);

      // Sai a sessão do Tsuyoshi; o cookie de tema fica no navegador.
      await context.clearCookies({ name: /^sb-/ });
      await page.goto('/login');
      await page.getByLabel('E-mail').fill(CONTA_MILENA);
      await page.getByLabel('Senha').fill(senhaTeste());
      await page.getByRole('button', { name: 'Entrar' }).click();
      await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 });

      await page.goto('/');
      await expect(page.locator('html')).toHaveClass(/\blight\b/);
      await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_CLARO);
    } finally {
      await definirTemaSalvo(CONTA_MILENA, null);
    }
  });

  test('TEMA-05: se salvar o tema falhar, o tema fica na tela e aparece o aviso', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\blight\b/);

    await page.route('**/*', (route) => (ehServerAction(route.request()) ? route.abort() : route.continue()));
    await botaoTema(page).click();

    await expect(page.getByRole('status')).toHaveText(MENSAGEM_TEMA_05);
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_ESCURO);

    // Vale para a sessão neste aparelho: depois de recarregar, continua escuro.
    await page.unroute('**/*');
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  });
});

test('ENV-01: a navegação do computador termina com a pílula de contorno "Enviar fatura", que abre o envio', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 800 });
  await page.goto('/');

  const cabecalho = page.getByRole('banner');
  const enviar = cabecalho.getByRole('link', { name: 'Enviar fatura' });
  const parcelas = page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Parcelas' });
  await expect(enviar).toBeVisible();
  await expect(parcelas).toBeVisible();

  // Depois do último link da navegação, na mesma linha.
  const caixaEnviar = (await enviar.boundingBox())!;
  const caixaParcelas = (await parcelas.boundingBox())!;
  expect(caixaEnviar.x).toBeGreaterThan(caixaParcelas.x + caixaParcelas.width);
  expect(Math.abs(caixaEnviar.y + caixaEnviar.height / 2 - (caixaParcelas.y + caixaParcelas.height / 2))).toBeLessThan(4);

  // Pílula de contorno: borda sólida, fundo transparente, cantos redondos.
  await expect(enviar).toHaveCSS('border-top-style', 'solid');
  await expect(enviar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const raio = await enviar.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
  expect(raio).toBeGreaterThanOrEqual(caixaEnviar.height / 2);

  await enviar.click();
  await expect(page).toHaveURL(/\/upload$/);
});

test('ENV-06: abaixo de 768px o cabeçalho mostra "Enviar fatura" ao lado do botão de tema', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');

  const cabecalho = page.getByRole('banner');
  const enviar = cabecalho.getByRole('link', { name: 'Enviar fatura' });
  const tema = cabecalho.getByRole('button', { name: 'Alternar tema claro/escuro' });
  await expect(enviar).toBeVisible();
  await expect(tema).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Navegação', exact: true }).getByRole('link')).toHaveCount(5);

  // Lado a lado: mesma linha, "Enviar fatura" logo antes do tema.
  const caixaEnviar = (await enviar.boundingBox())!;
  const caixaTema = (await tema.boundingBox())!;
  expect(caixaEnviar.x + caixaEnviar.width).toBeLessThanOrEqual(caixaTema.x);
  expect(caixaTema.x - (caixaEnviar.x + caixaEnviar.width)).toBeLessThan(24);
  expect(Math.abs(caixaEnviar.y + caixaEnviar.height / 2 - (caixaTema.y + caixaTema.height / 2))).toBeLessThan(4);

  await enviar.click();
  await expect(page).toHaveURL(/\/upload$/);
});
