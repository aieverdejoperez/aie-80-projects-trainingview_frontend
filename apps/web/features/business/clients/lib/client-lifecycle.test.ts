// Reglas del ciclo de vida del cliente. Se testean aparte del view porque son
// decisiones de NEGOCIO: qué es un candidato a subir de plan y cuánto vale al mes un
// plan trimestral no puede depender de cómo se pinte la tabla.

import { describe, expect, it } from "vitest";

import type { BusinessClient } from "../api/contracts/business-clients.contract";
import {
	LIFECYCLE_ORDER,
	isUpsellCandidate,
	monthlyPriceCents,
	seniorityMonths,
	visibleRisk,
} from "./client-lifecycle";

function client(overrides: Partial<BusinessClient> = {}): BusinessClient {
	return {
		id: "cli_test",
		name: "Cliente Prueba",
		email: "cliente@example.com",
		avatarUrl: null,
		status: "active",
		plan: "Coaching mensual",
		planPriceCents: 9000,
		billingCycle: "monthly",
		joinedAtUtc: "2025-08-01T00:00:00+00:00",
		renewsOnUtc: "2026-09-01T00:00:00+00:00",
		lastActivityUtc: "2026-08-06T00:00:00+00:00",
		lifetimeValueCents: 90000,
		churnRisk: "low",
		sessionsLast30: 14,
		...overrides,
	};
}

describe("client-lifecycle", () => {
	it("el embudo va de lead a baja, en ese orden", () => {
		expect(LIFECYCLE_ORDER).toEqual([
			"lead",
			"trial",
			"active",
			"paused",
			"churned",
		]);
	});

	it("normaliza el precio del plan a euros/mes según la periodicidad", () => {
		expect(
			monthlyPriceCents(
				client({ planPriceCents: 9000, billingCycle: "monthly" }),
			),
		).toBe(9000);
		expect(
			monthlyPriceCents(
				client({ planPriceCents: 24000, billingCycle: "quarterly" }),
			),
		).toBe(8000);
		expect(
			monthlyPriceCents(
				client({ planPriceCents: 96000, billingCycle: "yearly" }),
			),
		).toBe(8000);
		// Un pago único no se repite: no aporta ingreso recurrente.
		expect(
			monthlyPriceCents(
				client({ planPriceCents: 30000, billingCycle: "one_off" }),
			),
		).toBe(0);
		expect(
			monthlyPriceCents(client({ planPriceCents: null, billingCycle: null })),
		).toBe(0);
	});

	it("cuenta la antigüedad en meses cumplidos desde el alta", () => {
		const now = new Date("2026-08-07T00:00:00Z");
		expect(seniorityMonths("2025-08-01T00:00:00+00:00", now)).toBe(12);
		expect(seniorityMonths("2026-08-01T00:00:00+00:00", now)).toBe(0);
	});

	it("marca como candidato a subir de plan al activo sin riesgo que entrena mucho y paga poco", () => {
		expect(isUpsellCandidate(client())).toBe(true);
		// Entrena poco: el plan le sobra, no le falta.
		expect(isUpsellCandidate(client({ sessionsLast30: 4 }))).toBe(false);
		// Ya paga la gama alta: no hay a dónde subirlo.
		expect(isUpsellCandidate(client({ planPriceCents: 15000 }))).toBe(false);
		// Con riesgo de fuga no se le sube el precio, se le retiene.
		expect(isUpsellCandidate(client({ churnRisk: "high" }))).toBe(false);
		expect(isUpsellCandidate(client({ status: "paused" }))).toBe(false);
	});

	it("no muestra riesgo donde no hay nada que retener (lead y baja)", () => {
		expect(
			visibleRisk(client({ status: "lead", churnRisk: "medium" })),
		).toBeNull();
		expect(
			visibleRisk(client({ status: "churned", churnRisk: "high" })),
		).toBeNull();
		expect(visibleRisk(client({ status: "paused", churnRisk: "high" }))).toBe(
			"high",
		);
	});
});
