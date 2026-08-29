import { expect, test } from '@playwright/test';

test.describe('Landing Pages Smoke Tests', () => {
  const routes = [
    { name: 'Home', path: '/es' },
    { name: 'Blog Hub', path: '/es/blog' },
  ];

  for (const route of routes) {
    test(`should load ${route.name} successfully`, async ({ page }) => {
      const response = await page.goto(route.path);

      expect(response?.status()).toBe(200);

      // Verify the header and footer are present (they disappear on RootError)
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('footer')).toBeVisible();
    });
  }
});
