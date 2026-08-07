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

  // ─── La unión discriminada es el punto del contrato ───────────────────────
  // Si estos pasaran, volveríamos al objeto plano con todo opcional: un fisio con
  // cumplimiento y un atleta con especialidad, datos que no significan nada y que la
  // pantalla tendría que ignorar en tiempo de render.
  it('rechaza un miembro de staff con campos de atleta', () => {
    const staff = MyTeamResponseSchema.parse(myTeamFx).members.find((m) => m.role === 'staff');
    expect(staff).toBeDefined();
    expect(() =>
      TeamMemberSchema.parse({
        ...staff,
        compliance: { completed: 3, planned: 4, windowDays: 28 },
      }),
    ).toThrow();
  });

  it('rechaza un atleta con la especialidad del staff', () => {
    const athlete = MyTeamResponseSchema.parse(myTeamFx).members.find((m) => m.role === 'athlete');
    expect(athlete).toBeDefined();
    expect(() => TeamMemberSchema.parse({ ...athlete, specialty: 'Fisioterapeuta' })).toThrow();
  });

  it('exige el permiso sobre el plan en un coach asistente', () => {
    const assistant = MyTeamResponseSchema.parse(myTeamFx).members.find(
      (m) => m.role === 'assistant_coach',
    );
    expect(assistant).toBeDefined();
    const { permission: _omitted, ...withoutPermission } = assistant as { permission: unknown };
    expect(() => TeamMemberSchema.parse(withoutPermission)).toThrow();
  });

  it('el fixture trae un nombre traducido por cada deporte', () => {
    // El `code` ("trailrunning") no se enseña nunca: la pantalla pinta `sportLabels`.
    for (const member of MyTeamResponseSchema.parse(myTeamFx).members) {
      if (member.role === 'staff') continue;
      expect(member.sportLabels).toHaveLength(member.sports.length);
    }
  });

  it('toda invitación pendiente dice cuándo caduca', () => {
    // Una invitación sin caducidad no se puede gestionar: no se sabe si reenviarla.
    const pending = MyTeamResponseSchema.parse(myTeamFx).members.filter(
      (m) => m.status === 'invited',
    );
    expect(pending.length).toBeGreaterThan(0);
    for (const member of pending) {
      expect(member.expiresAtUtc).toBeDefined();
      expect(member.email).toBeDefined();
    }
  });
});
