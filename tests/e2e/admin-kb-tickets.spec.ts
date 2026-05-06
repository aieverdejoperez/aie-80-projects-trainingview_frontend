import { expect, test, type Page } from '@playwright/test';

// E2E · R025 EJ-14 · Knowledge Base (R025.C16) + Tickets (R025.C17).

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

test.describe('R025 · EJ-14 KB (R025.C16)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/kb');
    await page.locator('[data-component-id="CMP-R025.C16-ArticleList"]').waitFor({ timeout: 5000 });
  });

  test('render · 8 artículos + métricas + editor', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C16-Metrics"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C16-ArticleItem-"]'),
    ).toHaveCount(8);
    await expect(page.locator('[data-component-id="CMP-R025.C16-Editor"]')).toBeVisible();
  });

  test('filter status=draft · 2 artículos', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C16-StatusFilter"]')
      .selectOption('draft');
    await expect(
      page.locator('[data-component-id^="CMP-R025.C16-ArticleItem-"]'),
    ).toHaveCount(2);
  });

  test('search · subset por título', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C16-Search"]').fill('garmin');
    await expect
      .poll(async () =>
        page.locator('[data-component-id^="CMP-R025.C16-ArticleItem-"]').count(),
      )
      .toBeLessThan(8);
  });

  test('publish draft · botón cambia tras publicar', async ({ page }) => {
    // Click sobre kb-007 (draft)
    await page.locator('[data-component-id="CMP-R025.C16-ArticleItem-kb-007"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C16-PublishBtn"]'),
    ).toBeVisible();
    await page.locator('[data-component-id="CMP-R025.C16-PublishBtn"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C16-PublishBtn"]'),
    ).not.toBeVisible({ timeout: 3000 });
    await expect(
      page.locator('[data-component-id="CMP-R025.C16-UnpublishBtn"]'),
    ).toBeVisible();
  });

  test('edit article · save persiste', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C16-ArticleItem-kb-001"]').click();
    await page.locator('[data-component-id="CMP-R025.C16-EditBtn"]').click();

    const titleInput = page.locator('[data-component-id="CMP-R025.C16-TitleInput"]');
    await expect(titleInput).toBeVisible();
    await titleInput.fill('Cómo empezar con TrainingView (actualizado)');

    await page.locator('[data-component-id="CMP-R025.C16-SaveBtn"]').click();
    // Tras save, editor cierra → SaveBtn desaparece
    await expect(
      page.locator('[data-component-id="CMP-R025.C16-SaveBtn"]'),
    ).not.toBeVisible({ timeout: 3000 });
  });

  test('preview MDX · h1 + lista renderizan', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C16-ArticleItem-kb-002"]').click();
    const preview = page.locator('[data-component-id="CMP-R025.C16-PreviewStatic"]');
    await expect(preview).toBeVisible();
    await expect(preview.locator('h1')).toBeVisible();
    await expect(preview.locator('ol')).toBeVisible();
  });
});

test.describe('R025 · EJ-14 Tickets (R025.C17)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/tickets');
    await page.locator('[data-component-id="CMP-R025.C17-Inbox"]').waitFor({ timeout: 5000 });
  });

  test('render · 10 tickets + métricas + 4 plantillas', async ({ page }) => {
    await expect(page.locator('[data-component-id="CMP-R025.C17-Metrics"]')).toBeVisible();
    await expect(
      page.locator('[data-component-id^="CMP-R025.C17-TicketItem-"]'),
    ).toHaveCount(10);
    await expect(
      page.locator('[data-component-id^="CMP-R025.C17-Template-"]'),
    ).toHaveCount(4);
  });

  test('filter priority=p1_critical · 2 tickets', async ({ page }) => {
    await page
      .locator('[data-component-id="CMP-R025.C17-PriorityFilter"]')
      .selectOption('p1_critical');
    await expect(
      page.locator('[data-component-id^="CMP-R025.C17-TicketItem-"]'),
    ).toHaveCount(2);
  });

  test('SLA breach · color rojo en tkt-003 + tkt-006', async ({ page }) => {
    const t3 = page.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-003"]');
    await expect(t3.locator('[data-sla-state="red"]')).toBeVisible();

    const t6 = page.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-006"]');
    await expect(t6.locator('[data-sla-state="red"]')).toBeVisible();
  });

  test('select ticket · timeline mensajes + reply box', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-002"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C17-Messages"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-component-id="CMP-R025.C17-ReplyTextarea"]'),
    ).toBeVisible();
  });

  test('apply template · pre-rellena reply', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-001"]').click();
    await page.locator('[data-component-id="CMP-R025.C17-Template-tpl-001"]').click();
    const textarea = page.locator('[data-component-id="CMP-R025.C17-ReplyTextarea"]');
    await expect(textarea).not.toBeEmpty();
  });

  test('linked KB + dev issue · badges visibles tkt-003', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-003"]').click();
    await expect(
      page.locator('[data-component-id="CMP-R025.C17-DevIssue"]'),
    ).toContainText(/TV-1247/);
  });

  test('send reply · mensaje aparece en timeline', async ({ page }) => {
    await page.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-001"]').click();
    const initialCount = await page
      .locator('[data-component-id="CMP-R025.C17-Messages"] li')
      .count();

    await page
      .locator('[data-component-id="CMP-R025.C17-ReplyTextarea"]')
      .fill('Investigando · te respondemos en breve.');
    await page.locator('[data-component-id="CMP-R025.C17-SendReplyBtn"]').click();

    await expect
      .poll(async () =>
        page.locator('[data-component-id="CMP-R025.C17-Messages"] li').count(),
      )
      .toBe(initialCount + 1);
  });
});
