import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures/auth';
import { CONTA_TSUYOSHI } from '../seed/contas-teste';
import { semear } from '../seed/seed';
import { comBancoTeste } from '../seed/sql-teste';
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

  test('PAR-04: a linha da compra abre "Dividir compra" pelo clique ou pelo teclado, sem link na linha (AD-016)', async ({ page }) => {
    await abrir(page);
    await expect(compra(page).getByText('Dividir compra')).toHaveCount(0);

    // Clique em qualquer ponto da linha (aqui, sobre as parcelas pagas): a área
    // do controle da compra cobre a linha toda.
    const pontos = (await compra(page).locator('.mm-dots').boundingBox())!;
    await page.mouse.click(pontos.x + pontos.width / 2, pontos.y + pontos.height / 2);
    await expect(compra(page).getByRole('button', { name: 'Salvar divisão' })).toBeVisible();
    await compra(page).getByRole('button', { name: 'Dividir compra Magazine Luiza' }).click();
    await expect(compra(page).getByRole('button', { name: 'Salvar divisão' })).toHaveCount(0);

    // Teclado: o controle da compra recebe foco visível e abre com Enter.
    const controle = compra(page).getByRole('button', { name: 'Dividir compra Magazine Luiza' });
    await controle.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(controle).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(controle).toHaveAttribute('aria-expanded', 'true');
    await expect(compra(page).getByRole('button', { name: 'Salvar divisão' })).toBeVisible();
    const contorno = await controle.evaluate((el) => getComputedStyle(el, '::after').outlineStyle);
    expect(contorno).toBe('solid');
  });

  test('PAR-03: cada barra do gráfico tem o rótulo com o total da sua competência', async ({ page }) => {
    await abrir(page);
    // O seed só tem a Magazine Luiza: R$ 150,00 em cada uma das 4 próximas competências.
    const grupos = page.locator('.mm-chart__svg g[data-competencia]');
    await expect(grupos).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      await expect(grupos.nth(i).locator('.mm-chart__tk')).toHaveText('150,00');
    }

    // Com uma segunda compra de R$ 50,00 em 2 parcelas, só as 2 primeiras barras somam R$ 200,00.
    await comBancoTeste(async (sql) => {
      const [base] = await sql`select l.cartao_id, l.competencia_ano, l.competencia_mes, l.data from lancamento l
        join compra_parcelada c on c.id = l.compra_parcelada_id limit 1`;
      const [compra] = await sql`insert into compra_parcelada (cartao_id, estabelecimento_normalizado, valor_parcela_centavos, total_parcelas,
        competencia_inicial_ano, competencia_inicial_mes) values (${base.cartao_id}, 'livraria par03', 5000, 4, ${base.competencia_ano}, ${base.competencia_mes})
        returning id`;
      await sql`insert into lancamento (competencia_ano, competencia_mes, data, estabelecimento, valor_centavos, cartao_id, compra_parcelada_id, parcela_numero, parcela_total)
        values (${base.competencia_ano}, ${base.competencia_mes}, ${base.data}, 'Livraria PAR03', 5000, ${base.cartao_id}, ${compra.id}, 2, 4)`;
    });
    await page.reload();
    const rotulos = await grupos.locator('.mm-chart__tk').allTextContents();
    expect(rotulos).toEqual(['200,00', '200,00', '150,00', '150,00']);
  });

  test('PAR-08: sem compra parcelada em andamento, aparece "Nenhuma compra parcelada em andamento no momento."', async ({ page }) => {
    await comBancoTeste(async (sql) => {
      await sql`update lancamento set compra_parcelada_id = null, parcela_numero = null, parcela_total = null where compra_parcelada_id is not null`;
      await sql`delete from compra_parcelada`;
    });
    await abrir(page);
    await expect(page.getByText('Nenhuma compra parcelada em andamento no momento.', { exact: true })).toBeVisible();
    await expect(page.locator('.mm-chart')).toHaveCount(0);
    await expect(page.locator('li[data-compra]')).toHaveCount(0);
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
