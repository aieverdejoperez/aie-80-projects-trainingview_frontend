import { type Page, expect, test } from '@playwright/test';

// E2E · R025 EJ-16 · Visual regression · 22 admin pages.
// Snapshots vía Playwright `toHaveScreenshot()` (parte de @playwright/test).
// Generación inicial: `npx playwright test admin-visual.spec.ts --update-snapshots`.
// CI runs compara contra baseline · falla si delta > maxDiffPixelRatio.

const ADMIN_PWD = 'Test1234!';

test.use({
  baseURL: process.env.BACKOFFICE_E2E_BASE_URL ?? 'http://localhost:3200',
});

interface AdminVisualRoute {
  id: string;
  route: string;
  /** Marker que confirma render antes de capturar. */
  pageMarker: string;
  /** Tiempo extra a esperar tras render (sparkline/data-fetch). */
  settleMs: number;
}

const VISUAL_ROUTES: AdminVisualRoute[] = [
  {
    id: 'C01-dashboard',
    route: '/admin/dashboard',
    pageMarker: '[data-component-id="CMP-R025.C01-Toolbar"]',
    settleMs: 500,
  },
  {
    id: 'C02-users',
    route: '/admin/users',
    pageMarker: '[data-component-id="CMP-R025.C02-Pagination"]',
    settleMs: 300,
  },
  {
    id: 'C03-moderation',
    route: '/admin/moderation',
    pageMarker: '[data-component-id="CMP-R025.C03-FilterBar"]',
    settleMs: 300,
  },
  {
    id: 'C04-disputes',
    route: '/admin/disputes',
    pageMarker: '[data-component-id="CMP-R025.C04-FilterBar"]',
    settleMs: 300,
  },
  {
    id: 'C05-audit',
    route: '/admin/audit',
    pageMarker: '[data-component-id="CMP-R025.C05-AuditLogTable"]',
    settleMs: 300,
  },
  {
    id: 'C06-security',
    route: '/admin/security',
    pageMarker: '[data-component-id="CMP-R025.C06-TabsList"]',
    settleMs: 300,
  },
  {
    id: 'C07-feature-flags',
    route: '/admin/feature-flags',
    pageMarker: '[data-component-id="CMP-R025.C07-FlagList"]',
    settleMs: 300,
  },
  {
    id: 'C08-dictionaries',
    route: '/admin/dictionaries',
    pageMarker: '[data-component-id="CMP-R025.C08-TabsList"]',
    settleMs: 300,
  },
  {
    id: 'TV-454-sports',
    route: '/admin/sports',
    pageMarker: '[data-component-id="CMP-TV454-Sports"]',
    settleMs: 300,
  },
  {
    id: 'TV-657-disciplines',
    route: '/admin/disciplines',
    pageMarker: '[data-component-id="CMP-R025.C20-CreateBtn"]',
    settleMs: 300,
  },
  {
    id: 'TV-658-exercises',
    route: '/admin/exercises',
    pageMarker: '[data-component-id="CMP-TV658-ExerciseCatalog"]',
    settleMs: 300,
  },
  {
    id: 'C09-siku',
    route: '/admin/siku',
    pageMarker: '[data-component-id="CMP-R025.C09-Metrics"]',
    settleMs: 300,
  },
  {
    id: 'C10-themes',
    route: '/admin/themes',
    pageMarker: '[data-component-id="CMP-R025.C10-Summary"]',
    settleMs: 300,
  },
  {
    id: 'C11-i18n',
    route: '/admin/i18n',
    pageMarker: '[data-component-id="CMP-R025.C11-Metrics"]',
    settleMs: 300,
  },
  {
    id: 'C12-notifications',
    route: '/admin/notifications',
    pageMarker: '[data-component-id="CMP-R025.C12-Metrics"]',
    settleMs: 300,
  },
  {
    id: 'C13-billing',
    route: '/admin/billing',
    pageMarker: '[data-component-id="CMP-R025.C13-Metrics"]',
    settleMs: 500,
  },
  {
    id: 'C14-coupons',
    route: '/admin/coupons',
    pageMarker: '[data-component-id="CMP-R025.C14-Metrics"]',
    settleMs: 300,
  },
  {
    id: 'C15-kyc',
    route: '/admin/kyc',
    pageMarker: '[data-component-id="CMP-R025.C15-Metrics"]',
    settleMs: 300,
  },
  {
    id: 'C16-kb',
    route: '/admin/kb',
    pageMarker: '[data-component-id="CMP-R025.C16-Metrics"]',
    settleMs: 300,
  },
  {
    id: 'C17-tickets',
    route: '/admin/tickets',
    pageMarker: '[data-component-id="CMP-R025.C17-Metrics"]',
    settleMs: 300,
  },
  {
    id: 'C18-events',
    route: '/admin/events',
    pageMarker: '[data-component-id="CMP-R025.C18-Metrics"]',
    settleMs: 300,
  },
  {
    id: 'C19-tokens-mkt',
    route: '/admin/tokens',
    pageMarker: '[data-component-id="CMP-R025.C19-Tabs"]',
    settleMs: 300,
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

test.describe('R025 · EJ-16 Visual regression · 22 admin pages', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    // Set viewport consistente para snapshots reproducibles
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  for (const r of VISUAL_ROUTES) {
    test(`snapshot ${r.id}`, async ({ page }) => {
      await page.goto(r.route);
      await page.locator(r.pageMarker).first().waitFor({ timeout: 8000 });
      await page.waitForTimeout(r.settleMs);
      // Stop animations (motion-reduce already aplica · pero blink css cursor puede mover)
      await page.addStyleTag({
        content: `
          *, *::before, *::after {
            animation-duration: 0s !important;
            animation-delay: 0s !important;
            transition-duration: 0s !important;
            transition-delay: 0s !important;
          }
          /* Blank elementos con texto que cambia entre runs (timestamps relativos · ages) */
          [data-volatile="true"] { visibility: hidden !important; }
        `,
      });
      await expect(page).toHaveScreenshot(`${r.id}.png`, {
        fullPage: false,
        // Tolerancia para diferencias antialiasing/fuente subpixel.
        maxDiffPixelRatio: 0.04,
        animations: 'disabled',
      });
    });
  }
});
