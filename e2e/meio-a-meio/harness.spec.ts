import { expect, test } from '../fixtures/auth';

// Sanidade do harness e2e: entra com a conta de teste pela tela de login e
// chega no app autenticado, servido contra o projeto Supabase de teste.
test('harness entra com a conta de teste e vê o app', async ({ page }) => {
  await page.goto('/');
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.getByText('Fatura a Dois').filter({ visible: true }).first()).toBeVisible();
});
