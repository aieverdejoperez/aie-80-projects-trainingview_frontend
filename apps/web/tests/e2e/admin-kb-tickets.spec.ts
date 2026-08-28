import { type Page, expect, test } from "@playwright/test";

// E2E · R025 EJ-14 · Knowledge Base (R025.C16) + Tickets (R025.C17).

const ADMIN_PWD = "Test1234!";

async function loginAdmin(page: Page) {
	await page.goto("/admin/login");
	await page
		.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]')
		.waitFor({
			state: "visible",
			timeout: 10000,
		});
	await page.getByLabel(/Email/i).fill("platform.admin@trainingview.test");
	await page.getByLabel(/Password/i).fill(ADMIN_PWD);
	await page
		.locator('[data-component-id="CMP-R-admin.C001-LoginSubmit"]')
		.click();
	await expect(page).toHaveURL(/\/admin\/login\/2fa/);
	const cells = page.locator(
		'[data-component-id="CMP-R-admin.C002-AdminTotpInput"] input',
	);
	for (let i = 0; i < 6; i++) await cells.nth(i).fill("123456"[i] ?? "");
	await expect(page).toHaveURL("/admin/dashboard", { timeout: 5000 });
}

test.describe("R025 · EJ-14 Tickets (R025.C17)", () => {
	test.beforeEach(async ({ page }) => {
		await page.context().clearCookies();
		await loginAdmin(page);
		await page.goto("/admin/tickets");
		await page
			.locator('[data-component-id="CMP-R025.C17-Inbox"]')
			.waitFor({ timeout: 5000 });
	});

	test("render · 10 tickets + métricas + 4 plantillas", async ({ page }) => {
		await expect(
			page.locator('[data-component-id="CMP-R025.C17-Metrics"]'),
		).toBeVisible();
		await expect(
			page.locator('[data-component-id^="CMP-R025.C17-TicketItem-"]'),
		).toHaveCount(10);
		await expect(
			page.locator('[data-component-id^="CMP-R025.C17-Template-"]'),
		).toHaveCount(4);
	});

	test("filter priority=p1_critical · 2 tickets", async ({ page }) => {
		await page
			.locator('[data-component-id="CMP-R025.C17-PriorityFilter"]')
			.selectOption("p1_critical");
		await expect(
			page.locator('[data-component-id^="CMP-R025.C17-TicketItem-"]'),
		).toHaveCount(2);
	});

	test("SLA breach · color rojo en tkt-003 + tkt-006", async ({ page }) => {
		const t3 = page.locator(
			'[data-component-id="CMP-R025.C17-TicketItem-tkt-003"]',
		);
		await expect(t3.locator('[data-sla-state="red"]')).toBeVisible();

		const t6 = page.locator(
			'[data-component-id="CMP-R025.C17-TicketItem-tkt-006"]',
		);
		await expect(t6.locator('[data-sla-state="red"]')).toBeVisible();
	});

	test("select ticket · timeline mensajes + reply box", async ({ page }) => {
		await page
			.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-002"]')
			.click();
		await expect(
			page.locator('[data-component-id="CMP-R025.C17-Messages"]'),
		).toBeVisible();
		await expect(
			page.locator('[data-component-id="CMP-R025.C17-ReplyTextarea"]'),
		).toBeVisible();
	});

	test("apply template · pre-rellena reply", async ({ page }) => {
		await page
			.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-001"]')
			.click();
		await page
			.locator('[data-component-id="CMP-R025.C17-Template-tpl-001"]')
			.click();
		const textarea = page.locator(
			'[data-component-id="CMP-R025.C17-ReplyTextarea"]',
		);
		await expect(textarea).not.toBeEmpty();
	});

	test("linked KB + dev issue · badges visibles tkt-003", async ({ page }) => {
		await page
			.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-003"]')
			.click();
		await expect(
			page.locator('[data-component-id="CMP-R025.C17-DevIssue"]'),
		).toContainText(/TV-1247/);
	});

	test("send reply · mensaje aparece en timeline", async ({ page }) => {
		await page
			.locator('[data-component-id="CMP-R025.C17-TicketItem-tkt-001"]')
			.click();
		const initialCount = await page
			.locator('[data-component-id="CMP-R025.C17-Messages"] li')
			.count();

		await page
			.locator('[data-component-id="CMP-R025.C17-ReplyTextarea"]')
			.fill("Investigando · te respondemos en breve.");
		await page
			.locator('[data-component-id="CMP-R025.C17-SendReplyBtn"]')
			.click();

		await expect
			.poll(async () =>
				page.locator('[data-component-id="CMP-R025.C17-Messages"] li').count(),
			)
			.toBe(initialCount + 1);
	});
});
