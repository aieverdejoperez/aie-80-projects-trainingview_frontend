// Test de MOCKS + CONTRATO — mi equipo (R015).
//
// Es la BATERÍA DE ACEPTACIÓN de lo que el backend tendrá que implementar. Fija las
// tres reglas sin las cuales el desplegable de "lo que le toca en esta temporada"
// vuelve a ser decoración:
//
//  1. LA TEMPORADA ES UN PARÁMETRO. Sin `?season` no hay temporada y no hay tareas de
//     temporada: no saber de qué temporada me hablan es un resultado legítimo,
//     inventarse una no. Éste es el CONTROL del fichero — si dejara de mover el
//     resultado, todo lo demás pasaría en verde midiendo nada.
//  2. EL ÁMBITO SE SELLA CON LA TEMPORADA PEDIDA, no con la del fixture. Servir las
//     tareas de la temporada de demo bajo el título de otra es el error de R014.
//  3. LAS TAREAS QUE SALEN DE UN CAMPO MUTABLE SE RECALCULAN. Dar permiso de edición a
//     un asistente tiene que APAGAR su tarea "sólo puede leer el plan". Un interruptor
//     que no apaga nada es peor que no tenerlo.
//
// Patrón: server msw/node + imports dinámicos tras fijar la base URL, igual que
// features/permissions/api/mocks/access-grants.handlers.test.ts.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

type TeamContract = typeof import('../contracts/my-team.contract');
let team: TeamContract;

const SLUG = 'planning-anual-triatlon-2026-ample1';

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { myTeamHandlers } = await import('./my-team.handlers');
  team = await import('../contracts/my-team.contract');
  server.use(...myTeamHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => server.close());

describe('planning/my-team · el roster de UNA temporada', () => {
  it('con temporada: contesta cuál es y sella cada tarea con ella', async () => {
    const response = await team.getMyTeam(SLUG);

    expect(() => team.MyTeamResponseSchema.parse(response)).not.toThrow();
    expect(response.season?.slug).toBe(SLUG);

    const tasks = response.members.flatMap((m) => m.tasks);
    // Sin esto el resto del test pasa en vacío.
    expect(tasks.length).toBeGreaterThan(0);
    for (const task of tasks) {
      if (task.scope.kind !== 'season') continue;
      expect(task.scope.seasonId).toBe(response.season?.id);
      expect(task.scope.seasonName).toBe(response.season?.name);
    }
  });

  it('CONTROL · sin temporada no hay temporada NI tareas de temporada', async () => {
    const withSeason = await team.getMyTeam(SLUG);
    const without = await team.getMyTeam();

    expect(without.season).toBeNull();
    expect(without.members.length).toBe(withSeason.members.length);

    const seasonTasks = (r: typeof without) =>
      r.members.flatMap((m) => m.tasks).filter((t) => t.scope.kind === 'season');

    // El caso que TIENE que moverse: si estas dos cifras fueran iguales, el parámetro
    // `season` no estaría haciendo nada y este fichero entero mediría el aire.
    expect(seasonTasks(withSeason).length).toBeGreaterThan(0);
    expect(seasonTasks(without)).toHaveLength(0);
  });

  it('otra temporada, otro ámbito: el fixture no se cuela con su temporada de demo', async () => {
    const other = await team.getMyTeam('temporada-de-fuerza-zz9k1p');

    expect(other.season?.id).not.toBe('season-triatlon-2026');
    for (const task of other.members.flatMap((m) => m.tasks)) {
      if (task.scope.kind === 'season') expect(task.scope.seasonId).toBe(other.season?.id);
    }
  });

  it('quien no ha aceptado sólo tiene una cosa que hacer: entrar', async () => {
    const { members } = await team.getMyTeam(SLUG);
    const invited = members.filter((m) => m.status === 'invited');
    expect(invited.length).toBeGreaterThan(0);

    for (const member of invited) {
      expect(member.tasks).toHaveLength(1);
      expect(member.tasks[0]?.kind).toBe('accept_invite');
      // Sin caducidad la tarea no se puede gestionar: no se sabe si reenviar.
      expect(member.tasks[0]?.dueAtUtc).toBeTruthy();
    }
  });

  it('el permiso plano se declara de ÁMBITO EQUIPO, porque hoy no tiene otro', async () => {
    const { members } = await team.getMyTeam(SLUG);
    const readOnly = members.filter((m) => m.role === 'assistant_coach' && m.permission === 'view');
    expect(readOnly.length).toBeGreaterThan(0);

    for (const member of readOnly) {
      const task = member.tasks.find((t) => t.kind === 'needs_plan_access');
      expect(task).toBeDefined();
      // `TeamAssistant.permission` no lleva temporada: sellarlo como "de esta
      // temporada" sería afirmar un ámbito que el dato no tiene.
      expect(task?.scope.kind).toBe('team');
    }
  });

  it('dar permiso de edición APAGA la tarea de ese asistente', async () => {
    const before = await team.getMyTeam(SLUG);
    const target = before.members.find(
      (m) => m.role === 'assistant_coach' && m.tasks.some((t) => t.kind === 'needs_plan_access'),
    );
    expect(target).toBeDefined();

    await team.updateTeamMemberPermission(target?.id ?? '', 'edit');

    const after = await team.getMyTeam(SLUG);
    const updated = after.members.find((m) => m.id === target?.id);
    expect(updated?.tasks.some((t) => t.kind === 'needs_plan_access')).toBe(false);
  });
});
