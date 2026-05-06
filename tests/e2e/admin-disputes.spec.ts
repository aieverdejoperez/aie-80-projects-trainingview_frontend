import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-08 · Disputes (R025.C04).
// Cubre: render list 12 + filtros · detalle con timeline + evidence · resolve <500€ vs >500€ maker-checker · escalate.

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

test.describe('R025 · EJ-08 Disputes', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/disputes');
    await page
      .locator('[data-component-id="CMP-R025.C04-DisputesList"]')
      .waitFor({ timeout: 5000 });
  });

  test('render · 12 disputas con timeline + evidence + actions', async ({ page }) => {
    const items = page.locator('[data-component-id^="CMP-R025.C04-DisputeItem-"]');
    await expect(items).toHaveCount(12);

    await expect(
      page.locator('[data-component-id="CMP-R025.C04-DisputeDetail"]'),
    ).toBeVisible({ timeout: 5000 });

    await expect(
      page.locator('[data-component-id="CMP-R025.C04-DisputeTimeline"] li'),
    ).not.toHaveCount(0);
  });

  test('filter status=open · sólo disputas abiertas', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C04-FilterStatus"]')
      .selectOption('open');

    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C04-DisputeItem-"]').count(),
      )
      .toBeLessThan(12);
    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C04-DisputeItem-"]').count(),
      )
      .toBeGreaterThan(0);
  });

  test('resolve <500€ · slider 25% sobre €240 NO dispara maker-checker', async ({ page }) => {
    // Dispute-001 (€240) primer item
    await page
      .locator('[data-component-id="CMP-R025.C04-DisputeItem-dispute-001"]')
      .click();

    await page
      .locator('[data-component-id="CMP-R025.C04-Action-Resolve"]')
      .waitFor({ timeout: 3000 });
    await page.locator('[data-component-id="CMP-R025.C04-Action-Resolve"]').click();

    const modal = page.locator('[data-component-id="CMP-R025.C04-ResolveModal"]');
    await expect(modal).toBeVisible();

    // Slider default 0 · sub-€500 sin maker-checker
    const slider = page.locator('[data-component-id="CMP-R025.C04-CompensationSlider"]');
    await slider.fill('25');
    await expect(
      page.locator('[data-component-id="CMP-R025.C04-MakerCheckerWarning"]'),
    ).toBeHidden();

    const confirmBtn = page.locator(
      '[data-component-id="CMP-R025.C04-ResolveModal-Confirm"]',
    );
    await expect(confirmBtn).toContainText('Aplicar resolución');
  });

  test('resolve >500€ · slider 75% sobre €1850 dispara maker-checker warning + botón cambia label', async ({
    page,
  }) => {
    // Dispute-012 (€1850)
    await page
      .locator('[data-component-id="CMP-R025.C04-DisputeItem-dispute-012"]')
      .click();

    await page
      .locator('[data-component-id="CMP-R025.C04-Action-Resolve"]')
      .waitFor({ timeout: 3000 });
    await page.locator('[data-component-id="CMP-R025.C04-Action-Resolve"]').click();

    const slider = page.locator('[data-component-id="CMP-R025.C04-CompensationSlider"]');
    await slider.fill('75');

    const warning = page.locator('[data-component-id="CMP-R025.C04-MakerCheckerWarning"]');
    await expect(warning).toBeVisible();

    const confirmBtn = page.locator(
      '[data-component-id="CMP-R025.C04-ResolveModal-Confirm"]',
    );
    await expect(confirmBtn).toContainText(/Lanzar pending approval/);
  });

  test('resolve · motivo <20 chars mantiene confirm disabled', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C04-DisputeItem-dispute-001"]')
      .click();
    await page
      .locator('[data-component-id="CMP-R025.C04-Action-Resolve"]')
      .waitFor({ timeout: 3000 });
    await page.locator('[data-component-id="CMP-R025.C04-Action-Resolve"]').click();

    const reason = page.locator('[data-component-id="CMP-R025.C04-ResolveModal-Reason"]');
    await reason.fill('Solo 5 chars');

    await expect(
      page.locator('[data-component-id="CMP-R025.C04-ResolveModal-Confirm"]'),
    ).toBeDisabled();
  });

  test('escalate · maker-checker modal con motivo ≥20 chars', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C04-DisputeItem-dispute-001"]')
      .click();
    await page
      .locator('[data-component-id="CMP-R025.C04-Action-Escalate"]')
      .waitFor({ timeout: 3000 });
    await page.locator('[data-component-id="CMP-R025.C04-Action-Escalate"]').click();

    const modal = page.locator('[data-component-id="CMP-R025-NAV-MakerCheckerModal"]');
    await expect(modal).toBeVisible();

    const confirmBtn = page.locator(
      '[data-component-id="CMP-R025-NAV-MakerCheckerModal-Confirm"]',
    );
    await expect(confirmBtn).toBeDisabled();

    await page
      .locator('[data-component-id="CMP-R025-NAV-MakerCheckerModal-Reason"]')
      .fill('Caso con indicios de fraude reiterado · escalar a Director Comercial inmediato');
    await expect(confirmBtn).toBeEnabled();
  });
});
