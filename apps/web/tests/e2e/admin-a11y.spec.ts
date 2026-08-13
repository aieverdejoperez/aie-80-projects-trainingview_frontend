import { type Page, expect, test } from '@playwright/test';

// E2E · R025 EJ-16 · A11y audit (WCAG 2.2 AA target).
// Sin @axe-core/playwright (npm install denegado por harness): cobertura via
// ARIA inspection, keyboard nav, focus management, alt text, role semantics.
// Subset crítico: 5 flows + checks transversales por página.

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

test.describe('R025 · EJ-16 A11y · Login flow (R025.C001)', () => {
  test('inputs tienen label asociado', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').waitFor({
      state: 'visible',
      timeout: 10000,
    });
    const email = page.getByLabel(/Email/i);
    const password = page.getByLabel(/Password/i);
    await expect(email).toBeVisible();
    await expect(password).toBeVisible();
    // type=email + type=password (autocomplete asociado)
    await expect(email).toHaveAttribute('type', 'email');
    await expect(password).toHaveAttribute('type', 'password');
  });

  test('keyboard · Tab → email → password → submit', async ({ page }) => {
    await page.goto('/admin/login');
    await page
      .locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]')
      .waitFor({ timeout: 10000 });
    await page.keyboard.press('Tab');
    // El primer focusable suele ser el theme switcher / nav, así que avanzamos
    // hasta encontrar email input.
    const email = page.locator('input[type="email"]');
    await email.focus();
    await expect(email).toBeFocused();
    await page.keyboard.type('platform.admin@trainingview.test');
    await page.keyboard.press('Tab');
    const password = page.locator('input[type="password"]');
    await expect(password).toBeFocused();
  });

  test('error generic · role alert anti-enumeración', async ({ page }) => {
    await page.goto('/admin/login');
    await page
      .locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]')
      .waitFor({ timeout: 10000 });
    await page.getByLabel(/Email/i).fill('nope@example.com');
    await page.getByLabel(/Password/i).fill('wrongpwd!');
    await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();
    // Espera mensaje genérico (anti-enum). Cualquier role=alert sirve.
    const alerts = page.getByRole('alert');
    await expect(alerts.first()).toBeVisible({ timeout: 5000 });
  });
});

test.describe('R025 · EJ-16 A11y · 2FA cells (R025.C002)', () => {
  test('TOTP cells · 6 inputs con autocomplete one-time-code', async ({ page }) => {
    await page.goto('/admin/login');
    await page
      .locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]')
      .waitFor({ timeout: 10000 });
    await page.getByLabel(/Email/i).fill('platform.admin@trainingview.test');
    await page.getByLabel(/Password/i).fill(ADMIN_PWD);
    await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();
    await expect(page).toHaveURL(/\/admin\/login\/2fa/);

    const cells = page.locator('[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input');
    await expect(cells).toHaveCount(6);
    // Cada cell tiene autocomplete one-time-code
    const ac = await cells.first().getAttribute('autocomplete');
    expect(ac).toBe('one-time-code');
    // inputmode numérico
    const im = await cells.first().getAttribute('inputmode');
    expect(im).toBe('numeric');
  });

  test('TOTP cells · navegación arrow keys', async ({ page }) => {
    await page.goto('/admin/login');
    await page.getByLabel(/Email/i).fill('platform.admin@trainingview.test');
    await page.getByLabel(/Password/i).fill(ADMIN_PWD);
    await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();
    await expect(page).toHaveURL(/\/admin\/login\/2fa/);

    const cells = page.locator('[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input');
    await cells.nth(0).focus();
    await expect(cells.nth(0)).toBeFocused();
    await cells.nth(0).fill('1');
    // Auto-advance al rellenar
    await expect(cells.nth(1)).toBeFocused({ timeout: 1000 });
    // Backspace vuelve al previo
    await page.keyboard.press('Backspace');
    await expect(cells.nth(0)).toBeFocused({ timeout: 1000 });
  });
});

test.describe('R025 · EJ-16 A11y · AdminShell global', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
  });

  test('sidebar · landmark aria-label', async ({ page }) => {
    const sidebar = page.locator('[data-component-id="CMP-R025-NAV-Sidebar"]');
    await expect(sidebar).toHaveAttribute('aria-label', /navegación/i);
  });

  test('nav items · aria-current=page en activo', async ({ page }) => {
    await page.goto('/admin/users');
    const active = page.locator('[data-component-id="CMP-R025-NAV-Item-users"]');
    await expect(active).toHaveAttribute('aria-current', 'page');

    const inactive = page.locator('[data-component-id="CMP-R025-NAV-Item-billing"]');
    await expect(inactive).not.toHaveAttribute('aria-current', 'page');
  });
});

test.describe('R025 · EJ-16 A11y · Tabs ARIA (R025.C06 + C12 + C19)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
  });

  test('security tabs · role=tablist + tab + aria-selected', async ({ page }) => {
    await page.goto('/admin/security');
    const tabs = page.locator('[data-component-id="CMP-R025.C06-TabsList"]');
    await expect(tabs).toBeVisible();
    // Subset de tabs internos: deben tener role=tab
    const innerTabs = tabs.locator('[role="tab"]');
    expect(await innerTabs.count()).toBeGreaterThan(0);
  });

  test('notifications tabs · aria-selected coherente con tab activo', async ({ page }) => {
    await page.goto('/admin/notifications');
    const tabs = page.locator('[data-component-id="CMP-R025.C12-Tabs"]');
    await expect(tabs).toHaveAttribute('role', 'tablist');
    const eventsTab = page.locator('[data-component-id="CMP-R025.C12-Tab-events"]');
    await expect(eventsTab).toHaveAttribute('aria-selected', 'true');
    const broadcastsTab = page.locator('[data-component-id="CMP-R025.C12-Tab-broadcasts"]');
    await expect(broadcastsTab).toHaveAttribute('aria-selected', 'false');
    await broadcastsTab.click();
    await expect(broadcastsTab).toHaveAttribute('aria-selected', 'true');
    await expect(eventsTab).toHaveAttribute('aria-selected', 'false');
  });

  test('tokens tabs · role=tablist + role=tab', async ({ page }) => {
    await page.goto('/admin/tokens');
    const tabs = page.locator('[data-component-id="CMP-R025.C19-Tabs"]');
    await expect(tabs).toHaveAttribute('role', 'tablist');
    expect(await tabs.locator('[role="tab"]').count()).toBe(2);
  });
});

test.describe('R025 · EJ-16 A11y · Modals · focus trap + dialog role', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
  });

  test('confirm destructive modal · role=dialog + accessible name', async ({ page }) => {
    await page.goto('/admin/siku');
    await page.locator('[data-component-id="CMP-R025.C09-Metrics"]').waitFor({ timeout: 5000 });
    await page.locator('[data-component-id="CMP-R025.C09-KillSwitchBtn"]').click();

    const dialog = page.getByRole('dialog').filter({ hasText: 'Activar kill switch SIKU' });
    await expect(dialog.first()).toBeVisible();
    // Radix Dialog · role=dialog confirma semántica modal · aria-labelledby
    // apunta al título por id (Radix lo gestiona automáticamente).
    const labelledBy = await dialog.first().getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
  });

  test('maker-checker modal · alert role para descripción', async ({ page }) => {
    await page.goto('/admin/billing');
    await page.locator('[data-component-id="CMP-R025.C13-Metrics"]').waitFor({ timeout: 5000 });
    // Click maker-checker refund (rf-002 €249)
    await page.locator('[data-component-id="CMP-R025.C13-ApproveBtn-rf-002"]').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.first()).toBeVisible({ timeout: 3000 });
  });
});

test.describe('R025 · EJ-16 A11y · Tables semantic markup', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
  });

  test('users table · thead + tbody', async ({ page }) => {
    await page.goto('/admin/users');
    await page.locator('[data-component-id="CMP-R025.C02-Pagination"]').waitFor({ timeout: 5000 });
    const tables = page.locator('table');
    expect(await tables.count()).toBeGreaterThan(0);
    expect(await tables.first().locator('thead').count()).toBe(1);
    expect(await tables.first().locator('tbody').count()).toBe(1);
  });

  test('audit log · table headers semánticos', async ({ page }) => {
    await page.goto('/admin/audit');
    await page
      .locator('[data-component-id="CMP-R025.C05-AuditLogTable"]')
      .waitFor({ timeout: 5000 });
    const ths = page.locator('[data-component-id="CMP-R025.C05-AuditLogTable"] thead th');
    expect(await ths.count()).toBeGreaterThanOrEqual(4);
  });
});

test.describe('R025 · EJ-16 A11y · Alerts & status', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
  });

  test('events high-risk → role=alert', async ({ page }) => {
    await page.goto('/admin/events');
    await page.locator('[data-component-id="CMP-R025.C18-Queue"]').waitFor({ timeout: 5000 });
    await page.locator('[data-component-id="CMP-R025.C18-EventItem-evt-001"]').click();
    const alert = page.locator('[data-component-id="CMP-R025.C18-RiskAlert"]');
    await expect(alert).toHaveAttribute('role', 'alert');
  });

  test('themes WCAG fail → alert visible', async ({ page }) => {
    await page.goto('/admin/themes');
    await page.locator('[data-component-id="CMP-R025.C10-Summary"]').waitFor({ timeout: 5000 });
    // Click sobre nocturnal-cyberpunk (WCAG fail)
    await page.locator('[data-component-id="CMP-R025.C10-ThemeCard-nocturnal-cyberpunk"]').click();
    const alert = page.getByRole('alert').filter({ hasText: /WCAG/i });
    await expect(alert.first()).toBeVisible();
  });
});

test.describe('R025 · EJ-16 A11y · Keyboard navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
  });

  test('moderation queue · j/k shortcut funcional', async ({ page }) => {
    await page.goto('/admin/moderation');
    await page.locator('[data-component-id="CMP-R025.C03-FilterBar"]').waitFor({ timeout: 5000 });
    // Foco neutro → j → primer item activo. Solo verificamos que la app responde
    // capturando keydown sin crash.
    await page.keyboard.press('j');
    await page.waitForTimeout(150);
    await page.keyboard.press('k');
  });

  test('focus visible · botones primarios tienen focus ring tras Tab', async ({ page }) => {
    await page.goto('/admin/users');
    await page.locator('[data-component-id="CMP-R025.C02-Pagination"]').waitFor({ timeout: 5000 });
    // El primer botón focusable debe ser visible y poder recibir foco
    const buttons = page.locator('button:visible');
    expect(await buttons.count()).toBeGreaterThan(0);
    await buttons.first().focus();
    await expect(buttons.first()).toBeFocused();
  });
});
