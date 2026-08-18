import { describe, expect, it } from "vitest";

import { canRequestBackofficeMagicLink, findMockAdmin } from "./mock-fixtures";

describe("canRequestBackofficeMagicLink", () => {
	it("allows known backoffice admins", () => {
		expect(
			canRequestBackofficeMagicLink(
				findMockAdmin("platform.admin@trainingview.test"),
			),
		).toBe(true);
	});

	it("rejects unknown users", () => {
		expect(
			canRequestBackofficeMagicLink(findMockAdmin("unknown@trainingview.test")),
		).toBe(false);
	});
});
