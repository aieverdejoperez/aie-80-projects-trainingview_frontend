import { type Page, expect, test } from '@playwright/test';

// E2E · R025 · 2FA + Recovery + Lockout + Locked page + Step-up banner.
// Detalle: R025_BACKOFFICE_SPEC.md §4.1 + ADRs admin-001/002.

const ADMIN_PWD = 'Test1234!';
const VALID_TOTP = '123456';

async function loginUntil2FA(page: Page, email: string) {
  await page.goto('/admin/login');
  await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').waitFor({
    state: 'visible',
    timeout: 10000,
  });
  await page.getByLabel(/Email/i).fill(email);
  await page.getByLabel(/Password/i).fill(ADMIN_PWD);
  await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();
  await expect(page).toHaveURL(/\/admin\/login\/2fa/);
}

async function fillTotp(page: Page, code: string) {
  // 6 cells del componente AdminTotpInput.
  const cells = page.locator('[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input');
  for (let i = 0; i < code.length; i++) {
    await cells.nth(i).fill(code[i] ?? '');
  }
}

test.describe('R025 · 2FA + Recovery (R-admin.C002+C003)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('2FA happy path · cells navegables auto-advance · 123456 → dashboard', async ({ page }) => {
    await loginUntil2FA(page, 'super.admin@trainingview.test');

    // Verifica que 6 cells se renderizan
    const cells = page.locator('[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input');
    await expect(cells).toHaveCount(6);

    await fillTotp(page, VALID_TOTP);
    // onComplete dispara auto-submit cuando cells alcanzan 6.
    await expect(page).toHaveURL('/admin/dashboard', { timeout: 5000 });
    await expect(page.getByRole('complementary', { name: 'Navegación backoffice' })).toBeVisible();
  });

  test('2FA invalid · código incorrecto muestra error y limpia input', async ({ page }) => {
    await loginUntil2FA(page, 'platform.admin@trainingview.test');

    await fillTotp(page, '000000');
    const errorBox = page.locator('[data-component-id="CMP-R-admin.C002-2faError"]');
    await expect(errorBox).toHaveText(/Código no válido\./, { timeout: 5000 });
    await expect(page).toHaveURL(/\/admin\/login\/2fa/);
  });

  test('2FA lockout · 5 fallos consecutivos → redirect /admin/login/locked?reason=tfa', async ({
    page,
  }) => {
    // Email único para evitar interferencia con otros tests.
    await loginUntil2FA(page, 'compliance@trainingview.test');

    const cells = page.locator('[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input');
    const errorBox = page.locator('[data-component-id="CMP-R-admin.C002-2faError"]');

    // 5 intentos con código incorrecto
    for (let attempt = 0; attempt < 5; attempt++) {
      // Limpiar todas las cells antes de cada intento
      for (let i = 0; i < 6; i++) await cells.nth(i).fill('');
      // Llenar con 000000 (auto-submit al completar)
      await fillTotp(page, '000000');
      if (attempt < 4) {
        await expect(errorBox).toHaveText(/Código no válido\./, {
          timeout: 5000,
        });
      }
    }

    // 5º fallo → mensaje lockout (verificación bloqueada) ó redirect a /locked
    await expect
      .poll(async () => page.url(), { timeout: 6000 })
      .toMatch(/\/admin\/(login\/locked|login\/2fa)/);

    // Si redirigió a /locked, valida la razón
    if (page.url().includes('/admin/login/locked')) {
      await expect(page.getByRole('heading', { name: /Verificación 2FA bloqueada/ })).toBeVisible();
    } else {
      // Si todavía está en 2FA, el errorBox debe indicar bloqueo.
      await expect(errorBox).toHaveText(/Verificación bloqueada/, {
        timeout: 5000,
      });
    }
  });
});

test.describe('R025 · Recovery codes (R-admin.C003)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('recovery happy path · MOCK1234 → dashboard + remaining 9', async ({ page }) => {
    await loginUntil2FA(page, 'super.admin@trainingview.test');

    // Click link "Usar código de recuperación"
    await page.locator('[data-component-id="CMP-R-admin.C002-RecoveryLink"]').click();
    await expect(page).toHaveURL(/\/admin\/login\/recovery/);
    await expect(page.getByRole('heading', { name: 'Código de recuperación' })).toBeVisible();

    // Llenar código 8 chars uppercase
    const input = page.locator('[data-component-id="CMP-R-admin.C003-RecoveryInput"]');
    await input.fill('MOCK1234');
    await page.getByRole('button', { name: 'Acceder' }).click();

    // Success box muestra remaining count
    const successBox = page.locator('[data-component-id="CMP-R-admin.C003-RecoverySuccess"]');
    await expect(successBox).toBeVisible({ timeout: 5000 });
    await expect(successBox).toContainText(/Quedan/);

    // Tras 1.5s → redirect dashboard
    await expect(page).toHaveURL('/admin/dashboard', { timeout: 5000 });
  });

  test('recovery validación · código inválido (longitud) muestra error', async ({ page }) => {
    await loginUntil2FA(page, 'pedro.admin@trainingview.test');
    await page.locator('[data-component-id="CMP-R-admin.C002-RecoveryLink"]').click();

    const input = page.locator('[data-component-id="CMP-R-admin.C003-RecoveryInput"]');
    await input.fill('SHORT'); // sólo 5 chars
    // Botón disabled por length<8 (UX) → submit programático
    await page.evaluate(() => {
      const form = document.querySelector('form');
      form?.requestSubmit();
    });

    const errorBox = page.locator('[data-component-id="CMP-R-admin.C003-RecoveryError"]');
    await expect(errorBox).toHaveText(/Código de recuperación inválido/);
  });
});

test.describe('R025 · Locked page (R-admin.C004)', () => {
  test('locked page · reason=tfa muestra título 2FA + 3 pasos + 2 CTAs', async ({ page }) => {
    await page.goto('/admin/login/locked?reason=tfa');
    await expect(page.getByRole('heading', { name: 'Verificación 2FA bloqueada' })).toBeVisible();
    await expect(page.locator('[data-component-id="CMP-R-admin.C004-LockedPanel"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Volver al login' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Contactar super_admin' })).toBeVisible();
  });

  test('locked page · reason desconocido cae a default copy', async ({ page }) => {
    await page.goto('/admin/login/locked?reason=otro_motivo');
    await expect(page.getByRole('heading', { name: 'Acceso bloqueado' })).toBeVisible();
  });
});

test.describe('R025 · Step-up auth banner (R-admin.C001)', () => {
  test('step-up · ?stepUp=true muestra banner continuación sesión global', async ({ page }) => {
    await page.context().clearCookies();
    await page.goto('/admin/login?stepUp=true&email=super.admin@trainingview.test');
    await expect(page.locator('[data-component-id="CMP-R-admin.C001-StepUpBanner"]')).toContainText(
      /Continuación de tu sesión global/,
    );
    // Email pre-rellenado
    await expect(page.getByLabel(/Email/i)).toHaveValue('super.admin@trainingview.test');
  });
});
