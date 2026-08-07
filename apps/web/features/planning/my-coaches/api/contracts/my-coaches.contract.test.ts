// Tests de contrato — my-coaches (GET planning/my-coaches → { coaches: Coach[] }).
// FRONTEND-FIRST (TV-699): el fixture my-coaches.json ES la spec. Sin request Zod
// → solo golden + strict.

import { describe, expect, it } from 'vitest';

import myCoachesFx from '../mocks/fixtures/my-coaches.json';
import { CoachRequestSchema, CoachSchema, MyCoachesResponseSchema } from './my-coaches.contract';

describe('contrato my-coaches', () => {
  // ─── Test 1 · golden ───────────────────────────────────────────────────────
  it('el fixture my-coaches parsea contra MyCoachesResponseSchema', () => {
    expect(() => MyCoachesResponseSchema.parse(myCoachesFx)).not.toThrow();
  });

  // ─── Test 2 · strict: clave inesperada en el wrapper lanza ─────────────────
  it('rechaza una clave inesperada en la respuesta (strict muerde)', () => {
    const valid = MyCoachesResponseSchema.parse(myCoachesFx);
    expect(() => MyCoachesResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // ─── Test 2-bis · strict: clave inesperada en un coach lanza ───────────────
  it('rechaza una clave inesperada en un Coach (strict muerde)', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    expect(() => CoachSchema.parse({ ...first, __extra: 1 })).toThrow();
  });

  it('rechaza un Coach con relationship fuera del enum', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    expect(() => CoachSchema.parse({ ...first, relationship: 'blocked' })).toThrow();
  });

  // ─── `access` es el campo con más peso de la pantalla ──────────────────────
  // Cuatro booleanos OBLIGATORIOS: si uno pudiera llegar ausente, la fila de permisos
  // pintaría "no ve tu salud" sobre un `undefined` que en realidad no sabemos qué es.
  // Un permiso que no se conoce no se puede enseñar como denegado.
  it('exige los cuatro permisos de access', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    const { health: _omitted, ...partial } = first!.access;
    expect(() => CoachSchema.parse({ ...first, access: partial })).toThrow();
  });

  it('rechaza una clave inesperada dentro de access (strict muerde)', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    expect(() =>
      CoachSchema.parse({ ...first, access: { ...first!.access, __extra: true } }),
    ).toThrow();
  });

  it('el fixture trae un nombre traducido por cada deporte', () => {
    // El `code` ("trailrunning") no se enseña nunca: la pantalla pinta `sportLabels`.
    // Si llegaran descuadrados, una baldosa se quedaría sin nombre o al revés.
    for (const coach of MyCoachesResponseSchema.parse(myCoachesFx).coaches) {
      expect(coach.sportLabels).toHaveLength(coach.sports.length);
    }
  });

  it('rechaza una solicitud entrante con clave inesperada (strict muerde)', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).requests;
    expect(() => CoachRequestSchema.parse({ ...first, __extra: 1 })).toThrow();
  });
});
