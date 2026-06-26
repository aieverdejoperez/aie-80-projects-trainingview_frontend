// Tests de contrato — my-coaches (GET planning/my-coaches → { coaches: Coach[] }).
// FRONTEND-FIRST (TV-699): el fixture my-coaches.json ES la spec. Sin request Zod
// → solo golden + strict.

import { describe, expect, it } from 'vitest';

import myCoachesFx from '../mocks/fixtures/my-coaches.json';
import { CoachSchema, MyCoachesResponseSchema } from './my-coaches.contract';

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
});
