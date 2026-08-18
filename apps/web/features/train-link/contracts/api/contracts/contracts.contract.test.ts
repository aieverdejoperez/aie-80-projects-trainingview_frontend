// Test de CONTRATO — train-link/contracts (contratos coach↔atleta).
//
// "contract" aquí es el dominio (acuerdo), no el contrato Zod de transporte.
// Verifica golden parse del listado + parse de cada item + `.strict()`. LEAN.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/contracts.json';
import { CoachingContractSchema, ContractsResponseSchema } from './contracts.contract';

describe('contrato train-link/contracts', () => {
  it('golden: el fixture parsea ContractsResponseSchema sin lanzar', () => {
    expect(() => ContractsResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada contrato del fixture parsea CoachingContractSchema', () => {
    const parsed = ContractsResponseSchema.parse(fixture);
    for (const contract of parsed.contracts) {
      expect(() => CoachingContractSchema.parse(contract)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = ContractsResponseSchema.parse(fixture);
    expect(() => ContractsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un contrato lanza', () => {
    const contract = ContractsResponseSchema.parse(fixture).contracts[0];
    expect(() => CoachingContractSchema.parse({ ...contract, __extra: 1 })).toThrow();
  });
});
