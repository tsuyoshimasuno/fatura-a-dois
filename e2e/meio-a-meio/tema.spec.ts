import { expect, test } from '../fixtures/auth';
import { CONTA_TSUYOSHI } from '../seed/contas-teste';
import { definirTemaSalvo } from '../seed/tema-teste';

// Fundo da página em cada tema (captures/inicio-claro.png e
// captures/inicio-escuro.png).
const FUNDO_CLARO = 'rgb(251, 251, 248)';
const FUNDO_ESCURO = 'rgb(18, 19, 24)';

// Classes do <html> que o servidor mandou, antes de qualquer script rodar.
function classesDoHtml(html: string): string[] {
  const tag = html.match(/<html[^>]*>/)?.[0] ?? '';
  return (tag.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/).filter(Boolean);
}

test.describe('tema na primeira pintura', () => {
  // Os testes mudam o tema salvo da mesma conta: um de cada vez.
  test.describe.configure({ mode: 'serial' });

  test.afterAll(async () => {
    await definirTemaSalvo(CONTA_TSUYOSHI, null);
  });

  test('TEMA-07: o HTML do servidor já traz o tema salvo na conta, sem cookie no aparelho', async ({ page, context }) => {
    expect((await context.cookies()).some((c) => c.name === 'tema')).toBe(false);

    await definirTemaSalvo(CONTA_TSUYOSHI, 'escuro');
    const escuro = await page.request.get('/');
    expect(escuro.ok()).toBe(true);
    const classesEscuro = classesDoHtml(await escuro.text());
    expect(classesEscuro).toContain('dark');
    expect(classesEscuro).not.toContain('light');

    await definirTemaSalvo(CONTA_TSUYOSHI, 'claro');
    const claro = await page.request.get('/');
    const classesClaro = classesDoHtml(await claro.text());
    expect(classesClaro).toContain('light');
    expect(classesClaro).not.toContain('dark');
  });

  test('TEMA-07: o tema salvo vence a preferência do aparelho e pinta a página no tema da conta', async ({ page }) => {
    await definirTemaSalvo(CONTA_TSUYOSHI, 'escuro');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_ESCURO);
  });

  test('TEMA-04: sem tema salvo, um aparelho no modo escuro abre o app escuro', async ({ page }) => {
    await definirTemaSalvo(CONTA_TSUYOSHI, null);

    const resposta = await page.request.get('/');
    const classes = classesDoHtml(await resposta.text());
    expect(classes).not.toContain('dark');
    expect(classes).not.toContain('light');

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_ESCURO);
  });

  test('TEMA-04: sem tema salvo, um aparelho no modo claro abre o app claro', async ({ page }) => {
    await definirTemaSalvo(CONTA_TSUYOSHI, null);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_CLARO);
  });
});
