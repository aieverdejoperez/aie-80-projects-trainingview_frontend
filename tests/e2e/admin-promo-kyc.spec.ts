import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-13 · Coupons (R025.C14) + KYC/KYB (R025.C15).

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

test.describe('R025 · EJ-13 Coupons (R025.C14)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/coupons');
    await page.locator('[data-component-id="CMP-R025.C14-Table"]').waitFor({ timeout: 5000 });
  });

  test('render · 7 codes + métricas + new btn', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C14-Metrics"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C14-Row-"]'),
    ).toHaveCount(7);
    await expect(page.locator('[data-component-id="CMP-R025.C14-NewCodeBtn"]')).toBeVisible();
  });

  test('filter status=paused · subset', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C14-StatusFilter"]')
      .selectOption('paused');
    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C14-Row-"]').count(),
      )
      .toBeLessThan(7);
  });

  test('toggle pause active code · botón cambia a Reactivar', async ({ page }) => {
    const btn = page.locator('[data-component-id="CMP-R025.C14-ToggleBtn-cp-001"]');
    const initial = await btn.textContent();
    await btn.click();
    await expect(btn).not.toHaveText(initial ?? '', { timeout: 3000 });
  });

  test('open create modal · form fields', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C14-NewCodeBtn"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C14-CreateModal"]'),
    ).toBeVisible();
    await expect(page.locator('[data-component-id="CMP-R025.C14-CodeInput"]')).toBeVisible();
    await expect(page.locator('[data-component-id="CMP-R025.C14-TypeSelect"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C14-SubmitCreateBtn"]'),
    ).toBeVisible();
  });

  test('create new code · submit cierra modal', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C14-NewCodeBtn"]').click();
    await page.locator('[data-component-id="CMP-R025.C14-CodeInput"]').fill('TEST_E2E');
    await page.locator('[data-component-id="CMP-R025.C14-SubmitCreateBtn"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C14-CreateModal"]'),
    ).not.toBeVisible({ timeout: 3000 });
  });
});

test.describe('R025 · EJ-13 KYC / KYB (R025.C15)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/kyc');
    await page.locator('[data-component-id="CMP-R025.C15-Metrics"]').waitFor({ timeout: 5000 });
  });

  test('render · 4 sub-colas + métricas + lista profesionales 3 casos', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C15-Metrics"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C15-QueueTab-"]'),
    ).toHaveCount(4);
    await expect(
      page.locator('[data-component-id^="CMP-R025.C15-CaseItem-"]'),
    ).toHaveCount(3);
  });

  test('switch queue=kyb_organization · 2 casos', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C15-QueueTab-kyb_organization"]').click();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C15-CaseItem-"]'),
    ).toHaveCount(2);
  });

  test('SLA breach >72h · color rojo en kyc-003', async ({ page }) => {
    const item = page.locator('[data-component-id="CMP-R025.C15-CaseItem-kyc-003"]');
    await expect(item).toBeVisible();
    await expect(item.locator('[data-sla-state="red"]')).toBeVisible();
  });

  test('select case · scorecard riesgo + extracted data', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C15-CaseItem-kyc-003"]').click();
    await expect(page.locator('[data-component-id="CMP-R025.C15-RiskCard"]')).toBeVisible();
    await expect(page.locator('[data-component-id="CMP-R025.C15-ExtractedData"]')).toBeVisible();
    // High risk flags visibles
    await expect(page.locator('[data-component-id="CMP-R025.C15-RiskCard"]')).toContainText(/PEP/i);
  });

  test('approve flow · reason ≥20 chars unlocks confirm', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C15-CaseItem-kyc-001"]').click();
    await page.locator('[data-component-id="CMP-R025.C15-ApproveBtn"]').click();

    const confirm = page.locator('[data-component-id="CMP-R025.C15-ConfirmDecideBtn"]');
    await expect(confirm).toBeDisabled();

    await page
      .locator('[data-component-id="CMP-R025.C15-DecideReasonInput"]')
      .fill('Documentación KYC verificada · score riesgo bajo · documento válido y nítido');
    await expect(confirm).toBeEnabled();

    await confirm.click();
    // Tras confirm, status cambia → botón approve desaparece
    await expect(
      page.locator('[data-component-id="CMP-R025.C15-ApproveBtn"]'),
    ).not.toBeVisible({ timeout: 3000 });
  });

  test('KYB approve · extra hint Stripe Connect', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C15-QueueTab-kyb_organization"]').click();
    await page.locator('[data-component-id="CMP-R025.C15-CaseItem-kyc-007"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C15-ApproveBtn"]'),
    ).toContainText(/Stripe Connect/);
  });
});
