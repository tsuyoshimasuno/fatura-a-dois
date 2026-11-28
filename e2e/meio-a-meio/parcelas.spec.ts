import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures/auth';
import { CONTA_TSUYOSHI } from '../seed/contas-teste';
import { semear } from '../seed/seed';
import { definirTemaSalvo } from '../seed/tema-teste';

// Parcelas (captures/parcelas-claro.png) sobre o seed: Magazine Luiza no
// cartão da Milena, parcela 3 de 10 de R$ 150,00, ainda não dividida.

function compra(page: Page) {
  return page.locator('li[data-compra="Magazine Luiza"]');
}

async function abrir(page: Page) {
  await page.setViewportSize({ width: 1080, height: 800 });
  await page.goto('/parcelas');
}

test.describe('Parcelas', () => {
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

  test('PAR-01: a compra em andamento mostra o dono, a categoria, o valor, "3 de 10" e 3 parcelas pagas; a legenda fala da proporção da divisão', async ({ page }) => {
    await abrir(page);
    await expect(page.getByText('1 compra parcelada em andamento')).toBeVisible();
    await expect(compra(page).getByRole('img', { name: 'Milena' })).toBeVisible();
    await expect(compra(page).locator('.mm-cat')).toHaveText('Casa');
    await expect(compra(page)).toContainText('R$ 150,00');
    await expect(compra(page)).toContainText('3 de 10');
    await expect(compra(page).locator('.mm-dots i')).toHaveCount(10);
    await expect(compra(page).locator('.mm-dots i.mm-dots__f')).toHaveCount(3);
    await expect(page.locator('.mm-legend')).toContainText('Compras divididas entram na proporção da divisão');
  });

  test('PAR-04: "Dividir compra" abre o editor com os atalhos, o valor por parcela, "Remover divisão" e "Salvar divisão"', async ({ page }) => {
    await abrir(page);
    await compra(page).getByRole('button', { name: 'Dividir compra Magazine Luiza' }).click();
    for (const nome of ['50/50', '60/40', 'Tudo Tsuyoshi', 'Tudo Milena', 'Remover divisão', 'Salvar divisão']) {
      await expect(compra(page).getByRole('button', { name: nome, exact: true })).toBeVisible();
    }
    await expect(compra(page).getByLabel('Valor por parcela de Tsuyoshi')).toHaveValue('75,00');
    await expect(compra(page).locator('[data-divisao="editor"]')).toContainText('Tsuyoshi · R$ 75,00');
    await expect(compra(page).locator('[data-divisao="editor"]')).toContainText('Milena · R$ 75,00');
  });

  test('PAR-02: dividir a compra 50/50 pela tela marca a compra como dividida e divide as barras do gráfico', async ({ page }) => {
    await abrir(page);
    await expect(page.locator('.mm-chart__a')).toHaveCount(0);

    await compra(page).getByRole('button', { name: 'Dividir compra Magazine Luiza' }).click();
    await compra(page).getByRole('button', { name: '50/50', exact: true }).click();
    await compra(page).getByRole('button', { name: 'Salvar divisão' }).click();

    await expect(compra(page).getByRole('img', { name: 'Dividido' })).toBeVisible({ timeout: 20_000 });
    // Cada uma das 4 barras: metade azul, metade rosa, da mesma altura.
    await expect(page.locator('.mm-chart__a')).toHaveCount(4);
    await expect(page.locator('.mm-chart__b')).toHaveCount(4);
    const a = await page.locator('.mm-chart__a').first().getAttribute('height');
    const b = await page.locator('.mm-chart__b').first().getAttribute('height');
    expect(Number(a)).toBeCloseTo(60, 5);
    expect(Number(b)).toBeCloseTo(60, 5);
  });
});
