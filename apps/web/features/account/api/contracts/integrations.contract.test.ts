// Test de CONTRATO — account/integrations.contract.ts (Garmin/Strava/AppleHealth/...).
//
// FE-first (transport-mock). El handler hace DOS cosas antes de responder: quita el
// `_mock_id` con `stripMeta()` y convierte los «cuánto hace» del fixture en instantes con
// `conFechasVivas()`. Aquí se recorren LAS DOS, porque lo que hay que validar es lo que
// viaja, no lo que está escrito en el JSON.
//
// Antes esto parseaba el fixture crudo, y por eso se puso en rojo en cuanto el fixture dejó
// de guardar `lastSyncAt` clavado en 2024: el test protegía la forma del fichero, no la del
// contrato. Un golden que no pasa por el handler comprueba media cadena.
//
//  · golden — lo que el handler sirve parsea IntegrationsListSchema; cada item OK.
//  · strict — clave extra lanza.
// disconnect / oauth-start usan schemas privados (no exportados) → no se importan aquí.
// LEAN, sin red/MSW.

import { describe, expect, it } from "vitest";

import { conFechasVivas } from "../mocks/handlers";
import integrationsFixture from "../mocks/fixtures/integrations.json";
import {
	IntegrationSchema,
	IntegrationsListSchema,
} from "./integrations.contract";

function stripMeta<T extends Record<string, unknown>>(
	obj: T,
): Omit<T, "_mockId" | "_contract"> {
	const { _mockId, _contract, ...rest } = obj;
	return rest;
}

const integrationsServed = conFechasVivas(stripMeta(integrationsFixture));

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
