// Test de CONTRATO — business/clients (listado / detalle / patch).
//
// Verifica alineación contrato Zod ↔ fixture MSW (spec ejecutable): el fixture
// parsea el response schema, el item de detalle parsea su schema, los schemas
// son `.strict()`, y el request de PATCH valida bien/mal. LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/business-clients.json';
import {
  BusinessClientSchema,
  BusinessClientsResponseSchema,
  UpdateClientRequestSchema,
} from './business-clients.contract';

describe('contrato business/clients', () => {
  it('golden: el fixture parsea BusinessClientsResponseSchema sin lanzar', () => {
    expect(() => BusinessClientsResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada cliente del fixture parsea BusinessClientSchema (shape de detalle)', () => {
    const parsed = BusinessClientsResponseSchema.parse(fixture);
    for (const client of parsed.clients) {
      expect(() => BusinessClientSchema.parse(client)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = BusinessClientsResponseSchema.parse(fixture);
    expect(() => BusinessClientsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un cliente lanza', () => {
    const client = BusinessClientsResponseSchema.parse(fixture).clients[0];
    expect(() => BusinessClientSchema.parse({ ...client, __extra: 1 })).toThrow();
  });

  it('request: UpdateClientRequest válido (status + plan) pasa', () => {
    expect(() =>
      UpdateClientRequestSchema.parse({
        status: 'paused',
        plan: 'Coaching mensual',
      }),
    ).not.toThrow();
  });

  it('request: UpdateClientRequest vacío pasa (todos los campos opcionales)', () => {
    expect(() => UpdateClientRequestSchema.parse({})).not.toThrow();
  });

  it('request: UpdateClientRequest con status inválido lanza', () => {
    expect(() => UpdateClientRequestSchema.parse({ status: 'archived' })).toThrow();
  });

  it('request: UpdateClientRequest con clave extra lanza (.strict())', () => {
    expect(() => UpdateClientRequestSchema.parse({ status: 'active', __extra: 1 })).toThrow();
  });
});
