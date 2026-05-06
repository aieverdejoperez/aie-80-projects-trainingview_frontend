import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-09 · Audit log (R025.C05) + Security panel (R025.C06).
// Cubre: audit visor + filtros + export · security 10 tabs · breaches timeline · DSR list · retention table.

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

test.describe('R025 · EJ-09 Audit log (R025.C05)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/audit');
    await page
      .locator('[data-component-id="CMP-R025.C05-AuditLogTable"]')
      .waitFor({ timeout: 5000 });
  });

  test('render · 100 audit entries + filter bar + pagination', async ({ page }) => {
    await expect(
      page.locator('[data-component-id^="CMP-R025.C05-AuditRow-"]'),
    ).toHaveCount(100);
    await expect(
      page.locator('[data-component-id="CMP-R025.C05-FilterBar"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C05-Pagination"]'),
    ).toBeVisible();
  });

  test('filter severity=CRITICAL · subset', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C05-FilterSeverity"]')
      .selectOption('CRITICAL');

    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C05-AuditRow-"]').count(),
      )
      .toBeLessThan(100);
  });

  test('export CSV button enabled', async ({ page }) => {
    const btn = page.locator('[data-component-id="CMP-R025.C05-ExportCsv"]');
    await expect(btn).toBeEnabled();
  });
});

test.describe('R025 · EJ-09 Security panel (R025.C06)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/security');
    await page
      .locator('[data-component-id="CMP-R025.C06-TabsList"]')
      .waitFor({ timeout: 5000 });
  });

  test('render · 10 tabs · dashboard activo por defecto con KPIs', async ({ page }) => {
    const tabs = page.locator('[data-component-id^="CMP-R025.C06-Tab-"]');
    await expect(tabs).toHaveCount(10);
    await expect(
      page.locator('[data-component-id="CMP-R025.C06-DashboardTab"]'),
    ).toBeVisible();
  });

  test('switch a breaches tab · timeline 5 stages render', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C06-Tab-breaches"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C06-BreachesList"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C06-BreachTimeline"]'),
    ).toHaveCount(2);
  });

  test('switch a DSR tab · 5 requests con SLA badges', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C06-Tab-dsr"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C06-DsrList"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C06-DsrList"] li'),
    ).toHaveCount(5);
  });

  test('switch a retention tab · tabla 5 categorías', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C06-Tab-retention"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C06-RetentionTable"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C06-RetentionTable"] tbody tr'),
    ).toHaveCount(5);
  });

  test('switch a rate-limits tab · tabla 6 endpoints', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C06-Tab-rate-limits"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C06-RateLimitsTable"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C06-RateLimitsTable"] tbody tr'),
    ).toHaveCount(6);
  });
});
