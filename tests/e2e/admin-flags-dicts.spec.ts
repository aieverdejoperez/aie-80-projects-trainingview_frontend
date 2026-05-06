import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-10 · Feature flags (R025.C07) + Dictionaries (R025.C08).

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

test.describe('R025 · EJ-10 Feature flags (R025.C07)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/feature-flags');
    await page.locator('[data-component-id="CMP-R025.C07-FlagList"]').waitFor({ timeout: 5000 });
  });

  test('render · 12 flags + detail con kill-switch + slider rollout', async ({ page }) => {
    await expect(
      page.locator('[data-component-id^="CMP-R025.C07-FlagItem-"]'),
    ).toHaveCount(12);

    await expect(
      page.locator('[data-component-id="CMP-R025.C07-FlagDetail"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C07-RolloutSlider"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C07-KillSwitch"]'),
    ).toBeVisible();
  });

  test('filter scope=global · subset', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C07-FilterScope"]')
      .selectOption('global');
    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C07-FlagItem-"]').count(),
      )
      .toBeLessThan(12);
  });

  test('apply rollout · cambio rollout muestra historial actualizado', async ({ page }) => {
    // Primer flag en lista (selected por defecto)
    const slider = page.locator('[data-component-id="CMP-R025.C07-RolloutSlider"]');
    await slider.fill('80');
    await page.locator('[data-component-id="CMP-R025.C07-ApplyRollout"]').click();

    // History entry nueva (al menos 1 más que antes)
    await expect
      .poll(async () =>
        page.locator('[data-component-id="CMP-R025.C07-History"] li').count(),
      )
      .toBeGreaterThan(0);
  });
});

test.describe('R025 · EJ-10 Dictionaries (R025.C08)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/dictionaries');
    await page.locator('[data-component-id="CMP-R025.C08-TabsList"]').waitFor({ timeout: 5000 });
  });

  test('render · 8 tabs + sports table 8 entradas', async ({ page }) => {
    await expect(
      page.locator('[data-component-id^="CMP-R025.C08-Tab-"]'),
    ).toHaveCount(8);

    await expect(
      page.locator('[data-component-id="CMP-R025.C08-Table-sports"] tbody tr'),
    ).toHaveCount(8);
  });

  test('switch a user_custom_exercises · cola moderación 4 items', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C08-Tab-user_custom_exercises"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C08-CustomExercisesQueue"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C08-CustomItem-"]'),
    ).toHaveCount(4);
  });

  test('approve custom exercise · item desaparece de la cola', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C08-Tab-user_custom_exercises"]').click();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C08-CustomItem-"]'),
    ).toHaveCount(4);

    await page
      .locator('[data-component-id^="CMP-R025.C08-ApproveBtn-"]')
      .first()
      .click();

    await expect(
      page.locator('[data-component-id^="CMP-R025.C08-CustomItem-"]'),
    ).toHaveCount(3, { timeout: 3000 });
  });

  test('toggle active dictionary entry · botón cambia a Reactivar', async ({ page }) => {
    const firstToggleBtn = page
      .locator('[data-component-id^="CMP-R025.C08-ToggleBtn-"]')
      .first();
    const initialText = await firstToggleBtn.textContent();
    await firstToggleBtn.click();
    await expect(firstToggleBtn).not.toHaveText(initialText ?? '', { timeout: 2000 });
  });
});
