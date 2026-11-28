import { expect, test } from '../fixtures/auth';

// Enviar fatura (captures/enviar-fatura-claro.png). Nenhum teste aqui envia
// de fato: só a escolha do arquivo.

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
});
