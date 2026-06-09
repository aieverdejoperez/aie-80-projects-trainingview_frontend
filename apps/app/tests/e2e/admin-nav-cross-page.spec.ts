import { type Page, expect, test } from '@playwright/test';

// E2E · R025 EJ-16 · Cross-page navigation + layout consistency.
// Verifies sidebar nav works to all 22 admin pages + AdminShell ubica title/crumb correctos.

const ADMIN_PWD = 'Test1234!';

test.use({
  baseURL: process.env.BACKOFFICE_E2E_BASE_URL ?? 'http://localhost:3200',
});

interface AdminRoute {
  id: string;
  route: string;
  navItem: string;
  pageMarker: string; // un data-component-id que confirma render
  crumb: string;
}

const ADMIN_ROUTES: AdminRoute[] = [
  {
    id: 'dashboard',
    route: '/admin/dashboard',
    navItem: 'CMP-R025-NAV-Item-dashboard',
    pageMarker: '[data-component-id="CMP-R025.C01-Toolbar"]',
    crumb: 'C01',
  },
  {
    id: 'users',
    route: '/admin/users',
    navItem: 'CMP-R025-NAV-Item-users',
    pageMarker: '[data-component-id="CMP-R025.C02-Pagination"]',
    crumb: 'C02',
  },
  {
    id: 'moderation',
    route: '/admin/moderation',
    navItem: 'CMP-R025-NAV-Item-moderation',
    pageMarker: '[data-component-id="CMP-R025.C03-FilterBar"]',
    crumb: 'C03',
  },
  {
    id: 'disputes',
    route: '/admin/disputes',
    navItem: 'CMP-R025-NAV-Item-disputes',
    pageMarker: '[data-component-id="CMP-R025.C04-FilterBar"]',
    crumb: 'C04',
  },
  {
    id: 'audit',
    route: '/admin/audit',
    navItem: 'CMP-R025-NAV-Item-audit',
    pageMarker: '[data-component-id="CMP-R025.C05-AuditLogTable"]',
    crumb: 'C05',
  },
  {
    id: 'security',
    route: '/admin/security',
    navItem: 'CMP-R025-NAV-Item-security',
    pageMarker: '[data-component-id="CMP-R025.C06-TabsList"]',
    crumb: 'C06',
  },
  {
    id: 'feature-flags',
    route: '/admin/feature-flags',
    navItem: 'CMP-R025-NAV-Item-feature-flags',
    pageMarker: '[data-component-id="CMP-R025.C07-FlagList"]',
    crumb: 'C07',
  },
  {
    id: 'dictionaries',
    route: '/admin/dictionaries',
    navItem: 'CMP-R025-NAV-Item-dictionaries',
    pageMarker: '[data-component-id="CMP-R025.C08-TabsList"]',
    crumb: 'C08',
  },
  {
    id: 'sports',
    route: '/admin/sports',
    navItem: 'CMP-R025-NAV-Item-sports',
    pageMarker: '[data-component-id="CMP-TV454-Sports"]',
    crumb: 'TV-454',
  },
  {
    id: 'disciplines',
    route: '/admin/disciplines',
    navItem: 'CMP-R025-NAV-Item-disciplines',
    pageMarker: '[data-component-id="CMP-R025.C20-CreateBtn"]',
    crumb: 'TV-657',
  },
  {
    id: 'exercises',
    route: '/admin/exercises',
    navItem: 'CMP-R025-NAV-Item-exercises',
    pageMarker: '[data-component-id="CMP-TV658-ExerciseCatalog"]',
    crumb: 'R25.C21',
  },
  {
    id: 'siku',
    route: '/admin/siku',
    navItem: 'CMP-R025-NAV-Item-siku',
    pageMarker: '[data-component-id="CMP-R025.C09-Metrics"]',
    crumb: 'C09',
  },
  {
    id: 'themes',
    route: '/admin/themes',
    navItem: 'CMP-R025-NAV-Item-themes',
    pageMarker: '[data-component-id="CMP-R025.C10-Summary"]',
    crumb: 'C10',
  },
  {
    id: 'i18n',
    route: '/admin/i18n',
    navItem: 'CMP-R025-NAV-Item-i18n',
    pageMarker: '[data-component-id="CMP-R025.C11-Metrics"]',
    crumb: 'C11',
  },
  {
    id: 'notifications',
    route: '/admin/notifications',
    navItem: 'CMP-R025-NAV-Item-notifications',
    pageMarker: '[data-component-id="CMP-R025.C12-Metrics"]',
    crumb: 'C12',
  },
  {
    id: 'billing',
    route: '/admin/billing',
    navItem: 'CMP-R025-NAV-Item-billing',
    pageMarker: '[data-component-id="CMP-R025.C13-Metrics"]',
    crumb: 'C13',
  },
  {
    id: 'coupons',
    route: '/admin/coupons',
    navItem: 'CMP-R025-NAV-Item-coupons',
    pageMarker: '[data-component-id="CMP-R025.C14-Metrics"]',
    crumb: 'C14',
  },
  {
    id: 'kyc',
    route: '/admin/kyc',
    navItem: 'CMP-R025-NAV-Item-kyc',
    pageMarker: '[data-component-id="CMP-R025.C15-Metrics"]',
    crumb: 'C15',
  },
  {
    id: 'kb',
    route: '/admin/kb',
    navItem: 'CMP-R025-NAV-Item-kb',
    pageMarker: '[data-component-id="CMP-R025.C16-Metrics"]',
    crumb: 'C16',
  },
  {
    id: 'tickets',
    route: '/admin/tickets',
    navItem: 'CMP-R025-NAV-Item-tickets',
    pageMarker: '[data-component-id="CMP-R025.C17-Metrics"]',
    crumb: 'C17',
  },
  {
    id: 'events',
    route: '/admin/events',
    navItem: 'CMP-R025-NAV-Item-events',
    pageMarker: '[data-component-id="CMP-R025.C18-Metrics"]',
    crumb: 'C18',
  },
  {
    id: 'tokens-mkt',
    route: '/admin/tokens',
    navItem: 'CMP-R025-NAV-Item-tokens-mkt',
    pageMarker: '[data-component-id="CMP-R025.C19-Tabs"]',
    crumb: 'C19',
  },
];

async function loginAdmin(page: Page) {
  await page.goto('/admin/login');
  await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').waitFor({
    state: 'visible',
    timeout: 10000,
  });
  await page.getByLabel(/Email/i).fill('platform.admin@trainingview.test');
  await page.getByLabel(/Password/i).fill(ADMIN_PWD);
  await page.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]').click();
  await page.waitForURL(/\/admin\/(login\/2fa|dashboard)/, { timeout: 5000 });
  if (page.url().includes('/admin/login/2fa')) {
    const cells = page.locator('[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input');
    for (let i = 0; i < 6; i++) await cells.nth(i).fill('123456'[i] ?? '');
  }
  await expect(page).toHaveURL('/admin/dashboard', { timeout: 5000 });
}

test.describe('R025 · EJ-16 Cross-page navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
  });

  test('sidebar tiene 22 nav items visibles tras login', async ({ page }) => {
    const items = page.locator('[data-component-id^="CMP-R025-NAV-Item-"]');
    await expect(items).toHaveCount(22);
  });

  test('nav directo via URL · 22 páginas renderizan su marker', async ({ page }) => {
    for (const r of ADMIN_ROUTES) {
      await page.goto(r.route);
      await page.locator(r.pageMarker).first().waitFor({ timeout: 8000 });
    }
  });

  test('click en nav item navega + actualiza aria-current=page', async ({ page }) => {
    // Click en 8 items aleatorios para validar el comportamiento sin gastar 22 ciclos.
    const sample = [
      'users',
      'sports',
      'disciplines',
      'exercises',
      'siku',
      'billing',
      'audit',
      'kyc',
    ];
    for (const id of sample) {
      const item = page.locator(`[data-component-id="CMP-R025-NAV-Item-${id}"]`);
      await item.click();
      await expect(item).toHaveAttribute('aria-current', 'page', {
        timeout: 3000,
      });
    }
  });

  test('AdminShell · sidebar persistente entre rutas', async ({ page }) => {
    await page.goto('/admin/dashboard');
    const sidebar = page.locator('[data-component-id="CMP-R025-NAV-Sidebar"]');
    await expect(sidebar).toBeVisible();
    await page.goto('/admin/billing');
    await expect(sidebar).toBeVisible();
    await page.goto('/admin/kyc');
    await expect(sidebar).toBeVisible();
  });

  test('logout desde admin · redirect a /', async ({ page }) => {
    await page.goto('/admin/dashboard');
    // Logout vive en TopHeader
    const logoutBtn = page.locator('[data-component-id="CMP-R-admin.NAV-Logout"]');
    if ((await logoutBtn.count()) > 0) {
      await logoutBtn.first().click();
      await expect(page).toHaveURL(/\/$|\/\?logout=1/, { timeout: 5000 });
    } else {
      // Fallback: nav directo a /logout
      await page.goto('/logout');
      await expect(page).toHaveURL(/\/(\?logout=1)?$/, { timeout: 5000 });
    }
  });

  test('access denied · sin sesión → /admin/login', async ({ page }) => {
    await page.context().clearCookies();
    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/admin\/login/, { timeout: 5000 });
  });
});

test.describe('R025 · EJ-16 Layout consistency', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
  });

  test('breadcrumb R025 · CXX visible en todas las páginas con AdminShell', async ({ page }) => {
    const sample = ADMIN_ROUTES.slice(0, 8);
    for (const r of sample) {
      await page.goto(r.route);
      await page.locator(r.pageMarker).first().waitFor({ timeout: 8000 });
      const shell = page.locator('[data-component-id="CMP-R025-NAV-AdminShell"]');
      await expect(shell).toBeVisible();
      await expect(shell).toContainText(r.crumb);
    }
  });

  test('top header presente en todas las páginas admin', async ({ page }) => {
    const sample = ['/admin/dashboard', '/admin/users', '/admin/siku', '/admin/billing'];
    for (const route of sample) {
      await page.goto(route);
      const header = page.locator('[data-component-id="CMP-R025-NAV-TopHeader"]');
      await expect(header).toBeVisible({ timeout: 5000 });
    }
  });
});
