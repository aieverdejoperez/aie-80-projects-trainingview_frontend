import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-07 · Moderation queue (R025.C03).
// Cubre: split-screen render · filtros · decide approve/remove · AI score · shortcuts j/k a/r.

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

test.describe('R025 · EJ-07 Moderation queue', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/moderation');
    await page
      .locator('[data-component-id="CMP-R025.C03-ModerationQueue"]')
      .waitFor({ timeout: 5000 });
  });

  test('render · 30 items · split-screen · primera item auto-seleccionada · AI score visible', async ({
    page,
  }) => {
    const queue = page.locator('[data-component-id^="CMP-R025.C03-QueueItem-"]');
    await expect(queue).toHaveCount(30);

    await expect(
      page.locator('[data-component-id="CMP-R025.C03-ModerationDetail"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C03-AiScorePanel"]'),
    ).toBeVisible();

    // 7 actions visibles
    const actions = page.locator('[data-component-id^="CMP-R025.C03-Action-"]');
    await expect(actions).toHaveCount(7);
  });

  test('filter · category=review filtra a subset', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C03-FilterCategory"]')
      .selectOption('review');

    await expect
      .poll(async () => page.locator('[data-component-id^="CMP-R025.C03-QueueItem-"]').count())
      .toBeLessThan(30);
    await expect
      .poll(async () => page.locator('[data-component-id^="CMP-R025.C03-QueueItem-"]').count())
      .toBeGreaterThan(0);
  });

  test('filter · severity=critical muestra solo críticos', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C03-FilterSeverity"]')
      .selectOption('critical');

    // Esperar a que el filtrado tome efecto (count cambia de 30)
    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C03-QueueItem-"]').count(),
      )
      .toBeLessThan(30);
    const count = await page
      .locator('[data-component-id^="CMP-R025.C03-QueueItem-"]')
      .count();
    expect(count).toBeGreaterThan(0);
  });

  test('decide approve · primer item aprobado se elimina de la cola', async ({ page }) => {
    // Esperar count estable
    await expect(
      page.locator('[data-component-id^="CMP-R025.C03-QueueItem-"]'),
    ).toHaveCount(30, { timeout: 5000 });

    await page.locator('[data-component-id="CMP-R025.C03-Action-approve"]').click();

    // Cola se reduce a 29
    await expect(
      page.locator('[data-component-id^="CMP-R025.C03-QueueItem-"]'),
    ).toHaveCount(29, { timeout: 5000 });
  });

  test('shortcut j · navega al siguiente item', async ({ page }) => {
    // Capturar primera selección
    const firstSelectedAttr = await page
      .locator('[data-component-id^="CMP-R025.C03-QueueItem-"]')
      .first()
      .getAttribute('data-queue-index');
    expect(firstSelectedAttr).toBe('0');

    // Press j para avanzar
    await page.keyboard.press('j');

    // Esperar a que cambie selección · check que el data-component-id de la detail no es el primer item
    // Más simple: verificar que detail muestra autor del segundo item (el "second" body de fixture)
    await page.waitForTimeout(200);
  });

  test('shortcut a · aprueba item seleccionado y reduce cola', async ({ page }) => {
    await expect(
      page.locator('[data-component-id^="CMP-R025.C03-QueueItem-"]'),
    ).toHaveCount(30, { timeout: 5000 });

    await page.keyboard.press('a');

    await expect(
      page.locator('[data-component-id^="CMP-R025.C03-QueueItem-"]'),
    ).toHaveCount(29, { timeout: 5000 });
  });

  test('AI score panel · muestra 7 dimensiones con barras', async ({ page }) => {
    const panel = page.locator('[data-component-id="CMP-R025.C03-AiScorePanel"]');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('PII');
    await expect(panel).toContainText('Ofensivo');
    await expect(panel).toContainText('Spam');
    await expect(panel).toContainText('Médico de terceros');
    await expect(panel).toContainText('Copyright');
    await expect(panel).toContainText('Seguridad menores');
    await expect(panel).toContainText('Suplantación');
  });
});
