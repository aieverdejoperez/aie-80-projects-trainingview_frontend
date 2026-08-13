// Test de CONTRATO — business/clients (listado / detalle / patch).
//
// Verifica alineación contrato Zod ↔ fixture MSW (spec ejecutable): el fixture
// parsea el response schema, el item de detalle parsea su schema, los schemas
// son `.strict()`, y el request de PATCH valida bien/mal. Además comprueba que el
// `summary` que declara el servidor CUADRA con la lista: un embudo que no suma es
// peor que no tener embudo. LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/business-clients.json';
import {
  BusinessClientSchema,
  BusinessClientsResponseSchema,
  ClientStatusSchema,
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

  it('ciclo de vida: el enum cubre los cinco pasos, en orden de embudo', () => {
    expect(ClientStatusSchema.options).toEqual(['lead', 'trial', 'active', 'paused', 'churned']);
  });

  it('coherencia: el summary del servidor cuadra con los clientes de la lista', () => {
    const { clients, summary } = BusinessClientsResponseSchema.parse(fixture);
    expect(summary.total).toBe(clients.length);
    for (const status of ClientStatusSchema.options) {
      expect(summary[status]).toBe(clients.filter((c) => c.status === status).length);
    }
    expect(summary.atRisk).toBe(clients.filter((c) => c.churnRisk === 'high').length);
  });

  it('coherencia: un lead no tiene plan ni precio (todavía no es dinero)', () => {
    const { clients } = BusinessClientsResponseSchema.parse(fixture);
    for (const lead of clients.filter((c) => c.status === 'lead')) {
      expect(lead.plan).toBeNull();
      expect(lead.planPriceCents).toBeNull();
      expect(lead.billingCycle).toBeNull();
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

  it('strict: un churnRisk desconocido lanza', () => {
    const client = BusinessClientsResponseSchema.parse(fixture).clients[0];
    expect(() => BusinessClientSchema.parse({ ...client, churnRisk: 'extreme' })).toThrow();
  });

  it('request: UpdateClientRequest válido (status + plan + riesgo) pasa', () => {
    expect(() =>
      UpdateClientRequestSchema.parse({
        status: 'paused',
        plan: 'Coaching mensual',
        churnRisk: 'high',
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
