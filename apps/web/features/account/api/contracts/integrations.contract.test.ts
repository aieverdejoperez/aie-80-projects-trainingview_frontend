// Test de CONTRATO — account/integrations.contract.ts (Garmin/Strava/AppleHealth/...).
//
// FE-first (transport-mock). integrations.json lleva `_mock_id` que el handler quita con
// stripMeta() antes de responder → aquí replicamos stripMeta para validar la shape servida.
//
//  · golden — stripMeta(integrations.json) parsea IntegrationsListSchema; cada item OK.
//  · strict — clave extra lanza.
// disconnect / oauth-start usan schemas privados (no exportados) → no se importan aquí.
// LEAN, sin red/MSW.

import { describe, expect, it } from "vitest";

import integrationsFixture from "../mocks/fixtures/integrations.json";
import {
	IntegrationSchema,
	IntegrationsListSchema,
} from "./integrations.contract";

function stripMeta<T extends Record<string, unknown>>(
	obj: T,
): Omit<T, "_mock_id" | "_contract"> {
	const { _mock_id, _contract, ...rest } = obj;
	return rest;
}

const integrationsServed = stripMeta(integrationsFixture);

describe("contrato account/integrations", () => {
	it("golden: stripMeta(integrations.json) parsea IntegrationsListSchema", () => {
		expect(() =>
			IntegrationsListSchema.parse(integrationsServed),
		).not.toThrow();
	});

	it("golden: cada integración parsea IntegrationSchema", () => {
		const parsed = IntegrationsListSchema.parse(integrationsServed);
		expect(parsed.integrations.length).toBeGreaterThan(0);
		for (const integration of parsed.integrations) {
			expect(() => IntegrationSchema.parse(integration)).not.toThrow();
		}
	});

	it("strict: una clave extra en la lista lanza", () => {
		const valid = IntegrationsListSchema.parse(integrationsServed);
		expect(() =>
			IntegrationsListSchema.parse({ ...valid, __extra: 1 }),
		).toThrow();
	});

	it("strict: una clave extra en una integración lanza", () => {
		const integration =
			IntegrationsListSchema.parse(integrationsServed).integrations[0];
		expect(() =>
			IntegrationSchema.parse({ ...integration, __extra: 1 }),
		).toThrow();
	});

	it("rechaza un provider fuera del enum canónico", () => {
		const integration =
			IntegrationsListSchema.parse(integrationsServed).integrations[0];
		expect(() =>
			IntegrationSchema.parse({ ...integration, provider: "fitbit" }),
		).toThrow();
	});
});
