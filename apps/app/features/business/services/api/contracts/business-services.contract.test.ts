// Test de CONTRATO — business/services (listado / alta / patch / borrado).
//
// Verifica golden parse del listado, `.strict()` en respuesta + item, y los dos
// request schemas (create / update) con casos válido + inválido. El POST lo
// construye el handler sin fixture; aquí basta validar el request. LEAN, sin red.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/business-services.json';
import {
  BusinessServiceSchema,
  BusinessServicesResponseSchema,
  CreateServiceRequestSchema,
  UpdateServiceRequestSchema,
} from './business-services.contract';

describe('contrato business/services', () => {
  it('golden: el fixture parsea BusinessServicesResponseSchema sin lanzar', () => {
    expect(() => BusinessServicesResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada servicio del fixture parsea BusinessServiceSchema', () => {
    const parsed = BusinessServicesResponseSchema.parse(fixture);
    for (const service of parsed.services) {
      expect(() => BusinessServiceSchema.parse(service)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = BusinessServicesResponseSchema.parse(fixture);
    expect(() => BusinessServicesResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un servicio lanza', () => {
    const service = BusinessServicesResponseSchema.parse(fixture).services[0];
    expect(() => BusinessServiceSchema.parse({ ...service, __extra: 1 })).toThrow();
  });

  it('request: CreateServiceRequest válido pasa', () => {
    expect(() =>
      CreateServiceRequestSchema.parse({
        name: 'Plan 5k',
        description: 'Plan de 8 semanas',
        priceCents: 4900,
        currency: 'EUR',
        billingPeriod: 'one_time',
        active: true,
      }),
    ).not.toThrow();
  });

  it('request: CreateServiceRequest sin name lanza', () => {
    expect(() =>
      CreateServiceRequestSchema.parse({
        description: 'falta name',
        priceCents: 4900,
        currency: 'EUR',
        billingPeriod: 'monthly',
        active: true,
      }),
    ).toThrow();
  });

  it('request: CreateServiceRequest con currency de longitud inválida lanza', () => {
    expect(() =>
      CreateServiceRequestSchema.parse({
        name: 'Plan 5k',
        description: 'x',
        priceCents: 4900,
        currency: 'EURO',
        billingPeriod: 'monthly',
        active: true,
      }),
    ).toThrow();
  });

  it('request: UpdateServiceRequest parcial válido pasa', () => {
    expect(() => UpdateServiceRequestSchema.parse({ active: false })).not.toThrow();
  });

  it('request: UpdateServiceRequest con clave extra lanza (.strict())', () => {
    expect(() => UpdateServiceRequestSchema.parse({ active: false, __extra: 1 })).toThrow();
  });
});
