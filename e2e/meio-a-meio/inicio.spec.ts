import { NOME_MES } from '@/lib/competencia';
import { expect, test } from '../fixtures/auth';
import { CONTA_MILENA, CONTA_TSUYOSHI } from '../seed/contas-teste';
import { semear } from '../seed/seed';
import { comBancoTeste, idDaConta } from '../seed/sql-teste';
import { definirTemaSalvo } from '../seed/tema-teste';

// Início (captures/inicio-claro.png). O seed traz 3 lançamentos do cartão
// final 4821, ainda sem dono: Posto Shell R$ 200,00, iFood R$ 55,90 e
// Netflix R$ 55,90.
const AZUL_CLARO = 'rgb(36, 67, 214)'; // #2443d6
const ROSA_CLARO = 'rgb(212, 42, 107)'; // #d42a6b
const AZUL_ESCURO = 'rgb(74, 102, 247)'; // #4a66f7
const ROSA_ESCURO = 'rgb(255, 111, 165)'; // #ff6fa5

test.describe('Início', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(async () => {
    await semear({ realinharSenha: false });
    await definirTemaSalvo(CONTA_TSUYOSHI, 'claro');
  });

  test.afterAll(async () => {
    await semear({ realinharSenha: false });
  });

  test('INI-03: o aviso mostra quantos lançamentos estão sem dono, a soma e "Revisar →" para a lista filtrada', async ({ page }) => {
    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/');

    const aviso = page.locator('[data-aviso="sem-dono"]');
    await expect(aviso).toContainText('3 lançamentos sem dono, somando R$ 311,80. Eles ainda não entram na divisão.');
    await expect(aviso.getByRole('img', { name: 'Sem dono' })).toBeVisible();

    await aviso.getByRole('link', { name: 'Revisar →' }).click();
    await expect(page).toHaveURL(/\/lancamentos\?filtro=sem-dono$/);
  });

  test('PES-01: no tema claro, o Tsuyoshi aparece em #2443d6 e a Milena em #d42a6b', async ({ page }) => {
    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\blight\b/);

    const doTsuyoshi = page.getByRole('region', { name: 'Onde o Tsuyoshi gastou' });
    const daMilena = page.getByRole('region', { name: 'Onde a Milena gastou' });
    await expect(doTsuyoshi.locator('.mm-dot')).toHaveCSS('background-color', AZUL_CLARO);
    await expect(daMilena.locator('.mm-dot')).toHaveCSS('background-color', ROSA_CLARO);
    await expect(doTsuyoshi.locator('.mm-crow2__bar span').first()).toHaveCSS('background-color', AZUL_CLARO);
    await expect(daMilena.locator('.mm-crow2__bar span').first()).toHaveCSS('background-color', ROSA_CLARO);
  });

  test('PES-06: os nomes vêm do perfil de cada conta: "Tsuyoshi" e "Milena"', async ({ page }) => {
    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Onde o Tsuyoshi gastou' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Onde a Milena gastou' })).toBeVisible();

    // Outro nome salvo no perfil da conta rosa muda o nome na tela.
    await comBancoTeste(async (sql) => {
      const milena = await idDaConta(sql, CONTA_MILENA);
      await sql`update perfil set nome_exibicao = 'Mila' where usuario_id = ${milena}`;
    });
    try {
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Onde a Mila gastou' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Onde a Milena gastou' })).toHaveCount(0);
    } finally {
      await comBancoTeste(async (sql) => {
        const milena = await idDaConta(sql, CONTA_MILENA);
        await sql`update perfil set nome_exibicao = 'Milena' where usuario_id = ${milena}`;
      });
    }
  });

  test('EDGE-01: com a fatura toda de um só, a outra pessoa aparece na barra com 0% e R$ 0,00', async ({ page }) => {
    // Todos os cartões do casal com o Tsuyoshi e nenhuma divisão: a Milena
    // fica sem gasto e não há cartão pendente, então a barra aparece.
    await comBancoTeste(async (sql) => {
      const tsuyoshi = await idDaConta(sql, CONTA_TSUYOSHI);
      await sql`update cartao set usuario_id = ${tsuyoshi} where terceiro = false`;
      await sql`update lancamento set divisao_para_id = null, divisao_valor_centavos = null, dividido_por = null, dividido_em = null`;
    });

    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/');

    const barra = page.locator('[data-divisao="horizontal"]');
    await expect(barra).toBeVisible();
    const azul = barra.locator('[data-pessoa="azul"]');
    const rosa = barra.locator('[data-pessoa="rosa"]');
    await expect(azul).toContainText('Tsuyoshi 100%');
    await expect(rosa).toContainText('0% Milena');
    await expect(rosa).toContainText('R$ 0,00');
    await expect(rosa.getByText('R$ 0,00')).toBeVisible();
    // A metade dela fica em 0%: nenhuma cor de pessoa pintada.
    await expect(rosa).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(azul).toHaveCSS('background-color', AZUL_CLARO);
    await expect(page.locator('[data-aviso="sem-dono"]')).toHaveCount(0);
  });

  test('PES-01: no tema escuro, o Tsuyoshi aparece em #4a66f7 e a Milena em #ff6fa5', async ({ page }) => {
    await semear({ realinharSenha: false });
    await definirTemaSalvo(CONTA_TSUYOSHI, 'escuro');
    try {
      await page.setViewportSize({ width: 1080, height: 800 });
      await page.goto('/');
      await expect(page.locator('html')).toHaveClass(/\bdark\b/);

      const doTsuyoshi = page.getByRole('region', { name: 'Onde o Tsuyoshi gastou' });
      const daMilena = page.getByRole('region', { name: 'Onde a Milena gastou' });
      await expect(doTsuyoshi.locator('.mm-dot')).toHaveCSS('background-color', AZUL_ESCURO);
      await expect(daMilena.locator('.mm-dot')).toHaveCSS('background-color', ROSA_ESCURO);
      await expect(doTsuyoshi.locator('.mm-crow2__bar span').first()).toHaveCSS('background-color', AZUL_ESCURO);
      await expect(daMilena.locator('.mm-crow2__bar span').first()).toHaveCSS('background-color', ROSA_ESCURO);
    } finally {
      await definirTemaSalvo(CONTA_TSUYOSHI, 'claro');
    }
  });

  test('INI-05: com cartão pendente, aparece "1 cartão(ões) pendente(s) de mapeamento" com o link para Cartões', async ({ page }) => {
    await semear({ realinharSenha: false });
    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/');
    await expect(page.getByText('1 cartão(ões) pendente(s) de mapeamento', { exact: true })).toBeVisible();
    const link = page.getByRole('link', { name: 'Mapear cartões →' });
    await expect(link).toHaveAttribute('href', '/cartoes');
    await link.click();
    await expect(page).toHaveURL(/\/cartoes$/);
  });

  test('INI-04: sem lançamento na competência, aparece "Fatura de [mês] ainda não enviada" com o link para Enviar fatura', async ({ page }) => {
    const { ano, mes } = await semear({ realinharSenha: false });
    await comBancoTeste(async (sql) => {
      await sql`delete from lancamento where competencia_ano = ${ano} and competencia_mes = ${mes}`;
    });
    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/');
    await expect(page.getByText(`Fatura de ${NOME_MES[mes]} ainda não enviada`, { exact: true })).toBeVisible();
    const link = page.getByRole('main').getByRole('link', { name: 'Enviar fatura →' });
    await expect(link).toHaveAttribute('href', '/upload');
    await link.click();
    await expect(page).toHaveURL(/\/upload$/);
  });

  test('INI-07: se o Início não conseguir carregar, aparece "Não foi possível carregar o resumo agora. Tente novamente em instantes."', async ({ page }) => {
    await semear({ realinharSenha: false });
    // Uma das leituras do Início (parcelas futuras) falha: a tabela some por um instante.
    await comBancoTeste((sql) => sql`alter table compra_parcelada rename to compra_parcelada_ini07`);
    try {
      await page.setViewportSize({ width: 1080, height: 800 });
      await page.goto('/');
      await expect(page.getByRole('main').getByRole('alert')).toHaveText(
        'Não foi possível carregar o resumo agora. Tente novamente em instantes.',
      );
    } finally {
      await comBancoTeste((sql) => sql`alter table compra_parcelada_ini07 rename to compra_parcelada`);
    }
    await page.reload();
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
  });
});
