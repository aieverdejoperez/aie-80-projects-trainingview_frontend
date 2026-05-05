import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-12 · Notifications (R025.C12) + Billing (R025.C13).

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

test.describe('R025 · EJ-12 Notifications (R025.C12)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/notifications');
    await page.locator('[data-component-id="CMP-R025.C12-Metrics"]').waitFor({ timeout: 5000 });
  });

  test('render · 5 event types + tabs + métricas', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C12-Tabs"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C12-EventItem-"]'),
    ).toHaveCount(5);
    await expect(page.locator('[data-component-id="CMP-R025.C12-EventDetail"]')).toBeVisible();
  });

  test('switch event · template tabs aparecen', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C12-EventItem-siku.weekly.summary"]')
      .click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C12-TemplateTabs"]'),
    ).toBeVisible();
    // siku.weekly.summary tiene 2 templates A/B
    await expect(
      page.locator('[data-component-id^="CMP-R025.C12-TemplateTab-"]'),
    ).toHaveCount(2);
  });

  test('edit template body · save activa', async ({ page }) => {
    const textarea = page.locator('[data-component-id="CMP-R025.C12-BodyTextarea"]');
    await textarea.click();
    await textarea.fill('Hola {{user.first_name}}, edición test desde E2E.');

    await expect(
      page.locator('[data-component-id="CMP-R025.C12-SaveTemplateBtn"]'),
    ).toBeVisible();

    await page.locator('[data-component-id="CMP-R025.C12-SaveTemplateBtn"]').click();
    // Save dispara reload → editing volverá a null
    await expect(
      page.locator('[data-component-id="CMP-R025.C12-SaveTemplateBtn"]'),
    ).not.toBeVisible({ timeout: 3000 });
  });

  test('switch tab broadcasts · 3 broadcasts visibles', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C12-Tab-broadcasts"]').click();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C12-Broadcast-"]'),
    ).toHaveCount(3);
  });

  test('broadcast >100K destinatarios · 4-eyes badge visible', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C12-Tab-broadcasts"]').click();
    // bc-002 = mantenimiento all_users (187K) → 4-eyes
    await expect(
      page.locator('[data-component-id="CMP-R025.C12-Broadcast-bc-002"]'),
    ).toContainText(/4-EYES/);
  });
});

test.describe('R025 · EJ-12 Billing (R025.C13)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/billing');
    await page.locator('[data-component-id="CMP-R025.C13-Metrics"]').waitFor({ timeout: 5000 });
  });

  test('render · métricas MRR/ARR + sparkline + 12 subs + 4 refunds', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C13-Metrics"]')).toBeVisible();
    await expect(page.locator('[data-component-id="CMP-R025.C13-MrrChart"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C13-SubRow-"]'),
    ).toHaveCount(12);
    await expect(
      page.locator('[data-component-id^="CMP-R025.C13-RefundItem-"]'),
    ).toHaveCount(4);
  });

  test('filter subs status=active · subset', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C13-StatusFilter"]')
      .selectOption('active');
    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C13-SubRow-"]').count(),
      )
      .toBeLessThan(12);
  });

  test('refund <€100 · approve quick (rf-001)', async ({ page }) => {
    const refund = page.locator('[data-component-id="CMP-R025.C13-RefundItem-rf-001"]');
    await expect(refund).toBeVisible();
    // rf-001 = €9.99 → no maker-checker
    await page.locator('[data-component-id="CMP-R025.C13-ApproveBtn-rf-001"]').click();
    // Item debe desaparecer (status cambió a approved → fuera del filtro pending)
    await expect(refund).not.toBeVisible({ timeout: 3000 });
  });

  test('refund >€100 · maker-checker modal', async ({ page }) => {
    // rf-002 = €249 → maker-checker
    await page.locator('[data-component-id="CMP-R025.C13-ApproveBtn-rf-002"]').click();
    // Modal maker-checker abre
    const modal = page.locator('[role="dialog"]').filter({ hasText: /4-eyes|maker-checker|Refund €249/i });
    await expect(modal.first()).toBeVisible({ timeout: 3000 });
  });

  test('Stripe Connect · 4 orgs + KYB badges', async ({ page }) => {
    await expect(
      page.locator('[data-component-id^="CMP-R025.C13-ConnectItem-"]'),
    ).toHaveCount(4);
    // org-002 (Run Club Salou) charges_enabled=false
    await expect(
      page.locator('[data-component-id="CMP-R025.C13-ConnectItem-org-002"]'),
    ).toContainText(/Charges ✗/);
  });
});
