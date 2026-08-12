// Tests de contrato — performance (GET performance/summary).
// FRONTEND-FIRST (gap backend): el fixture performance.json ES la spec ejecutable.
// La respuesta es un objeto agregado. El request (PerformanceRequest) es interfaz
// TS plana (sin Zod) → solo golden + strict.

import { describe, expect, it } from "vitest";

import performanceFx from "../mocks/fixtures/performance.json";
import {
	GoalSchema,
	PerformanceSummaryResponseSchema,
} from "./performance.contract";

describe("contrato performance", () => {
	// ─── Test 1 · golden ───────────────────────────────────────────────────────
	it("el fixture performance parsea contra PerformanceSummaryResponseSchema", () => {
		expect(() =>
			PerformanceSummaryResponseSchema.parse(performanceFx),
		).not.toThrow();
	});

	// ─── Test 2 · strict: clave inesperada en la respuesta lanza ───────────────
	it("rechaza una clave inesperada en la respuesta (strict muerde)", () => {
		const valid = PerformanceSummaryResponseSchema.parse(performanceFx);
		expect(() =>
			PerformanceSummaryResponseSchema.parse({ ...valid, __extra: 1 }),
		).toThrow();
	});

	// ─── Test 2-bis · strict en un sub-esquema anidado (Goal) ──────────────────
	it("rechaza una clave inesperada en un Goal anidado (strict muerde)", () => {
		const [firstGoal] =
			PerformanceSummaryResponseSchema.parse(performanceFx).goals;
		expect(() => GoalSchema.parse({ ...firstGoal, __extra: 1 })).toThrow();
	});

	it("rechaza un Goal con status fuera del enum", () => {
		const [firstGoal] =
			PerformanceSummaryResponseSchema.parse(performanceFx).goals;
		expect(() =>
			GoalSchema.parse({ ...firstGoal, status: "archived" }),
		).toThrow();
	});
});
