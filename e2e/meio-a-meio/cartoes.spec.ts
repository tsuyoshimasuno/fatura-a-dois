import type { Page, Request } from '@playwright/test';
import { expect, test } from '../fixtures/auth';
import { CONTA_TSUYOSHI } from '../seed/contas-teste';
import { semear } from '../seed/seed';
import { comBancoTeste } from '../seed/sql-teste';
import { definirTemaSalvo } from '../seed/tema-teste';

// Cartões (captures/cartoes-claro.png) sobre o seed: final 1111 do Tsuyoshi
// (R$ 309,90 no mês), final 2222 da Milena (R$ 430,00), final 4821 pendente
// (3 lançamentos, R$ 311,80, primeiro uso no dia 10) e final 0042 marcado
// como "não é do casal".
const AZUL_CLARO = 'rgb(36, 67, 214)';

const ehServerAction = (request: Request) => request.method() === 'POST' && 'next-action' in request.headers();

function grupo(page: Page, nome: string) {
  return page.getByRole('region', { name: nome });
}

async function abrir(page: Page) {
  await page.setViewportSize({ width: 1080, height: 900 });
  await page.goto('/cartoes');
}

test.describe('Cartões', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(async () => {
    await definirTemaSalvo(CONTA_TSUYOSHI, 'claro');
  });

  test.beforeEach(async () => {
    await semear({ realinharSenha: false });
  });

  test.afterAll(async () => {
    await semear({ realinharSenha: false });
  });

  test('CAR-01: pendentes primeiro, depois os cartões de cada pessoa, depois os "não é do casal"', async ({ page }) => {
    await abrir(page);
    const pendente = page.getByRole('region', { name: 'Cartão final 4821' });
    await expect(pendente).toContainText('Cartão novo na fatura de');
    await expect(pendente).toContainText('3 lançamentos, R$ 311,80 · primeiro uso em 10/');
    await expect(grupo(page, 'Cartões do Tsuyoshi')).toContainText('1 cartão · R$ 309,90 em');
    await expect(grupo(page, 'Cartões da Milena')).toContainText('1 cartão · R$ 430,00 em');
    await expect(page.locator('.mm-rej')).toContainText('•••• 0042 · marcado como "não é do casal"');

    const y = async (sel: ReturnType<Page['locator']>) => (await sel.boundingBox())!.y;
    expect(await y(pendente)).toBeLessThan(await y(grupo(page, 'Cartões do Tsuyoshi')));
    expect(await y(grupo(page, 'Cartões do Tsuyoshi'))).toBeLessThan(await y(page.locator('.mm-rej')));
  });

  test('CAR-03: "É do Tsuyoshi" atribui o cartão, leva para o grupo dele pintado de azul e mostra "Cartão atribuído."', async ({ page }) => {
    await abrir(page);
    await page.getByRole('region', { name: 'Cartão final 4821' }).getByRole('button', { name: 'É do Tsuyoshi' }).click();

    await expect(page.getByRole('status')).toHaveText('Cartão atribuído.');
    const cartao = grupo(page, 'Cartões do Tsuyoshi').locator('[data-cartao="4821"]');
    await expect(cartao).toBeVisible({ timeout: 15_000 });
    await expect(cartao).toContainText('R$ 311,80 em');
    await expect(cartao.locator('.mm-plastic')).toHaveCSS('background-color', AZUL_CLARO);
    await expect(grupo(page, 'Cartões do Tsuyoshi')).toContainText('2 cartões · R$ 621,70 em');
    await expect(page.getByRole('region', { name: 'Cartão final 4821' })).toHaveCount(0);
  });

  test('CAR-08: sem cartão pendente, aparece "Nenhum cartão pendente de mapeamento."', async ({ page }) => {
    await comBancoTeste(async (sql) => {
      await sql`update cartao set terceiro = true where usuario_id is null`;
    });
    await abrir(page);
    await expect(page.getByText('Nenhum cartão pendente de mapeamento.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Não é do casal' })).toHaveCount(0);
  });

  test('CAR-04: "Não é do casal" lista o cartão como marcado, com "Desfazer"', async ({ page }) => {
    await abrir(page);
    await page.getByRole('region', { name: 'Cartão final 4821' }).getByRole('button', { name: 'Não é do casal' }).click();

    const rejeitado = page.locator('.mm-rej[data-cartao="4821"]');
    await expect(rejeitado).toContainText('•••• 4821 · marcado como "não é do casal"', { timeout: 15_000 });
    await expect(page.getByRole('region', { name: 'Cartão final 4821' })).toHaveCount(0);

    // "Desfazer" devolve o cartão para os pendentes.
    await rejeitado.getByRole('button', { name: 'Desfazer' }).click();
    await expect(page.getByRole('region', { name: 'Cartão final 4821' })).toBeVisible({ timeout: 15_000 });
  });

  test('CAR-06: "Trocar dono" pede confirmação com o texto exato, e confirmar passa o cartão para a outra pessoa', async ({ page }) => {
    await abrir(page);
    await grupo(page, 'Cartões do Tsuyoshi').getByRole('button', { name: 'Trocar dono do cartão final 1111' }).click();

    const dialogo = page.getByRole('alertdialog');
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toContainText(
      'Todos os lançamentos do cartão final 1111, inclusive de meses anteriores, passarão para Milena.'
    );
    // Cancelar não muda nada.
    await dialogo.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialogo).toBeHidden();
    await expect(grupo(page, 'Cartões do Tsuyoshi').locator('[data-cartao="1111"]')).toBeVisible();

    await grupo(page, 'Cartões do Tsuyoshi').getByRole('button', { name: 'Trocar dono do cartão final 1111' }).click();
    await dialogo.getByRole('button', { name: 'Trocar dono' }).click();
    await expect(grupo(page, 'Cartões da Milena').locator('[data-cartao="1111"]')).toBeVisible({ timeout: 15_000 });
    await expect(grupo(page, 'Cartões do Tsuyoshi')).toContainText('Nenhum cartão');
  });

  test('CAR-09: se atribuir falhar, o cartão fica onde estava e aparece "Falha ao atribuir cartão."', async ({ page }) => {
    await abrir(page);
    await page.route('**/*', (route) => (ehServerAction(route.request()) ? route.abort() : route.continue()));
    await page.getByRole('region', { name: 'Cartão final 4821' }).getByRole('button', { name: 'É da Milena' }).click();

    await expect(page.getByRole('status')).toHaveText('Falha ao atribuir cartão.');
    await expect(page.getByRole('region', { name: 'Cartão final 4821' })).toBeVisible();
    await expect(grupo(page, 'Cartões da Milena').locator('[data-cartao="4821"]')).toHaveCount(0);
  });

  test('CAR-09: se "Não é do casal" falhar, o cartão fica pendente e aparece "Falha ao rejeitar cartão."', async ({ page }) => {
    await abrir(page);
    await page.route('**/*', (route) => (ehServerAction(route.request()) ? route.abort() : route.continue()));
    await page.getByRole('region', { name: 'Cartão final 4821' }).getByRole('button', { name: 'Não é do casal' }).click();

    await expect(page.getByRole('status')).toHaveText('Falha ao rejeitar cartão.');
    await expect(page.getByRole('region', { name: 'Cartão final 4821' })).toBeVisible();
    await expect(page.locator('.mm-rej[data-cartao="4821"]')).toHaveCount(0);
  });

  test('CAR-09: se "Trocar dono" falhar, o cartão fica com o mesmo dono e aparece "Falha ao trocar o dono do cartão."', async ({ page }) => {
    await abrir(page);
    await page.route('**/*', (route) => (ehServerAction(route.request()) ? route.abort() : route.continue()));
    await grupo(page, 'Cartões do Tsuyoshi').getByRole('button', { name: 'Trocar dono do cartão final 1111' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Trocar dono' }).click();

    await expect(page.getByRole('status')).toHaveText('Falha ao trocar o dono do cartão.');
    await expect(grupo(page, 'Cartões do Tsuyoshi').locator('[data-cartao="1111"]')).toBeVisible();
    await expect(grupo(page, 'Cartões da Milena').locator('[data-cartao="1111"]')).toHaveCount(0);
  });
});
