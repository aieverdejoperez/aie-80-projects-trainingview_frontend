// Test de CONTRATO — train-link/config (GET leer · PATCH actualizar).
//
// Respuesta de objeto directo (el response schema ES el config schema). Verifica
// golden parse, `.strict()`, y el request de PATCH (partial + strict). LEAN.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/config.json';
import {
  TrainLinkConfigResponseSchema,
  UpdateTrainLinkConfigRequestSchema,
} from './config.contract';

describe('contrato train-link/config', () => {
  it('golden: el fixture parsea TrainLinkConfigResponseSchema sin lanzar', () => {
    expect(() => TrainLinkConfigResponseSchema.parse(fixture)).not.toThrow();
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = TrainLinkConfigResponseSchema.parse(fixture);
    expect(() => TrainLinkConfigResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('request: PATCH parcial válido (solo hourlyRateCents) pasa', () => {
    expect(() => UpdateTrainLinkConfigRequestSchema.parse({ hourlyRateCents: 6000 })).not.toThrow();
  });

  it('request: PATCH vacío pasa (partial)', () => {
    expect(() => UpdateTrainLinkConfigRequestSchema.parse({})).not.toThrow();
  });

  it('request: PATCH con tipo inválido (acceptingClients string) lanza', () => {
    expect(() => UpdateTrainLinkConfigRequestSchema.parse({ acceptingClients: 'yes' })).toThrow();
  });

  it('request: PATCH con clave extra lanza (.strict())', () => {
    expect(() =>
      UpdateTrainLinkConfigRequestSchema.parse({
        hourlyRateCents: 6000,
        __extra: 1,
      }),
    ).toThrow();
  });
});
