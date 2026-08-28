import { type Page, expect, test } from "@playwright/test";

// E2E · R025 EJ-15 · Events (R025.C18) + Tokens + Marketplace (R025.C19).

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

test.describe("R025 · EJ-15 Events (R025.C18)", () => {
	test.beforeEach(async ({ page }) => {
		await page.context().clearCookies();
		await loginAdmin(page);
		await page.goto("/admin/events");
		await page
			.locator('[data-component-id="CMP-R025.C18-Queue"]')
			.waitFor({ timeout: 5000 });
	});

	test("render · 5 eventos pending + métricas + detail", async ({ page }) => {
		await expect(
			page.locator('[data-component-id="CMP-R025.C18-Metrics"]'),
		).toBeVisible();
		await expect(
			page.locator('[data-component-id^="CMP-R025.C18-EventItem-"]'),
		).toHaveCount(5);
		await expect(
			page.locator('[data-component-id="CMP-R025.C18-EventDetail"]'),
		).toBeVisible();
		await expect(
			page.locator('[data-component-id="CMP-R025.C18-EventFacts"]'),
		).toBeVisible();
	});

	test("high risk event · alert visible (evt-001 trail Ibiza)", async ({
		page,
	}) => {
		await page
			.locator('[data-component-id="CMP-R025.C18-EventItem-evt-001"]')
			.click();
		await expect(
			page.locator('[data-component-id="CMP-R025.C18-RiskAlert"]'),
		).toBeVisible();
	});

	test("KYC pending · alert visible (evt-004 organizer KYC pending)", async ({
		page,
	}) => {
		await page
			.locator('[data-component-id="CMP-R025.C18-EventItem-evt-004"]')
			.click();
		await expect(
			page.locator('[data-component-id="CMP-R025.C18-KycAlert"]'),
		).toBeVisible();
	});

	test("approve flow · reason ≥20 chars unlocks confirm", async ({ page }) => {
		await page
			.locator('[data-component-id="CMP-R025.C18-EventItem-evt-003"]')
			.click();
		await page.locator('[data-component-id="CMP-R025.C18-ApproveBtn"]').click();
		const confirm = page.locator(
			'[data-component-id="CMP-R025.C18-ConfirmDecideBtn"]',
		);
		await expect(confirm).toBeDisabled();
		await page
			.locator('[data-component-id="CMP-R025.C18-DecideReasonInput"]')
			.fill(
				"Documentación verificada · seguro RC adjunto · permisos ok · capacity razonable",
			);
		await expect(confirm).toBeEnabled();
		await confirm.click();
		// Tras confirm, evt sale de cola pending → ya no aparece
		await expect(
			page.locator('[data-component-id="CMP-R025.C18-EventItem-evt-003"]'),
		).not.toBeVisible({ timeout: 3000 });
	});
});
