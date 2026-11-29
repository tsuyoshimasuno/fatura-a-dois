import { expect, test } from '../fixtures/auth';
import { planilhaItau } from '../seed/planilha-itau';
import { semear } from '../seed/seed';

// Enviar fatura (captures/enviar-fatura-claro.png). Só ENV-05 envia de fato,
// uma planilha no layout do Itaú montada no teste, sobre o seed.

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

test.describe('Enviar fatura', () => {
  test('ENV-03: escolher uma planilha .xlsx mostra o nome dela na área de envio', async ({ page }) => {
    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/upload');
    await page.getByLabel('Planilha da fatura (.xlsx)').setInputFiles({
      name: 'fatura-itau-nov-2026.xlsx',
      mimeType: XLSX,
      buffer: Buffer.from('PK'),
    });
    await expect(page.locator('[data-drop]')).toContainText('fatura-itau-nov-2026.xlsx');
    await expect(page.locator('[data-drop]')).toContainText('Arraste outra planilha para trocar');
  });

  test('ENV-03: soltar uma planilha .xlsx na área mostra o nome dela', async ({ page }) => {
    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/upload');
    const transferencia = await page.evaluateHandle(() => {
      const dt = new DataTransfer();
      dt.items.add(new File(['PK'], 'fatura-dezembro.xlsx'));
      return dt;
    });
    await page.locator('[data-drop]').dispatchEvent('drop', { dataTransfer: transferencia });
    await expect(page.locator('[data-arquivo]')).toHaveText('fatura-dezembro.xlsx');
  });

  test('ENV-04: soltar um arquivo que não é .xlsx é recusado com "Envie a planilha .xlsx exportada do Itaú."', async ({ page }) => {
    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/upload');
    const transferencia = await page.evaluateHandle(() => {
      const dt = new DataTransfer();
      dt.items.add(new File(['a;b'], 'fatura.csv', { type: 'text/csv' }));
      return dt;
    });
    await page.locator('[data-drop]').dispatchEvent('drop', { dataTransfer: transferencia });
    await expect(page.locator('form.mm-envio').getByRole('alert')).toHaveText('Envie a planilha .xlsx exportada do Itaú.');
    await expect(page.locator('[data-arquivo]')).toHaveCount(0);
    await expect(page.locator('[data-drop]')).not.toContainText('fatura.csv');
  });

  test('ENV-04: escolher um arquivo que não é .xlsx também é recusado', async ({ page }) => {
    await page.setViewportSize({ width: 1080, height: 800 });
    await page.goto('/upload');
    await page.getByLabel('Planilha da fatura (.xlsx)').setInputFiles({
      name: 'extrato.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF'),
    });
    await expect(page.locator('form.mm-envio').getByRole('alert')).toHaveText('Envie a planilha .xlsx exportada do Itaú.');
    await expect(page.locator('[data-arquivo]')).toHaveCount(0);
  });

  test('ENV-05: enviar uma planilha do Itaú importa os lançamentos com a mensagem de hoje', async ({ page }) => {
    const { ano, mes } = await semear({ realinharSenha: false });
    try {
      const data = (dia: number) => `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${ano}`;
      const cartao = { nomeTitular: 'TSUYOSHI TESTE', tipoCartao: 'Mastercard Adicional', numeroMascarado: 'XXXX.XXXX.XXXX.9090' };
      await page.setViewportSize({ width: 1080, height: 800 });
      await page.goto('/upload');
      await page.getByLabel('Planilha da fatura (.xlsx)').setInputFiles({
        name: 'fatura-itau-env05.xlsx',
        mimeType: XLSX,
        buffer: planilhaItau([
          { data: data(3), estabelecimento: 'Padaria Env Cinco', valorCentavos: 2350, ...cartao },
          { data: data(4), estabelecimento: 'Livraria Env Cinco', parcelamento: 'Parcela 1 de 3', valorCentavos: 9000, ...cartao },
        ]),
      });
      await page.getByRole('button', { name: 'Enviar fatura', exact: true }).click();

      await expect(page.locator('form.mm-envio').getByRole('status')).toHaveText(
        `2 novos, 0 atualizados, 0 removidos para a competência ${mes}/${ano}.`,
        { timeout: 30_000 },
      );
      await page.getByRole('link', { name: /^Ver gastos de / }).click();
      await expect(page.locator('li[data-lancamento="Padaria Env Cinco"]')).toContainText('R$ 23,50');
      await expect(page.locator('li[data-lancamento="Livraria Env Cinco"]')).toContainText('1/3');
      // O cartão novo entra como pendente de mapeamento.
      await expect(page.locator('li[data-lancamento="Padaria Env Cinco"]')).toContainText('cartão final 9090 ainda sem dono');
    } finally {
      await semear({ realinharSenha: false });
    }
  });

  test('AD-017: a 528x394, rolando a página, "Enviar fatura" aparece inteiro acima da barra de abas, com a área de envio à vista', async ({ page }) => {
    await page.setViewportSize({ width: 528, height: 394 });
    await page.goto('/upload');
    const enviar = page.locator('form.mm-envio').getByRole('button', { name: 'Enviar fatura' });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const botao = (await enviar.boundingBox())!;
    const abas = (await page.getByRole('navigation', { name: 'Navegação', exact: true }).boundingBox())!;
    const cabecalho = (await page.getByRole('banner').boundingBox())!;
    const area = (await page.locator('[data-drop]').boundingBox())!;
    expect(botao.y + botao.height).toBeLessThanOrEqual(abas.y);
    expect(botao.y).toBeGreaterThanOrEqual(cabecalho.y + cabecalho.height);
    // A área de envio continua à vista acima do botão.
    expect(area.y + area.height).toBeGreaterThan(cabecalho.y + cabecalho.height);
  });
});
