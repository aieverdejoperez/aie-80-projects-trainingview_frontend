// Test de CONTRATO — social-training/groups (descubrir grupos + membresía).
//
// Verifica golden parse del listado + parse de cada TrainingGroup + `.strict()`,
// y el response de mutación (join/leave devuelve el grupo actualizado). LEAN.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/groups.json';
import {
  GroupMembershipResponseSchema,
  TrainingGroupSchema,
  TrainingGroupsResponseSchema,
} from './groups.contract';

describe('contrato social-training/groups', () => {
  it('golden: el fixture parsea TrainingGroupsResponseSchema sin lanzar', () => {
    expect(() => TrainingGroupsResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada grupo del fixture parsea TrainingGroupSchema', () => {
    const parsed = TrainingGroupsResponseSchema.parse(fixture);
    for (const group of parsed.groups) {
      expect(() => TrainingGroupSchema.parse(group)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = TrainingGroupsResponseSchema.parse(fixture);
    expect(() => TrainingGroupsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un grupo lanza', () => {
    const group = TrainingGroupsResponseSchema.parse(fixture).groups[0];
    expect(() => TrainingGroupSchema.parse({ ...group, __extra: 1 })).toThrow();
  });

  it('mutación: el response de join/leave parsea con el grupo actualizado', () => {
    const group = TrainingGroupsResponseSchema.parse(fixture).groups[0]!;
    expect(() =>
      GroupMembershipResponseSchema.parse({
        group: { ...group, isMember: !group.isMember },
      }),
    ).not.toThrow();
  });

  it('strict: una clave extra en el response de membresía lanza', () => {
    const group = TrainingGroupsResponseSchema.parse(fixture).groups[0];
    expect(() => GroupMembershipResponseSchema.parse({ group, __extra: 1 })).toThrow();
  });
});
