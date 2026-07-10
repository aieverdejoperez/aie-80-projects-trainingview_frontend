import { type Page, expect, test } from '@playwright/test';

const ADMIN_PASSWORD = 'Test1234!';
const PLATFORM_ADMIN_EMAIL = 'platform.admin@trainingview.test';
const SUPER_ADMIN_EMAIL = 'super.admin@trainingview.test';
const TARGET_ROLE = 'platform_admin';

test.describe('Backoffice real permissions smoke', () => {
  test.skip(process.env.NEXT_PUBLIC_MOCK_API === 'true', 'Requires real backend auth');
  test.skip(
    !process.env.NEXT_PUBLIC_API_BASE_URL,
    'Requires NEXT_PUBLIC_API_BASE_URL pointing to BackofficeApi',
  );

  test.use({
    baseURL: process.env.BACKOFFICE_E2E_BASE_URL ?? 'http://localhost:3200',
  });

  test('responds to missing permissions without crashing', async ({ page }) => {
    await page.goto('/admin/login');
    await bootstrapAdminSession(page, SUPER_ADMIN_EMAIL);
    await page.goto('/admin/identity-access');
    await expect(
      page.getByRole('heading', { name: /Cat[aá]logo de roles y permisos/i }),
    ).toBeVisible({ timeout: 20_000 });

    await openRolePermissionsDialog(page, TARGET_ROLE);
    await expect(page.getByRole('heading', { name: /Permisos del rol/i })).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar' }).click();

    await page.context().clearCookies();
    await page.goto('/admin/login');
    await bootstrapAdminSession(page, PLATFORM_ADMIN_EMAIL);
    await page.goto('/admin/users');

    await expect(page.getByText('No se pudieron cargar los usuarios.').first()).toBeVisible();
  });
});

async function bootstrapAdminSession(page: Page, email: string): Promise<void> {
  const result = await page.evaluate(
    async ({ email: loginEmail, password }) => {
      const response = await fetch('/api/admin/session', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail,
          password,
          remember: false,
        }),
      });

      const body = await response.json().catch(() => null);
      return {
        ok: response.ok,
        body,
      };
    },
    { email, password: ADMIN_PASSWORD },
  );

  expect(result.ok, JSON.stringify(result.body)).toBe(true);
  await expect
    .poll(async () => (await page.context().cookies()).some((c) => c.name === 'tv_admin_sid'))
    .toBe(true);
}

async function openRolePermissionsDialog(page: Page, roleCode: string) {
  const row = page.locator('tr', { hasText: roleCode }).first();
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Permisos' }).click();
}
