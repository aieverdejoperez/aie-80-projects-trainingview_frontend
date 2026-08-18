import { expect, test } from '@playwright/test';

test.describe('Backoffice real auth smoke', () => {
  test.skip(process.env.NEXT_PUBLIC_MOCK_API === 'true', 'Requires real backend auth');
  test.skip(
    !process.env.NEXT_PUBLIC_API_BASE_URL,
    'Requires NEXT_PUBLIC_API_BASE_URL pointing to BackofficeApi',
  );

  test.use({
    baseURL: process.env.BACKOFFICE_E2E_BASE_URL ?? 'http://localhost:3200',
  });

  const accounts = [
    {
      email: 'super.admin@trainingview.test',
      role: 'super_admin',
    },
    {
      email: 'platform.admin@trainingview.test',
      role: 'platform_admin',
    },
    {
      email: 'compliance@trainingview.test',
      role: 'compliance',
    },
  ] as const;

  for (const account of accounts) {
    test(`login real backend · ${account.role}`, async ({ page }) => {
      await page.context().clearCookies();
      await page.goto('/admin/login');

      await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').waitFor({
        state: 'visible',
        timeout: 10_000,
      });

      await page.getByLabel(/Email/i).fill(account.email);
      await page.getByLabel(/Password/i).fill('Test1234!');
      await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();

      await expect(page).toHaveURL('/admin/dashboard', { timeout: 15_000 });
      await expect(
        page.getByRole('complementary', { name: 'Navegación backoffice' }),
      ).toBeVisible();
      await expect(page.getByRole('button', { name: 'Cerrar sesión admin' })).toBeVisible();
      await expect(page.locator('header')).toContainText(account.email);
    });
  }
});
