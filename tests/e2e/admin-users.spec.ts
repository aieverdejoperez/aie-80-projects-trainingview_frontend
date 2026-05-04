import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-06 · Users management (R025.C02).
// Cubre: render 200 users · search · filter · drawer · paginación · destructive modals.

const ADMIN_PWD = 'Test1234!';

async function loginAdmin(page: Page) {
  await page.goto('/admin/login');
  await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').waitFor({
    state: 'visible',
    timeout: 10000,
  });
  await page.getByLabel(/Email/i).fill('platform.admin@trainingview.test');
  await page.getByLabel(/Password/i).fill(ADMIN_PWD);
  await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();
  await expect(page).toHaveURL(/\/admin\/login\/2fa/);
  const cells = page.locator('[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input');
  for (let i = 0; i < 6; i++) await cells.nth(i).fill('123456'[i] ?? '');
  await expect(page).toHaveURL('/admin/dashboard', { timeout: 5000 });
}

test.describe('R025 · EJ-06 Users management', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/users');
    await page
      .locator('[data-component-id="CMP-R025.C02-UsersTable"]')
      .waitFor({ timeout: 5000 });
  });

  test('render · 200 users dataset · 50 rows visibles · pagination + filter bar', async ({
    page,
  }) => {
    const rows = page.locator(
      '[data-component-id^="CMP-R025.C02-UsersTable-Row-"]',
    );
    await expect(rows).toHaveCount(50);

    await expect(
      page.locator('[data-component-id="CMP-R025.C02-FilterBar"]'),
    ).toContainText('200 usuarios');

    await expect(
      page.locator('[data-component-id="CMP-R025.C02-Pagination"]'),
    ).toBeVisible();
  });

  test('search debounce · "marta" filtra a subset', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C02-FilterBar-Search"]')
      .fill('marta');

    // Espera debounce 300ms + fetch
    await expect(
      page.locator('[data-component-id="CMP-R025.C02-FilterBar"]'),
    ).toContainText(/^.*[1-9]\d?\s+usuarios.*$/, { timeout: 2000 });

    // Verificar que el total bajó respecto a 200
    const total = await page
      .locator('[data-component-id="CMP-R025.C02-FilterBar"]')
      .textContent();
    const match = total?.match(/(\d+)\s+usuarios/);
    expect(Number(match?.[1])).toBeLessThan(200);
    expect(Number(match?.[1])).toBeGreaterThan(0);
  });

  test('drawer · click email row abre detalle con 4 tabs', async ({ page }) => {
    const firstRowEmailBtn = page
      .locator('[data-component-id^="CMP-R025.C02-UsersTable-Row-"]')
      .first()
      .getByRole('button')
      .first();
    await firstRowEmailBtn.click();

    const drawer = page.locator('[data-component-id="CMP-R025.C02-UserDrawer"]');
    await expect(drawer).toBeVisible();

    const tabs = page.locator('[data-component-id^="CMP-R025.C02-UserDrawer-Tab-"]');
    await expect(tabs).toHaveCount(4);

    // Click tab Audit
    await page.locator('[data-component-id="CMP-R025.C02-UserDrawer-Tab-audit"]').click();
    await expect(drawer).toContainText(/audit/i);

    // Cerrar
    await page.getByRole('button', { name: 'Cerrar drawer' }).click();
    await expect(drawer).toBeHidden();
  });

  test('bulk select · checkbox header marca todas + toolbar muestra contador', async ({
    page,
  }) => {
    await page
      .locator('[data-component-id="CMP-R025.C02-UsersTable-SelectAll"]')
      .check();

    const toolbar = page.locator('[data-component-id="CMP-R025.C02-BulkToolbar"]');
    await expect(toolbar).toBeVisible();
    await expect(toolbar).toContainText(/\d+\s+usuarios/);
  });

  test('row action · suspender abre destructive modal con confirmWord SUSPENDER', async ({
    page,
  }) => {
    await page
      .locator('[data-component-id="CMP-R025.C02-RowAction-Suspend"]')
      .first()
      .click();

    const modal = page.locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal"]');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText(/Suspender/);

    const confirmBtn = page.locator(
      '[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Confirm"]',
    );
    await expect(confirmBtn).toBeDisabled();

    // Llenar palabra incorrecta
    await page
      .locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Input"]')
      .fill('OTHER');
    await page
      .locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Checkbox"]')
      .check();
    await expect(confirmBtn).toBeDisabled();

    // Llenar palabra correcta
    await page
      .locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Input"]')
      .fill('SUSPENDER');
    await expect(confirmBtn).toBeEnabled();
  });

  test('row action · impersonate abre confirm modal con motivo', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C02-RowAction-Impersonate"]')
      .first()
      .click();

    const modal = page.locator('[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal"]');
    await expect(modal).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Reason"]'),
    ).toBeVisible();
  });

  test('pagination · siguiente carga next batch', async ({ page }) => {
    const nextBtn = page.locator(
      '[data-component-id="CMP-R025.C02-Pagination-Next"]',
    );
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();
    // El total se mantiene 200, pero el "Mostrando X-Y" cambia.
    await expect(
      page.locator('[data-component-id="CMP-R025.C02-Pagination"]'),
    ).toContainText(/Mostrando \d/);
  });
});
