// Tests de contrato — my-team (GET planning/my-team → { members: TeamMember[], teamName? }).
// FRONTEND-FIRST (TV-699): el fixture my-team.json ES la spec. Sin request Zod
// → solo golden + strict.

import { describe, expect, it } from 'vitest';

import myTeamFx from '../mocks/fixtures/my-team.json';
import { MyTeamResponseSchema, TeamMemberSchema } from './my-team.contract';

describe('contrato my-team', () => {
  // ─── Test 1 · golden ───────────────────────────────────────────────────────
  it('el fixture my-team parsea contra MyTeamResponseSchema', () => {
    expect(() => MyTeamResponseSchema.parse(myTeamFx)).not.toThrow();
  });

  // ─── Test 2 · strict: clave inesperada en el wrapper lanza ─────────────────
  it('rechaza una clave inesperada en la respuesta (strict muerde)', () => {
    const valid = MyTeamResponseSchema.parse(myTeamFx);
    expect(() => MyTeamResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // ─── Test 2-bis · strict: clave inesperada en un miembro lanza ─────────────
  it('rechaza una clave inesperada en un TeamMember (strict muerde)', () => {
    const [first] = MyTeamResponseSchema.parse(myTeamFx).members;
    expect(() => TeamMemberSchema.parse({ ...first, __extra: 1 })).toThrow();
  });

  it('rechaza un TeamMember con role fuera del enum', () => {
    const [first] = MyTeamResponseSchema.parse(myTeamFx).members;
    expect(() => TeamMemberSchema.parse({ ...first, role: 'manager' })).toThrow();
  });
});
