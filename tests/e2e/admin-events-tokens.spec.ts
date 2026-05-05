import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-15 · Events (R025.C18) + Tokens + Marketplace (R025.C19).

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

test.describe('R025 · EJ-15 Events (R025.C18)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/events');
    await page.locator('[data-component-id="CMP-R025.C18-Queue"]').waitFor({ timeout: 5000 });
  });

  test('render · 5 eventos pending + métricas + detail', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C18-Metrics"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C18-EventItem-"]'),
    ).toHaveCount(5);
    await expect(page.locator('[data-component-id="CMP-R025.C18-EventDetail"]')).toBeVisible();
    await expect(page.locator('[data-component-id="CMP-R025.C18-EventFacts"]')).toBeVisible();
  });

  test('high risk event · alert visible (evt-001 trail Ibiza)', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C18-EventItem-evt-001"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C18-RiskAlert"]'),
    ).toBeVisible();
  });

  test('KYC pending · alert visible (evt-004 organizer KYC pending)', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C18-EventItem-evt-004"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C18-KycAlert"]'),
    ).toBeVisible();
  });

  test('approve flow · reason ≥20 chars unlocks confirm', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C18-EventItem-evt-003"]').click();
    await page.locator('[data-component-id="CMP-R025.C18-ApproveBtn"]').click();
    const confirm = page.locator('[data-component-id="CMP-R025.C18-ConfirmDecideBtn"]');
    await expect(confirm).toBeDisabled();
    await page
      .locator('[data-component-id="CMP-R025.C18-DecideReasonInput"]')
      .fill('Documentación verificada · seguro RC adjunto · permisos ok · capacity razonable');
    await expect(confirm).toBeEnabled();
    await confirm.click();
    // Tras confirm, evt sale de cola pending → ya no aparece
    await expect(
      page.locator('[data-component-id="CMP-R025.C18-EventItem-evt-003"]'),
    ).not.toBeVisible({ timeout: 3000 });
  });
});

test.describe('R025 · EJ-15 Tokens · Marketplace (R025.C19)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/tokens');
    await page.locator('[data-component-id="CMP-R025.C19-Tabs"]').waitFor({ timeout: 5000 });
  });

  test('render tokens tab · supply + 8 holders + 5 transactions + 2 mints pending', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C19-TokensSupply"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C19-Holder-"]'),
    ).toHaveCount(8);
    await expect(
      page.locator('[data-component-id^="CMP-R025.C19-Tx-"]'),
    ).toHaveCount(5);
    await expect(
      page.locator('[data-component-id^="CMP-R025.C19-MintItem-"]'),
    ).toHaveCount(2);
  });

  test('search tx · filtro por hash', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C19-TxSearch"]').fill('0x9f8e');
    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C19-Tx-"]').count(),
      )
      .toBeLessThan(5);
  });

  test('mint approve · 2-of-2 super_admin', async ({ page }) => {
    const btn = page.locator('[data-component-id="CMP-R025.C19-MintApproveBtn-mint-req-001"]');
    await expect(btn).toBeEnabled();
    await btn.click();
    // Tras 2nd approval (mock pre-pone 1) → fully approved → btn disabled
    await expect(btn).toBeDisabled({ timeout: 3000 });
  });

  test('switch tab marketplace · categorías + 4 productos pending', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C19-Tab-marketplace"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C19-MarketMetrics"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C19-Category-"]'),
    ).toHaveCount(5);
    await expect(
      page.locator('[data-component-id^="CMP-R025.C19-ProductItem-"]'),
    ).toHaveCount(4);
  });

  test('marketplace product approve · reason flow', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C19-Tab-marketplace"]').click();
    await page.locator('[data-component-id="CMP-R025.C19-ProductItem-mp-001"]').click();
    await page.locator('[data-component-id="CMP-R025.C19-ApproveProductBtn"]').click();

    const confirm = page.locator('[data-component-id="CMP-R025.C19-ConfirmProductDecideBtn"]');
    await expect(confirm).toBeDisabled();
    await page
      .locator('[data-component-id="CMP-R025.C19-ProductReasonInput"]')
      .fill('Producto cumple política · descripción suficiente · vendedor con histórico ok');
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C19-ProductItem-mp-001"]'),
    ).not.toBeVisible({ timeout: 3000 });
  });

  test('marketplace product mp-004 · open dispute alert', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C19-Tab-marketplace"]').click();
    await page.locator('[data-component-id="CMP-R025.C19-ProductItem-mp-004"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C19-ProductDetail"]'),
    ).toContainText(/dispute/i);
  });
});
