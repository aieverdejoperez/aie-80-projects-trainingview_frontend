import { expect, test } from '@playwright/test';

// E2E · R025 Backoffice login (R-admin.C001)
// Cubre: happy path login→2FA→dashboard · error genérico anti-enum · lockout tras 5 fallos.
// Detalle: R025_BACKOFFICE_SPEC.md §4.1 + ADRs admin-001/002.

test.describe('R025 · Admin login estricto', () => {
  test.beforeEach(async ({ page }) => {
    // Limpiar cookie admin para arrancar sin sesión.
    await page.context().clearCookies();
    await page.goto('/admin/login');
    // Esperar a que MSW + Providers terminen el bootstrap (el form se monta cuando msw ready).
    await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').waitFor({
      state: 'visible',
      timeout: 10000,
    });
  });

  test('happy path · super_admin login → 2FA → dashboard con 19 nav items', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Identifícate' })).toBeVisible();

    await page.getByLabel(/Email/i).fill('super.admin@trainingview.test');
    await page.getByLabel(/Password/i).fill('Test1234!');
    await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();

    // → 2FA · ahora con componente AdminTotpInput (6 cells navegables)
    await expect(page).toHaveURL(/\/admin\/login\/2fa/);
    await expect(page.getByRole('heading', { name: 'Verifica tu código' })).toBeVisible();

    const cells = page.locator('[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input');
    await expect(cells).toHaveCount(6);
    const code = '123456';
    for (let i = 0; i < 6; i++) await cells.nth(i).fill(code[i] ?? '');
    // onComplete dispara auto-submit al alcanzar 6 cells

    // → Dashboard con shell completo
    await expect(page).toHaveURL('/admin/dashboard');
    await expect(page.getByRole('complementary', { name: 'Navegación backoffice' })).toBeVisible();
    const navLinks = page.locator('aside[aria-label="Navegación backoffice"] a');
    await expect(navLinks).toHaveCount(19);
  });

  test('error genérico anti-enum · email inexistente devuelve "Credenciales no válidas"', async ({
    page,
  }) => {
    // Email único por test para no contaminar lockout state cross-tests (MSW Map en memoria).
    await page.getByLabel(/Email/i).fill('noexiste-1@trainingview.test');
    await page.getByLabel(/Password/i).fill('whateverpass1!');
    await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();

    const alert = page.locator('[data-component-id="CMP-R-admin.C001-LoginError"]');
    await expect(alert).toBeVisible();
    await expect(alert).toHaveText(/Credenciales no válidas\./);
    // Debe permanecer en login (NO redirige a 2FA).
    await expect(page).toHaveURL(/\/admin\/login(?!\/2fa)/);
  });

  test('error genérico anti-enum · password incorrecta sobre email válido devuelve mismo mensaje', async ({
    page,
  }) => {
    // Usa pedro.admin para no contaminar el estado lockout de super.admin.
    await page.getByLabel(/Email/i).fill('pedro.admin@trainingview.test');
    await page.getByLabel(/Password/i).fill('PasswordIncorrecta!');
    await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();

    const alert = page.locator('[data-component-id="CMP-R-admin.C001-LoginError"]');
    await expect(alert).toBeVisible();
    await expect(alert).toHaveText(/Credenciales no válidas\./);
  });

  test('lockout · 5 fallos consecutivos bloquean cuenta con countdown 15min', async ({ page }) => {
    // Email único · evita interferencia con otros tests (MSW Map en memoria).
    await page.getByLabel(/Email/i).fill('compliance@trainingview.test');
    await page.getByLabel(/Password/i).fill('PasswordIncorrecta!');

    const submitBtn = page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]');

    const errorBox = page.locator('[data-component-id="CMP-R-admin.C001-LoginError"]');

    // 4 primeros fallos → mensaje genérico
    for (let i = 0; i < 4; i++) {
      await submitBtn.click();
      await expect(errorBox).toHaveText(/Credenciales no válidas\./, {
        timeout: 5000,
      });
    }

    // 5º fallo → cuenta bloqueada
    await submitBtn.click();
    await expect(errorBox).toHaveText(/Cuenta bloqueada\..*Reintenta en \d+m/);

    // Submit button cambia a "Bloqueado" + disabled
    await expect(submitBtn).toHaveText(/Bloqueado/);
    await expect(submitBtn).toBeDisabled();
  });

  test('redirect protegido · /admin/users sin cookie redirige a /admin/login con continue=', async ({
    page,
  }) => {
    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/admin\/login\?continue=%2Fadmin%2Fusers/);
  });

  test('logout query · /admin/login?logout=1 muestra mensaje de sesión cerrada', async ({
    page,
  }) => {
    await page.goto('/admin/login?logout=1');
    await expect(page.getByText('Sesión cerrada correctamente.')).toBeVisible();
  });
});
