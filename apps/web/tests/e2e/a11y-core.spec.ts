import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// PRD §20.8 Must: WCAG 2.1 AA audit on core routes (login, register, calendar, dashboard, session editor, chat)

test.describe('A11y Core Routes - Unauthenticated', () => {
  test('Login route', async ({ page }) => {
    await page.goto('/auth/login');
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });

  test('Register route', async ({ page }) => {
    await page.goto('/auth/sign-up');
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('A11y Core Routes - Authenticated', () => {
  test.beforeEach(async ({ page }) => {
    await page
      .context()
      .addCookies([{ name: 'tv_session', value: 'true', domain: 'localhost', path: '/' }]);
  });

  test('Calendar route', async ({ page }) => {
    // Using programming redirect which goes to the active season
    await page.goto('/season/programming');
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });

  test('Dashboard route', async ({ page }) => {
    await page.goto('/business/dashboard');
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });

  test('Messages route', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });
});
