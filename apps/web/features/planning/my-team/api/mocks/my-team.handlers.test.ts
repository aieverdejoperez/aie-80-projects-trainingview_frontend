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
type ActivityContract = typeof import('../contracts/member-activity.contract');
let team: TeamContract;
let activity: ActivityContract;

const SLUG = 'planning-anual-triatlon-2026-ample1';

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { myTeamHandlers } = await import('./my-team.handlers');
  team = await import('../contracts/my-team.contract');
  activity = await import('../contracts/member-activity.contract');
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

    // `sample-1` es el id CANÓNICO de la temporada de demo (el mismo que season-list.json;
    // el 12-08 se retiraron los ids inventados tipo «season-triatlon-2026»).
    expect(other.season?.id).not.toBe('sample-1');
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

// ─────────────────────────────────────────────────────────────────────────────
// EL REGISTRO DE UN MIEMBRO — qué ha hecho, y sobre qué temporada
// ─────────────────────────────────────────────────────────────────────────────
//
// Misma doctrina que arriba: el ámbito viaja DENTRO de cada entrada y se sella con la
// temporada realmente pedida. Y quien no tiene registro devuelve lista vacía en vez de
// 404: no tener registro es el estado normal de casi todo el mundo hoy, no un error.

describe('planning/my-team · qué ha hecho cada miembro', () => {
  it('devuelve entradas legibles y cada una dice de qué temporada es', async () => {
    const response = await activity.getTeamMemberActivity('tm-assistant-elena', {
      seasonSlug: SLUG,
    });

    expect(() => activity.TeamMemberActivityResponseSchema.parse(response)).not.toThrow();
    expect(response.memberId).toBe('tm-assistant-elena');
    // Sin esto el resto del test pasa en vacío.
    expect(response.entries.length).toBeGreaterThan(0);

    for (const entry of response.entries) {
      // La fila se lee sin resolver ningún id contra otra petición.
      expect(entry.resourceLabel.length).toBeGreaterThan(0);
      if (entry.scope.kind === 'season') {
        expect(entry.scope.seasonId).toBe('sample-1');
        expect(entry.scope.seasonName).toBe('Planning anual triatlón 2026');
      }
    }
  });

  it('CONTROL · sin temporada no se afirma que nada sea de una temporada', async () => {
    const withSeason = await activity.getTeamMemberActivity('tm-assistant-elena', {
      seasonSlug: SLUG,
    });
    const without = await activity.getTeamMemberActivity('tm-assistant-elena');

    const seasonEntries = (r: typeof without) =>
      r.entries.filter((entry) => entry.scope.kind === 'season');

    // El caso que TIENE que moverse: si estas dos cifras fueran iguales, el parámetro
    // `season` no estaría haciendo nada y este bloque mediría el aire.
    expect(seasonEntries(withSeason).length).toBeGreaterThan(0);
    expect(seasonEntries(without)).toHaveLength(0);
  });

  it('otra temporada, otro ámbito: el fixture no cuela su temporada de demo', async () => {
    const other = await activity.getTeamMemberActivity('tm-assistant-elena', {
      seasonSlug: 'temporada-de-fuerza-zz9k1p',
    });

    for (const entry of other.entries) {
      if (entry.scope.kind === 'season') expect(entry.scope.seasonId).toBe('season-zz9k1p');
    }
  });

  it('quien no tiene registro devuelve lista vacía, no 404', async () => {
    const response = await activity.getTeamMemberActivity('tm-staff-physio', {
      seasonSlug: SLUG,
    });
    expect(response.entries).toHaveLength(0);
    expect(response.hasMore).toBe(false);
  });

  it('el límite recorta y lo DICE (`hasMore`), en vez de mentir con la lista corta', async () => {
    const response = await activity.getTeamMemberActivity('tm-assistant-elena', {
      seasonSlug: SLUG,
      limit: 1,
    });
    expect(response.entries).toHaveLength(1);
    expect(response.hasMore).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// EL ÁMBITO DE LA INVITACIÓN SE GUARDA, no sólo se contesta.
//
// El fallo que cierra: el modal mandaba `scope` con la temporada, el handler lo usaba
// para componer la respuesta del POST y lo tiraba. El miembro quedaba guardado SIN
// temporada, así que un invitado a la temporada A salía en el roster de la B — bajo un
// subtítulo que dice "quién trabaja en ESTA temporada".
//
// El CONTROL del bloque es el último caso: los miembros del fixture NO tienen ámbito y
// tienen que salir en las dos temporadas. Si el filtro se pasara de listo y los quitara,
// ese caso se pone rojo y avisa de que el arreglo rompió el roster de siempre.
// ─────────────────────────────────────────────────────────────────────────────
describe('planning/my-team · la invitación queda ligada a SU temporada', () => {
  const OTRA_SLUG = 'temporada-de-invierno-zzz999';

  it('quien se invita a una temporada NO aparece en el roster de otra', async () => {
    const destino = await team.getMyTeam(SLUG);
    expect(destino.season).not.toBeNull();
    if (!destino.season) return;

    const invited = await team.inviteTeamMember({
      email: 'nuevo.fisio@trainingview.test',
      role: 'staff',
      sports: [],
      specialty: 'Podólogo',
      scope: {
        kind: 'season',
        seasonId: destino.season.id,
        seasonName: destino.season.name,
      },
    });

    const enSuTemporada = await team.getMyTeam(SLUG);
    expect(enSuTemporada.members.some((m) => m.id === invited.id)).toBe(true);

    const enOtraTemporada = await team.getMyTeam(OTRA_SLUG);
    expect(enOtraTemporada.members.some((m) => m.id === invited.id)).toBe(false);

    await team.removeTeamMember(invited.id);
  });

  it('una invitación de ámbito `team` sale en cualquier temporada', async () => {
    const invited = await team.inviteTeamMember({
      email: 'coordinador@trainingview.test',
      role: 'staff',
      sports: [],
      specialty: 'Coordinador',
      scope: { kind: 'team', seasonId: null, seasonName: null },
    });

    for (const slug of [SLUG, OTRA_SLUG]) {
      const roster = await team.getMyTeam(slug);
      expect(roster.members.some((m) => m.id === invited.id)).toBe(true);
    }

    await team.removeTeamMember(invited.id);
  });

  it('CONTROL — los miembros de siempre siguen saliendo en las dos temporadas', async () => {
    const aqui = await team.getMyTeam(SLUG);
    const alla = await team.getMyTeam(OTRA_SLUG);
    expect(aqui.members.length).toBeGreaterThan(0);
    expect(alla.members.map((m) => m.id).sort()).toEqual(aqui.members.map((m) => m.id).sort());
  });
});
