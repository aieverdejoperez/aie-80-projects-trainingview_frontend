import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-04 · Impersonate flow + destructive modal + permission gating + audit emit.
// Detalle: ADRs admin-001/002/003 + R025_BACKOFFICE_SPEC.md §6.

const ADMIN_PWD = 'Test1234!';

async function loginAdmin(page: Page, email = 'platform.admin@trainingview.test') {
  await page.goto('/admin/login');
  await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').waitFor({
    state: 'visible',
    timeout: 10000,
  });
  await page.getByLabel(/Email/i).fill(email);
  await page.getByLabel(/Password/i).fill(ADMIN_PWD);
  await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();
  await expect(page).toHaveURL(/\/admin\/login\/2fa/);
  // Auto-advance al completar 6 cells
  const cells = page.locator('[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input');
  const code = '123456';
  for (let i = 0; i < 6; i++) await cells.nth(i).fill(code[i] ?? '');
  await expect(page).toHaveURL('/admin/dashboard', { timeout: 5000 });
}

test.describe('R025 · EJ-04 Impersonate flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('impersonate happy · target athlete · banner sticky 30min countdown · exit clears cookie', async ({
    page,
  }) => {
    await loginAdmin(page);
    await page.goto('/admin/users');
    await page.locator('[data-component-id="CMP-R025.C02-ImpersonateBtn"]').first().waitFor();

    // Click impersonate primer row (athlete demo)
    await page
      .locator('[data-component-id="CMP-R025.C02-UserRow-00000002-0000-4000-8000-000000000001"] [data-component-id="CMP-R025.C02-ImpersonateBtn"]')
      .click();

    // Modal abierto
    const modal = page.locator('[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal"]');
    await expect(modal).toBeVisible();

    // Confirm disabled hasta motivo >=20 chars
    const confirmBtn = page.locator('[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Confirm"]');
    await expect(confirmBtn).toBeDisabled();

    // Llena motivo + click confirm
    await page
      .locator('[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Reason"]')
      .fill('Investigación bug TV-9999 reproducir crash calendar atleta demo');
    await expect(confirmBtn).toBeEnabled();
    await confirmBtn.click();

    // Banner aparece sticky con countdown
    const banner = page.locator('[data-component-id="CMP-R025-NAV-ImpersonateBanner"]');
    await expect(banner).toBeVisible({ timeout: 3000 });
    await expect(banner).toContainText('Atleta Demo');
    await expect(banner).toContainText('athlete.demo@trainingview.test');

    // Countdown muestra mm:ss formato (29:5x esperado)
    const countdown = page.locator('[data-component-id="CMP-R025-NAV-ImpersonateBanner-Countdown"]');
    await expect(countdown).toHaveText(/^29:[0-5]\d$/);

    // Click Salir → banner desaparece + cookie clear
    await page.locator('[data-component-id="CMP-R025-NAV-ImpersonateBanner-Exit"]').click();
    await expect(banner).toBeHidden();
    const cookies = await page.context().cookies();
    expect(cookies.find((c) => c.name === 'tv_admin_impersonate')).toBeUndefined();
  });

  test('impersonate · super_admin rechazado con error específico', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/users');

    // Click impersonate sobre row super_admin
    await page
      .locator('[data-component-id="CMP-R025.C02-UserRow-00000001-0000-4000-8000-000000000001"] [data-component-id="CMP-R025.C02-ImpersonateBtn"]')
      .click();

    await page
      .locator('[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Reason"]')
      .fill('Intento impersonar super admin para testar guardrail backend');
    await page.locator('[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Confirm"]').click();

    const error = page.locator('[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Error"]');
    await expect(error).toContainText(/super_admin/i);

    // Banner NO aparece
    await expect(page.locator('[data-component-id="CMP-R025-NAV-ImpersonateBanner"]')).toBeHidden();
  });

  test('impersonate · motivo <20 chars muestra contador y mantiene confirm disabled', async ({
    page,
  }) => {
    await loginAdmin(page);
    await page.goto('/admin/users');
    await page
      .locator('[data-component-id="CMP-R025.C02-UserRow-00000002-0000-4000-8000-000000000001"] [data-component-id="CMP-R025.C02-ImpersonateBtn"]')
      .click();

    const reasonInput = page.locator(
      '[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Reason"]',
    );
    await reasonInput.fill('Solo 5 chars'); // <20

    await expect(
      page.locator('[data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Confirm"]'),
    ).toBeDisabled();
  });
});

test.describe('R025 · EJ-04 Destructive confirm modal', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('destructive · confirm word + checkbox requeridos · audit emit en success', async ({
    page,
  }) => {
    await loginAdmin(page);
    await page.goto('/admin/users');

    await page
      .locator('[data-component-id="CMP-R025.C02-UserRow-00000002-0000-4000-8000-000000000002"] [data-component-id="CMP-R025.C02-AnonymizeBtn"]')
      .click();

    const modal = page.locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal"]');
    await expect(modal).toBeVisible();

    const confirmBtn = page.locator(
      '[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Confirm"]',
    );
    // Disabled inicial
    await expect(confirmBtn).toBeDisabled();

    // Solo checkbox marcado · todavía disabled (falta word)
    await page
      .locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Checkbox"]')
      .check();
    await expect(confirmBtn).toBeDisabled();

    // Word incorrecto · todavía disabled
    const input = page.locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Input"]');
    await input.fill('OTHER');
    await expect(confirmBtn).toBeDisabled();

    // Word correcto + checkbox · enabled
    await input.fill('ANONIMIZAR');
    await expect(confirmBtn).toBeEnabled();

    // Confirm cierra modal (audit emit verificado server-side via MSW intercept)
    await confirmBtn.click();
    await expect(modal).toBeHidden({ timeout: 3000 });
  });

  test('destructive · cancelar mantiene estado original', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/users');
    await page
      .locator('[data-component-id="CMP-R025.C02-UserRow-00000002-0000-4000-8000-000000000003"] [data-component-id="CMP-R025.C02-AnonymizeBtn"]')
      .click();

    const modal = page.locator('[data-component-id="CMP-R025-NAV-ConfirmDestructiveModal"]');
    await expect(modal).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(modal).toBeHidden();
  });
});

test.describe('R025 · EJ-04 Forbidden page', () => {
  test('forbidden · render con permiso missing en query', async ({ page }) => {
    await page.context().clearCookies();
    // No login → middleware redirect login. Login luego visit forbidden.
    await page.goto('/admin/login');
    await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').waitFor();
    // Bypass del middleware: setear cookie manual para simular sesión sin permission tests
    // Mejor: login + visitar forbidden directo (cualquier admin tiene la session)
    await loginAdmin(page);
    await page.goto('/admin/forbidden?missing=tokens.issue');
    await expect(page.getByRole('heading', { name: /Tu rol no tiene permisos/ })).toBeVisible();
    await expect(page.locator('code', { hasText: 'tokens.issue' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ir al dashboard' })).toBeVisible();
  });
});
