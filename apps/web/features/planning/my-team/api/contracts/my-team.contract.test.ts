// Tests de contrato — my-team (GET planning/my-team → { members: TeamMember[], teamName? }).
// FRONTEND-FIRST (TV-699): el fixture my-team.json ES la spec. Sin request Zod
// → solo golden + strict.

import { describe, expect, it } from 'vitest';

import myTeamFx from '../mocks/fixtures/my-team.json';
import {
  InviteTeamMemberRequestSchema,
  MyTeamResponseSchema,
  TeamMemberSchema,
  TeamScopeSchema,
  TeamTaskSchema,
} from './my-team.contract';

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
    const { permission: _omitted, ...withoutPermission } = assistant as {
      permission: unknown;
    };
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

  // ─── El ÁMBITO, que es lo que R014 pagó caro por no tener ─────────────────
  //
  // Sin estos tres, `scope` es un campo decorativo: se puede mandar una tarea que dice
  // "de una temporada" sin decir cuál, y la pantalla la pinta bajo el título de la
  // temporada que estés mirando. Es exactamente el error de `my-coaches`.

  it('un ámbito de temporada tiene que decir QUÉ temporada', () => {
    expect(() =>
      TeamScopeSchema.parse({
        kind: 'season',
        seasonId: null,
        seasonName: null,
      }),
    ).toThrow();
    expect(() =>
      TeamScopeSchema.parse({
        kind: 'season',
        seasonId: 'season-x',
        seasonName: 'X',
      }),
    ).not.toThrow();
    // El ámbito de equipo sí puede no llevar temporada: es lo que significa.
    expect(() => TeamScopeSchema.parse({ kind: 'team' })).not.toThrow();
  });

  it('una tarea NO puede viajar sin ámbito', () => {
    const task = { id: 't1', kind: 'complete_sessions', count: 3 };
    expect(() => TeamTaskSchema.parse(task)).toThrow();
    expect(() =>
      TeamTaskSchema.parse({
        ...task,
        scope: { kind: 'season', seasonId: 'season-x', seasonName: 'X' },
      }),
    ).not.toThrow();
  });

  it('rechaza una clase de tarea que no está en el vocabulario', () => {
    // Una tarea sin productor entra por aquí: nombre plausible, cero datos detrás.
    expect(() =>
      TeamTaskSchema.parse({
        id: 't1',
        kind: 'pending_review',
        scope: { kind: 'team' },
      }),
    ).toThrow();
  });

  it('las tareas del fixture llevan todas su ámbito y su cuenta cuando la afirman', () => {
    const members = MyTeamResponseSchema.parse(myTeamFx).members;
    const tasks = members.flatMap((m) => m.tasks);
    // CONTROL: si el fixture se queda sin tareas, todo lo de abajo pasa en vacío.
    expect(tasks.length).toBeGreaterThan(0);
    for (const task of tasks) {
      if (task.scope.kind === 'season') expect(task.scope.seasonId).toBeTruthy();
      // `count` es "cuántas", nunca cero: cero es no tener la tarea.
      if (task.count !== null) expect(task.count).toBeGreaterThan(0);
    }
    // Y la que se cuenta, se cuenta: sin esto un `count: null` colado pasaría de largo.
    const counted = tasks.filter((t) => t.kind === 'complete_sessions');
    expect(counted.length).toBeGreaterThan(0);
    for (const task of counted) expect(task.count).not.toBeNull();
  });

  it('el fixture declara a qué temporada contesta', () => {
    const parsed = MyTeamResponseSchema.parse(myTeamFx);
    expect(parsed.season).not.toBeNull();
    // Toda tarea de temporada del fixture apunta a ESA temporada y no a otra.
    for (const task of parsed.members.flatMap((m) => m.tasks)) {
      if (task.scope.kind === 'season') expect(task.scope.seasonId).toBe(parsed.season?.id);
    }
  });

  it('una invitación tiene que decir a qué se invita', () => {
    const body = {
      email: 'a@b.com',
      role: 'athlete' as const,
      sports: ['triatlon'],
    };
    // Sin `scope` no compila y no parsea: al aceptar no habría dónde caer.
    expect(() => InviteTeamMemberRequestSchema.parse(body)).toThrow();
    expect(() =>
      InviteTeamMemberRequestSchema.parse({
        ...body,
        scope: { kind: 'season', seasonId: 'season-x', seasonName: 'X' },
      }),
    ).not.toThrow();
  });
});
