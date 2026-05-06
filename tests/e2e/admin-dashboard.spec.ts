import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-05 · Dashboard plataforma (R025.C01).
// Cubre: render 8 KPIs + 5 alertas · sparklines SVG · drill-down click · range switch.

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

test.describe('R025 · EJ-05 Dashboard plataforma', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
  });

  test('render · 8 KPI cards + 8 sparklines + 5 alertas + 4 bloques', async ({ page }) => {
    // Esperar a que metrics carguen
    await page.locator('[data-component-id="CMP-R025.C01-KpisGrid"]').waitFor({ timeout: 5000 });

    const kpis = page.locator('[data-component-id="CMP-R025.C01-KpiCard"]');
    await expect(kpis).toHaveCount(8);

    const sparklines = page.locator('[data-component-id="CMP-R025.C01-Sparkline"]');
    await expect(sparklines).toHaveCount(8);

    const alerts = page.locator('[data-component-id="CMP-R025.C01-AlertCard"]');
    await expect(alerts).toHaveCount(5);

    // Bloques
    await expect(
      page.locator('[data-component-id="CMP-R025.C01-TopAdvertisers"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C01-PartnerPipeline"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C01-PayoutAging"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C01-SystemHealth"]'),
    ).toBeVisible();
  });

  test('range switcher · 30d default → 7d cambia aria-pressed', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C01-Toolbar"]').waitFor();
    const btn30 = page.locator('[data-component-id="CMP-R025.C01-RangeBtn-30d"]');
    const btn7 = page.locator('[data-component-id="CMP-R025.C01-RangeBtn-7d"]');
    await expect(btn30).toHaveAttribute('aria-pressed', 'true');
    await btn7.click();
    await expect(btn7).toHaveAttribute('aria-pressed', 'true');
    await expect(btn30).toHaveAttribute('aria-pressed', 'false');
  });

  test('drill-down · click MAU KPI navega a /admin/users', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C01-KpisGrid"]').waitFor();
    // El primer KPI card es MAU con href=/admin/users
    await page
      .locator('[data-component-id="CMP-R025.C01-KpiCard"]')
      .first()
      .click();
    await expect(page).toHaveURL('/admin/users');
  });

  test('alerta CRITICAL · click navega a /admin/security/breaches', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C01-AlertCard"]').first().waitFor();
    // Primera alerta = CRITICAL breach
    await page.locator('[data-component-id="CMP-R025.C01-AlertCard"]').first().click();
    await expect(page).toHaveURL(/\/admin\/security\/breaches/);
  });

  test('export CSV button · habilitado y clickable', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C01-Toolbar"]').waitFor();
    const exportBtn = page.locator('[data-component-id="CMP-R025.C01-ExportCsvBtn"]');
    await expect(exportBtn).toBeEnabled();
    // No verificamos download (Playwright requiere download event listener específico),
    // sólo que no crashee al click.
    const downloadPromise = page.waitForEvent('download', { timeout: 3000 }).catch(() => null);
    await exportBtn.click();
    const download = await downloadPromise;
    if (download) {
      expect(download.suggestedFilename()).toMatch(/^tv-admin-dashboard-30d-/);
    }
  });
});
