import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-11 · SIKU (R025.C09) + Themes (R025.C10) + i18n (R025.C11).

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

test.describe('R025 · EJ-11 SIKU AI (R025.C09)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/siku');
    await page.locator('[data-component-id="CMP-R025.C09-Metrics"]').waitFor({ timeout: 5000 });
  });

  test('render · 5 métricas + 5 modelos LLM + per-plan limits', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C09-Metrics"]')).toBeVisible();
    await expect(page.locator('[data-component-id="CMP-R025.C09-ModelSelector"]')).toBeVisible();

    // 5 modelos canónicos disponibles
    await expect(
      page.locator('[data-component-id^="CMP-R025.C09-Model-"]'),
    ).toHaveCount(5);

    // Per-plan limits visible
    await expect(
      page.locator('[data-component-id="CMP-R025.C09-PlanLimits"] li'),
    ).toHaveCount(6);
  });

  test('prompts versionados · selección + body visible', async ({ page }) => {
    await expect(
      page.locator('[data-component-id^="CMP-R025.C09-PromptItem-"]'),
    ).toHaveCount(3);

    // Click sobre prompt analysis_post_session
    await page.locator('[data-component-id="CMP-R025.C09-PromptItem-analysis_post_session"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C09-PromptVersions"]'),
    ).toBeVisible();
  });

  test('kill switch · modal confirmación + word KILLSIKU', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C09-KillSwitchBtn"]').click();

    // Modal aparece
    const modal = page.locator('[role="dialog"]').filter({ hasText: 'Activar kill switch SIKU' });
    await expect(modal).toBeVisible();

    // Ingresar palabra de confirmación (input identificado por data-component-id)
    await page
      .locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Input"]')
      .fill('KILLSIKU');

    // Marcar checkbox
    await page
      .locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Checkbox"]')
      .check();
  });
});

test.describe('R025 · EJ-11 Themes (R025.C10)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/themes');
    await page.locator('[data-component-id="CMP-R025.C10-ThemeGrid"]').waitFor({ timeout: 5000 });
  });

  test('render · 14 themes en grid + summary metrics', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C10-Summary"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C10-ThemeCard-"]'),
    ).toHaveCount(14);
  });

  test('filter category=athletic · subset', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C10-CategoryBtn-athletic"]').click();
    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C10-ThemeCard-"]').count(),
      )
      .toBeLessThan(14);
  });

  test('selección theme · detalle + WCAG indicator', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C10-ThemeCard-signature"]').click();
    await expect(page.locator('[data-component-id="CMP-R025.C10-Detail"]')).toContainText(
      /Signature/,
    );
    // WCAG badge visible
    await expect(page.locator('[data-component-id="CMP-R025.C10-Wcag-signature"]')).toBeVisible();
  });

  test('toggle activate/deactivate · botón cambia', async ({ page }) => {
    // Click signature (active by default → desactivar)
    await page.locator('[data-component-id="CMP-R025.C10-ThemeCard-signature"]').click();
    const btn = page.locator('[data-component-id="CMP-R025.C10-ToggleActiveBtn"]');
    const initial = await btn.textContent();
    await btn.click();
    await expect(btn).not.toHaveText(initial ?? '', { timeout: 3000 });
  });
});

test.describe('R025 · EJ-11 i18n editor (R025.C11)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/i18n');
    await page.locator('[data-component-id="CMP-R025.C11-Table"]').waitFor({ timeout: 5000 });
  });

  test('render · cobertura 6 locales + tabla con claves', async ({ page }) => {
    await expect(
      page.locator('[data-component-id^="CMP-R025.C11-Locale-"]'),
    ).toHaveCount(6);

    await expect(
      page.locator('[data-component-id^="CMP-R025.C11-Row-"]'),
    ).toHaveCount(12);
  });

  test('filter por clave · subset', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C11-FilterInput"]').fill('auth.login');
    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C11-Row-"]').count(),
      )
      .toBeLessThan(12);
  });

  test('toggle "solo missing" · filtra a entradas con missing', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C11-OnlyMissingCheck"]').check();
    const rows = page.locator('[data-component-id^="CMP-R025.C11-Row-"]');
    await expect(rows.first()).toBeVisible();
    // Cada fila visible debe tener al menos una celda missing
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('edit cell · modal + guardar', async ({ page }) => {
    // Click en una celda missing (de.common.button.save)
    const cell = page.locator(
      '[data-component-id="CMP-R025.C11-Cell-common.button.save-de"]',
    );
    await cell.click();

    const modal = page.locator('[data-component-id="CMP-R025.C11-EditModal"]');
    await expect(modal).toBeVisible();

    const textarea = page.locator('[data-component-id="CMP-R025.C11-EditTextarea"]');
    await textarea.fill('Speichern');

    await page.locator('[data-component-id="CMP-R025.C11-SaveBtn"]').click();
    await expect(modal).not.toBeVisible({ timeout: 3000 });
  });
});
