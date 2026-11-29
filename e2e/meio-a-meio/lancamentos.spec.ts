import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures/auth';
import { CONTA_TSUYOSHI } from '../seed/contas-teste';
import { semear } from '../seed/seed';
import { definirTemaSalvo } from '../seed/tema-teste';

// Lançamentos (captures/lancamentos-claro.png) sobre o seed: Pão de Açúcar
// R$ 189,90 do Tsuyoshi, Restaurante Sabor dividido, Drogasil da Milena,
// Magazine Luiza parcela 3/10, Estorno Uber (negativo) e três lançamentos do
// cartão final 4821, ainda sem dono (Posto Shell, iFood, Netflix sem categoria).
const AZUL_CLARO = 'rgb(36, 67, 214)';
const ROSA_CLARO = 'rgb(212, 42, 107)';

function linha(page: Page, estabelecimento: string) {
  return page.locator(`li[data-lancamento="${estabelecimento}"]`);
}

async function abrir(page: Page) {
  await page.setViewportSize({ width: 1080, height: 900 });
  await page.goto('/lancamentos');
}

test.describe('Lançamentos', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(async () => {
    await semear({ realinharSenha: false });
    await definirTemaSalvo(CONTA_TSUYOSHI, 'claro');
  });

  test.afterAll(async () => {
    await semear({ realinharSenha: false });
  });

  test('PES-02: cada lançamento mostra o marcador do dono, com a inicial na cor da pessoa', async ({ page }) => {
    await abrir(page);
    const doTsuyoshi = linha(page, 'Pão de Açúcar').getByRole('img', { name: 'Tsuyoshi' });
    await expect(doTsuyoshi).toHaveText('T');
    await expect(doTsuyoshi).toHaveCSS('background-color', AZUL_CLARO);
    const daMilena = linha(page, 'Drogasil').getByRole('img', { name: 'Milena' });
    await expect(daMilena).toHaveText('M');
    await expect(daMilena).toHaveCSS('background-color', ROSA_CLARO);
  });

  test('PES-03: um lançamento dividido mostra o marcador metade azul, metade rosa', async ({ page }) => {
    await abrir(page);
    const marcador = linha(page, 'Restaurante Sabor').getByRole('img', { name: 'Dividido' });
    await expect(marcador).toBeVisible();
    const fundo = await marcador.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(fundo).toContain('linear-gradient');
    expect(fundo).toContain(AZUL_CLARO);
    expect(fundo).toContain(ROSA_CLARO);
  });

  test('PES-04: um lançamento de cartão sem dono mostra o marcador tracejado com "?" numa linha hachurada', async ({ page }) => {
    await abrir(page);
    const row = linha(page, 'Posto Shell');
    const marcador = row.getByRole('img', { name: 'Sem dono' });
    await expect(marcador).toHaveText('?');
    await expect(marcador).toHaveCSS('border-top-style', 'dashed');
    const fundo = await row.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(fundo).toContain('repeating-linear-gradient');
  });

  test('LAN-09: o lançamento sem dono mostra "cartão final 4821 ainda sem dono" e "Mapear cartão" leva a Cartões', async ({ page }) => {
    await abrir(page);
    const row = linha(page, 'Posto Shell');
    await expect(row).toContainText('cartão final 4821 ainda sem dono');
    await row.getByRole('link', { name: 'Mapear cartão' }).click();
    await expect(page).toHaveURL(/\/cartoes$/);
  });

  test('LAN-10: a parcela mostra "3/10"', async ({ page }) => {
    await abrir(page);
    await expect(linha(page, 'Magazine Luiza').locator('.mm-inst')).toHaveText('3/10');
  });

  test('LAN-11: a categoria aparece com o ícone num quadrado neutro, e sem categoria aparece "Sem categoria" com "?" tracejado', async ({ page }) => {
    await abrir(page);
    const mercado = linha(page, 'Pão de Açúcar').locator('.mm-cat');
    await expect(mercado).toHaveText('Mercado');
    await expect(mercado.locator('[data-icone="carrinho"] svg')).toBeVisible();

    const semCategoria = linha(page, 'Netflix').locator('.mm-cat');
    await expect(semCategoria).toHaveText('?Sem categoria');
    await expect(semCategoria.locator('.mm-ic')).toHaveText('?');
    await expect(semCategoria.locator('.mm-ic')).toHaveCSS('border-top-style', 'dashed');
  });

  test('EDGE-04: um estorno (valor negativo) não oferece o editor de divisão', async ({ page }) => {
    await abrir(page);
    const estorno = linha(page, 'Estorno Uber');
    await expect(estorno).toContainText('-R$ 34,50');
    await expect(estorno.getByRole('button', { name: /Dividir/ })).toHaveCount(0);
    // Um lançamento comum do mesmo dono oferece.
    await expect(linha(page, 'Uber').getByRole('button', { name: 'Dividir Uber' })).toBeVisible();
  });

  test('LAN-04: o link "Revisar →" do Início abre a lista só com os lançamentos sem dono', async ({ page }) => {
    await page.setViewportSize({ width: 1080, height: 900 });
    await page.goto('/lancamentos?filtro=sem-dono');
    await expect(page.getByRole('button', { name: 'Sem dono · 3' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('li[data-lancamento]')).toHaveCount(3);
    await expect(linha(page, 'Posto Shell')).toBeVisible();
    await expect(linha(page, 'iFood')).toBeVisible();
    await expect(linha(page, 'Netflix')).toBeVisible();
  });

  test('LAN-05: o editor de divisão mostra a barra, os atalhos, o campo de valor exato, "Remover divisão" e "Salvar divisão"', async ({ page }) => {
    await abrir(page);
    await linha(page, 'Pão de Açúcar').getByRole('button', { name: 'Dividir Pão de Açúcar' }).click();
    const row = linha(page, 'Pão de Açúcar');
    for (const nome of ['50/50', '60/40', 'Tudo Tsuyoshi', 'Tudo Milena', 'Remover divisão', 'Salvar divisão']) {
      await expect(row.getByRole('button', { name: nome, exact: true })).toBeVisible();
    }
    // Ainda não dividido: abre em 50/50.
    await expect(row.getByLabel('Valor de Milena')).toHaveValue('94,95');
    await expect(row.locator('[data-divisao="editor"]')).toContainText('Tsuyoshi · R$ 94,95');
    await expect(row.locator('[data-divisao="editor"]')).toContainText('Milena · R$ 94,95');
  });

  test('LAN-06: um atalho atualiza a barra e o campo antes de salvar (60/40 de R$ 189,90)', async ({ page }) => {
    await abrir(page);
    const row = linha(page, 'Pão de Açúcar');
    await row.getByRole('button', { name: 'Dividir Pão de Açúcar' }).click();
    await row.getByRole('button', { name: '60/40', exact: true }).click();
    await expect(row.getByLabel('Valor de Milena')).toHaveValue('75,96');
    await expect(row.locator('[data-divisao="editor"]')).toContainText('Tsuyoshi · R$ 113,94');
    await expect(row.locator('[data-divisao="editor"]')).toContainText('Milena · R$ 75,96');
  });

  test('LAN-08: um valor zero ou acima do lançamento mantém o editor aberto com a mensagem exata', async ({ page }) => {
    await abrir(page);
    const row = linha(page, 'Pão de Açúcar');
    await row.getByRole('button', { name: 'Dividir Pão de Açúcar' }).click();
    const campo = row.getByLabel('Valor de Milena');

    await campo.fill('0');
    await row.getByRole('button', { name: 'Salvar divisão' }).click();
    await expect(row.getByRole('alert')).toHaveText('O valor da divisão deve ser maior que zero e no máximo R$ 189,90.');
    await expect(row.getByRole('button', { name: 'Salvar divisão' })).toBeVisible();

    await campo.fill('189,91');
    await row.getByRole('button', { name: 'Salvar divisão' }).click();
    await expect(row.getByRole('alert')).toHaveText('O valor da divisão deve ser maior que zero e no máximo R$ 189,90.');
    await expect(row.getByRole('img', { name: 'Tsuyoshi' })).toBeVisible();
  });

  test('LAN-07: "Salvar divisão" salva, fecha o editor e mostra o marcador de dividido', async ({ page }) => {
    await abrir(page);
    const row = linha(page, 'Pão de Açúcar');
    await row.getByRole('button', { name: 'Dividir Pão de Açúcar' }).click();
    await row.getByRole('button', { name: '60/40', exact: true }).click();
    await row.getByRole('button', { name: 'Salvar divisão' }).click();

    // A ação do servidor confere as contas do casal antes de gravar: pode levar alguns segundos.
    await expect(row.getByRole('button', { name: 'Salvar divisão' })).toHaveCount(0, { timeout: 20_000 });
    await expect(row.getByRole('img', { name: 'Dividido' })).toBeVisible();

    // Ficou salvo: depois de recarregar, continua dividido, com R$ 75,96 para a Milena.
    await page.reload();
    await expect(row.getByRole('img', { name: 'Dividido' })).toBeVisible();
    await row.getByRole('button', { name: 'Dividir Pão de Açúcar' }).click();
    await expect(row.getByLabel('Valor de Milena')).toHaveValue('75,96');

    // E entra no filtro "Divididos".
    await page.getByRole('button', { name: 'Divididos' }).click();
    await expect(page.locator('li[data-lancamento]')).toHaveCount(2);
    await expect(row).toBeVisible();
    await expect(linha(page, 'Restaurante Sabor')).toBeVisible();
  });

  test('LAN-12: salvar "Tudo [dono]" num lançamento dividido remove a divisão', async ({ page }) => {
    await semear({ realinharSenha: false });
    await abrir(page);
    const row = linha(page, 'Restaurante Sabor');
    await expect(row.getByRole('img', { name: 'Dividido' })).toBeVisible();

    await row.getByRole('button', { name: 'Dividir Restaurante Sabor' }).click();
    await row.getByRole('button', { name: 'Tudo Tsuyoshi', exact: true }).click();
    await row.getByRole('button', { name: 'Salvar divisão' }).click();

    await expect(row.getByRole('button', { name: 'Salvar divisão' })).toHaveCount(0, { timeout: 20_000 });
    await expect(row.getByRole('alert')).toHaveCount(0);
    await expect(row.getByRole('img', { name: 'Tsuyoshi' })).toBeVisible();

    // Ficou salvo: depois de recarregar, é só do Tsuyoshi e sai de "Divididos".
    await page.reload();
    await expect(row.getByRole('img', { name: 'Tsuyoshi' })).toBeVisible();
    await expect(row.getByRole('img', { name: 'Dividido' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Divididos' }).click();
    await expect(row).toHaveCount(0);
  });

  test('LAN-12: salvar "Tudo [dono]" num lançamento não dividido não muda nada e não mostra erro', async ({ page }) => {
    await semear({ realinharSenha: false });
    await abrir(page);
    const row = linha(page, 'Pão de Açúcar');
    await row.getByRole('button', { name: 'Dividir Pão de Açúcar' }).click();
    await row.getByRole('button', { name: 'Tudo Tsuyoshi', exact: true }).click();
    await row.getByRole('button', { name: 'Salvar divisão' }).click();

    await expect(row.getByRole('alert')).toHaveCount(0);
    await expect(row.getByRole('button', { name: 'Salvar divisão' })).toHaveCount(0);
    await expect(row.getByRole('img', { name: 'Tsuyoshi' })).toBeVisible();

    await page.reload();
    await expect(row.getByRole('img', { name: 'Tsuyoshi' })).toBeVisible();
    await expect(row.getByRole('img', { name: 'Dividido' })).toHaveCount(0);
  });

  test('LAN-12: "Tudo Milena" num lançamento da Milena remove a divisão, e sem divisão não mostra erro', async ({ page }) => {
    await semear({ realinharSenha: false });
    await abrir(page);
    const row = linha(page, 'Drogasil');
    await expect(row.getByRole('img', { name: 'Milena' })).toBeVisible();

    // Sem divisão: "Tudo Milena" fecha o editor sem erro e nada muda.
    await row.getByRole('button', { name: 'Dividir Drogasil' }).click();
    await row.getByRole('button', { name: 'Tudo Milena', exact: true }).click();
    await row.getByRole('button', { name: 'Salvar divisão' }).click();
    await expect(row.getByRole('alert')).toHaveCount(0);
    await expect(row.getByRole('button', { name: 'Salvar divisão' })).toHaveCount(0, { timeout: 20_000 });
    await expect(row.getByRole('img', { name: 'Milena' })).toBeVisible();

    // Divide 50/50 e salva.
    await row.getByRole('button', { name: 'Dividir Drogasil' }).click();
    await row.getByRole('button', { name: '50/50', exact: true }).click();
    await row.getByRole('button', { name: 'Salvar divisão' }).click();
    await expect(row.getByRole('button', { name: 'Salvar divisão' })).toHaveCount(0, { timeout: 20_000 });
    await expect(row.getByRole('img', { name: 'Dividido' })).toBeVisible();

    // "Tudo Milena" remove a divisão.
    await row.getByRole('button', { name: 'Dividir Drogasil' }).click();
    await row.getByRole('button', { name: 'Tudo Milena', exact: true }).click();
    await row.getByRole('button', { name: 'Salvar divisão' }).click();
    await expect(row.getByRole('button', { name: 'Salvar divisão' })).toHaveCount(0, { timeout: 20_000 });
    await expect(row.getByRole('alert')).toHaveCount(0);

    await page.reload();
    await expect(row.getByRole('img', { name: 'Milena' })).toBeVisible();
    await expect(row.getByRole('img', { name: 'Dividido' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Divididos' }).click();
    await expect(row).toHaveCount(0);
  });
});
