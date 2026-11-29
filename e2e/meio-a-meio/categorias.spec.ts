import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures/auth';
import { CONTA_TSUYOSHI } from '../seed/contas-teste';
import { ICONES } from '@/lib/meio-a-meio/icones';
import { semear } from '../seed/seed';
import { comBancoTeste } from '../seed/sql-teste';
import { definirTemaSalvo } from '../seed/tema-teste';

// Categorias (captures/categorias-claro.png) sobre o seed: Mercado (carrinho),
// Transporte (carro), Casa (casa), Restaurantes (talheres), Supermercado
// (café, marcada "revise o ícone" pela migração), Farmácia (coração) e
// Assinaturas (raio).

function nome(page: Page) {
  return page.getByLabel('Nova categoria');
}
function grade(page: Page) {
  return page.locator('.mm-newcat').getByRole('radiogroup', { name: 'Ícone da categoria' });
}
function sugestao(page: Page) {
  return page.locator('form.mm-newcat .mm-sug');
}
function linha(page: Page, categoria: string) {
  return page.locator(`li.mm-crow[data-categoria="${categoria}"]`);
}

async function abrir(page: Page) {
  await page.setViewportSize({ width: 1080, height: 900 });
  await page.goto('/categorias');
}

test.describe('Categorias', () => {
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

  test('CAT-08: os ícones de outras categorias ficam desabilitados, com "Usado por [categoria]"', async ({ page }) => {
    await abrir(page);
    const carrinho = grade(page).locator('[data-icone="carrinho"]');
    await expect(carrinho).toBeDisabled();
    await expect(carrinho).toHaveAccessibleName('Usado por Mercado');
    await expect(grade(page).getByRole('radio', { name: 'Usado por Transporte' })).toBeDisabled();
    // Um ícone livre continua habilitado, com o nome do ícone.
    await expect(grade(page).getByRole('radio', { name: 'pata' })).toBeEnabled();
  });

  test('CAT-07: escolher um ícone na grade para a sugestão automática até o nome ser apagado', async ({ page }) => {
    await abrir(page);
    await nome(page).fill('Pet');
    await expect(grade(page).getByRole('radio', { name: 'pata' })).toHaveAttribute('aria-checked', 'true');
    await expect(sugestao(page)).toHaveText('Sugerido pelo nome: pata');

    await grade(page).getByRole('radio', { name: 'livro' }).click();
    await expect(sugestao(page)).toHaveText('Ícone escolhido: livro');
    await nome(page).fill('Pet shop');
    await expect(grade(page).getByRole('radio', { name: 'livro' })).toHaveAttribute('aria-checked', 'true');
    await expect(grade(page).getByRole('radio', { name: 'pata' })).toHaveAttribute('aria-checked', 'false');

    // Nome apagado: volta a sugerir.
    await nome(page).fill('');
    await expect(grade(page).locator('[aria-checked="true"]')).toHaveCount(0);
    await nome(page).fill('Pet');
    await expect(grade(page).getByRole('radio', { name: 'pata' })).toHaveAttribute('aria-checked', 'true');
  });

  test('CAT-09: "Criar" cria a categoria, ela entra na lista e aparece "Categoria Pet criada com o ícone de pata."', async ({ page }) => {
    await abrir(page);
    await nome(page).fill('Pet');
    await page.getByRole('button', { name: 'Criar' }).click();

    await expect(page.getByRole('status')).toHaveText('Categoria Pet criada com o ícone de pata.');
    await expect(linha(page, 'Pet')).toBeVisible();
    await expect(linha(page, 'Pet').locator('[data-icone="pata"]')).toBeVisible();
    // O ícone agora é da Pet: fica desabilitado para a próxima.
    await expect(grade(page).locator('[data-icone="pata"]')).toHaveAccessibleName('Usado por Pet');
    await expect(grade(page).locator('[data-icone="pata"]')).toBeDisabled();
    await expect(nome(page)).toHaveValue('');
  });

  test('CAT-10: "Criar" sem ícone escolhido não cria e mostra "Escolha um ícone para criar a categoria."', async ({ page }) => {
    await abrir(page);
    await nome(page).fill('Xyzw');
    await expect(sugestao(page)).toHaveText('Nenhuma sugestão para esse nome. Escolha um ícone abaixo.');
    await page.getByRole('button', { name: 'Criar' }).click();
    await expect(sugestao(page)).toHaveText('Escolha um ícone para criar a categoria.');
    await page.reload();
    await expect(linha(page, 'Xyzw')).toHaveCount(0);
  });

  test('CAT-11: "Criar" com o nome vazio não cria e mostra "Digite o nome da categoria."', async ({ page }) => {
    await abrir(page);
    await grade(page).getByRole('radio', { name: 'livro' }).click();
    await page.getByRole('button', { name: 'Criar' }).click();
    await expect(sugestao(page)).toHaveText('Digite o nome da categoria.');
    await expect(page.locator('li.mm-crow')).toHaveCount(7);
  });

  test('CAT-12: "Criar" com o nome de uma categoria ativa não cria e mostra "Já existe uma categoria chamada Mercado."', async ({ page }) => {
    await abrir(page);
    await nome(page).fill('mercado');
    await grade(page).getByRole('radio', { name: 'livro' }).click();
    await page.getByRole('button', { name: 'Criar' }).click();
    await expect(sugestao(page)).toHaveText('Já existe uma categoria chamada Mercado.');
    await page.reload();
    await expect(page.locator('li.mm-crow')).toHaveCount(7);
  });

  test('CAT-12: digitar o nome de uma categoria ativa, sem escolher ícone, e "Criar" mostra "Já existe uma categoria chamada Transporte."', async ({ page }) => {
    await abrir(page);
    await nome(page).fill('Transporte');
    // O ícone casado (carro) é da própria Transporte: nada fica selecionado.
    await expect(grade(page).getByRole('radio', { checked: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Criar' }).click();
    await expect(sugestao(page)).toHaveText('Já existe uma categoria chamada Transporte.');
    await page.reload();
    await expect(page.locator('li.mm-crow')).toHaveCount(7);
  });

  test('CAT-13: com 24 categorias ativas, "Criar" fica desabilitado e aparece a mensagem do limite', async ({ page }) => {
    // O seed tem 7 categorias ativas; completa as 24 com os ícones livres.
    await comBancoTeste(async (sql) => {
      const usados = (await sql<{ icone: string }[]>`select icone from categoria where removido_em is null`).map((l) => l.icone);
      const livres = ICONES.map((i) => i.chave).filter((c) => !usados.includes(c));
      for (const [i, icone] of livres.entries()) {
        await sql`insert into categoria (nome, icone) values (${`Extra ${i + 1}`}, ${icone})`;
      }
    });
    await abrir(page);
    await expect(page.locator('li.mm-crow')).toHaveCount(24);
    await expect(page.getByRole('button', { name: 'Criar' })).toBeDisabled();
    await expect(sugestao(page)).toHaveText('Limite de 24 categorias atingido. Remova uma categoria para liberar um ícone.');
  });

  test('EDGE-02: uma categoria sem lançamento na competência mostra "nenhum lançamento ainda" e a barra vazia', async ({ page }) => {
    await abrir(page);
    const assinaturas = linha(page, 'Assinaturas');
    await expect(assinaturas).toContainText('nenhum lançamento ainda');
    const barra = assinaturas.getByRole('img', { name: 'Parte de cada pessoa em Assinaturas' });
    await expect(barra).toBeVisible();
    const larguras = await barra.locator('span').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
    expect(larguras).toEqual([0, 0]);
  });

  test('CAT-17: a categoria que ganhou ícone na migração mostra "Revise o ícone" até alguém salvar um ícone para ela', async ({ page }) => {
    await abrir(page);
    await expect(linha(page, 'Supermercado')).toContainText('Revise o ícone');
    await expect(linha(page, 'Mercado')).not.toContainText('Revise o ícone');

    await linha(page, 'Supermercado').getByRole('button', { name: 'Editar Supermercado' }).click();
    const edicao = page.getByRole('form', { name: 'Editar Supermercado' });
    await edicao.getByRole('radio', { name: 'sacola' }).click();
    await edicao.getByRole('button', { name: 'Salvar' }).click();

    await expect(linha(page, 'Supermercado').locator('.mm-ic--lg[data-icone="sacola"]')).toBeVisible({ timeout: 15_000 });
    await expect(linha(page, 'Supermercado')).not.toContainText('Revise o ícone');
  });
});
