// MSW handlers — MI EQUIPO (planning · R015).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los endpoints de features/planning/my-team/api/contracts/my-team.contract.ts
// (FRONTEND-FIRST: ninguno existe todavía en backend):
//   GET    planning/my-team?season={slug}
//   POST   planning/my-team/invitations
//   POST   planning/my-team/invitations/:id/resend
//   PATCH  planning/my-team/members/:id
//   DELETE planning/my-team/members/:id
//
// EL MOCK GUARDA ESTADO (`state`, en memoria de la pestaña): invitar añade la fila,
// cambiar el permiso la cambia y quitar a alguien lo quita. Una pantalla cuyas
// acciones devuelven 200 sin cambiar nada no se puede revisar.
//
// DE DÓNDE SALEN LAS TAREAS, QUE ES LA PARTE QUE IMPORTA
//
// Dos orígenes distintos y a propósito:
//
//  · DERIVADAS DEL ESTADO VIVO (`accept_invite`, `needs_plan_access`). Se recalculan en
//    cada respuesta a partir de `status` y `permission`, que son campos que las
//    mutaciones de esta misma pantalla CAMBIAN. Si estuvieran congeladas en el fixture,
//    darle permiso de edición a un asistente dejaría su tarea "sólo puede leer el plan"
//    en pantalla para siempre: un interruptor que no apaga nada.
//  · DECLARADAS EN EL FIXTURE (`complete_sessions`, `needs_plan`). Nada de esta pantalla
//    las mueve —no se completan sesiones desde un roster— y no hay productor en el
//    cliente, así que el fixture ES la spec de lo que el backend tendrá que contar.
//
// Y el ámbito se re-sella con la temporada REALMENTE pedida (`rescope`), igual que las
// fechas se re-anclan con `fresh`: si no, el fixture serviría las tareas de su temporada
// de demo bajo el título de la que estés mirando.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type {
  TeamActorRef,
  TeamMemberAction,
  TeamMemberChange,
} from '../contracts/member-activity.contract';
import type {
  TeamMember,
  TeamPermission,
  TeamScope,
  TeamSeasonRef,
  TeamTask,
} from '../contracts/my-team.contract';
import memberActivityFx from './fixtures/member-activity.json';
import myTeamFx from './fixtures/my-team.json';

const API = getApiBaseUrl();

/**
 * Mismo criterio que en my-coaches: el fixture está anclado a una fecha fija para que
 * el test de contrato lo parsee tal cual, y aquí se desplazan las fechas VIVAS —última
 * actividad, próxima sesión, invitaciones— por la distancia entre el ancla y hoy. El
 * desplazamiento se calcula UNA vez al cargar el módulo; recalcularlo por petición
 * haría que dos llamadas seguidas devolvieran fechas distintas.
 *
 * `joinedAtUtc` NO se desplaza: "en el equipo desde octubre de 2025" es historia.
 */
const ANCHOR_MS = Date.parse('2026-08-07T09:00:00+00:00');
const DELTA_MS = Date.now() - ANCHOR_MS;

function fresh<T extends string | undefined>(iso: T): T {
  return (iso === undefined ? undefined : new Date(Date.parse(iso) + DELTA_MS).toISOString()) as T;
}

function inDays(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

type MemberFx = (typeof myTeamFx)['members'][number];

const state = {
  members: myTeamFx.members.map((m) => ({ ...m })) as MemberFx[],
  /**
   * A QUÉ TEMPORADA se invitó a cada persona, por id de miembro.
   *
   * EL FALLO QUE ARREGLA. El `scope` de la invitación viajaba desde el modal, llegaba
   * aquí… y sólo se usaba para construir la respuesta del POST. El miembro se guardaba
   * SIN temporada, así que **alguien invitado a la temporada A aparecía en el roster de
   * la temporada B**: exactamente la mentira que `TeamScope` existe para impedir, y en la
   * pantalla cuyo subtítulo dice "quién trabaja en ESTA temporada".
   *
   * Va en un mapa aparte y no dentro del miembro a propósito: `TeamMemberSchema` es
   * `.strict()` y un campo de más tumbaría el parseo del cliente. Es dato del servidor
   * —el ámbito de la pertenencia—, no del miembro que se serializa.
   *
   * ⚠️ BACKEND: los miembros del fixture no tienen entrada aquí y eso significa "de todo
   * el equipo, en cualquier temporada", que es el comportamiento antiguo. El día que la
   * pertenencia tenga ámbito de verdad, la respuesta tendrá que decir de dónde sale cada
   * persona en vez de dejarlo implícito en su ausencia.
   */
  scopeByMemberId: {} as Record<string, TeamScope | undefined>,
};

/**
 * ¿Esta persona trabaja en la temporada que se está pidiendo?
 *
 * Sin `?season` no hay nada que filtrar: la pregunta "quién está en mi equipo" sin
 * temporada se contesta con todo el equipo. Y quien no tiene ámbito registrado sale
 * siempre, porque su pertenencia no está acotada a ninguna temporada.
 */
function belongsToSeason(memberId: string, season: TeamSeasonRef | null): boolean {
  if (!season) return true;
  const scope = state.scopeByMemberId[memberId];
  if (!scope || scope.kind !== 'season') return true;
  return scope.seasonId === season.id;
}

// ─── La temporada de la petición ────────────────────────────────────────────

const FIXTURE_SEASON: TeamSeasonRef = myTeamFx.season;

/**
 * Qué temporada se está pidiendo. **Sin `?season` devuelve `null`**, y eso NO es un
 * error: es la respuesta honesta a "no me has dicho de qué temporada me hablas". Aguas
 * abajo se traduce en cero tareas de temporada, no en tareas inventadas.
 *
 * Cuando el slug no es el de la demo se reconstruye del propio slug, que tiene forma
 * `<nombre-slugificado>-<sufijo6 del id>` (features/planning/seasons/lib/season-slug.ts).
 * La vuelta atrás es LOSSY —pierde tildes y mayúsculas— y por eso es cosa de mock: el
 * backend manda el nombre de verdad y no lo reconstruye de la URL.
 */
function resolveSeason(rawUrl: string): TeamSeasonRef | null {
  const slug = new URL(rawUrl).searchParams.get('season');
  if (!slug) return null;
  if (slug === FIXTURE_SEASON.slug) return FIXTURE_SEASON;

  const parts = slug.split('-').filter(Boolean);
  const hasSuffix = parts.length > 1;
  const suffix = hasSuffix ? parts[parts.length - 1] : slug;
  const words = hasSuffix ? parts.slice(0, -1) : parts;
  const joined = words.join(' ');
  const name = joined ? joined.charAt(0).toUpperCase() + joined.slice(1) : slug;
  return { id: `season-${suffix}`, slug, name };
}

const TEAM_SCOPE: TeamScope = {
  kind: 'team',
  seasonId: null,
  seasonName: null,
};

function seasonScope(season: TeamSeasonRef): TeamScope {
  return { kind: 'season', seasonId: season.id, seasonName: season.name };
}

// ─── Tareas ─────────────────────────────────────────────────────────────────

/** Lo que el fixture declara de cada tarea. El `scope` lo pone `rescope`, no el JSON. */
interface TaskFx {
  id: string;
  kind: TeamTask['kind'];
  count?: number;
}

/**
 * Re-sella las tareas del fixture con la temporada realmente pedida y descarta las de
 * temporada cuando no hay ninguna. Un ámbito heredado del fixture bajo el título de otra
 * temporada es justo la mentira que `TeamScope` existe para impedir.
 */
function rescope(tasks: readonly TaskFx[] | undefined, season: TeamSeasonRef | null): TeamTask[] {
  if (!tasks || !season) return [];
  return tasks.map((task) => ({
    id: task.id,
    kind: task.kind,
    count: typeof task.count === 'number' ? task.count : null,
    dueAtUtc: null,
    scope: seasonScope(season),
  }));
}

/**
 * Las tareas que se calculan aquí porque salen de campos que las mutaciones cambian.
 *
 * `needs_plan_access` sale TEAM-scoped y no de temporada, y es deliberado: hoy
 * `TeamAssistant.permission` es un `'edit' | 'view'` plano, sin ámbito ninguno, así que
 * lo único cierto que se puede decir de él es que vale para todo. Sellarlo como "de esta
 * temporada" sería repetir a mano el error que `CoachGrant` corrige en R014. Cuando el
 * permiso tenga ámbito, esta tarea cambiará de `scope` y la pantalla no se entera.
 */
function derivedTasks(member: MemberFx, season: TeamSeasonRef | null): TeamTask[] {
  const m = member as MemberFx & {
    permission?: TeamPermission;
    expiresAtUtc?: string;
  };

  if (m.status === 'invited') {
    // Quien no ha entrado no tiene más trabajo que entrar: cualquier otra tarea sería
    // trabajo sobre un plan que todavía no puede ver.
    //
    // ─────────────────────────────────────────────────────────────────────────
    // LA TAREA NO DEPENDE DE QUE HAYA TEMPORADA. Aquí ponía `return season ? […] : []`,
    // y `/my-team` es una ruta TRANSVERSAL: no lleva `seasonSlug`, así que nunca manda
    // `?season` y la temporada siempre llegaba `null`. Resultado medido en pantalla:
    // en `/my-team` la tarea «acepta la invitación» NO APARECÍA NUNCA y, como el galón
    // se calcula contando tareas, junto al nombre de quien todavía no ha entrado ponía
    // **«Al día»**. La frase correcta existía y estaba muerta en el diccionario.
    //
    // La temporada sólo decide el ÁMBITO que se enseña, no si hay tarea: sin ella, la
    // invitación es al equipo entero, que es exactamente lo que significa.
    return [
      {
        id: `${m.id}-accept`,
        kind: 'accept_invite',
        scope: season ? seasonScope(season) : TEAM_SCOPE,
        count: null,
        dueAtUtc: fresh(m.expiresAtUtc) ?? null,
      },
    ];
  }

  if (m.role === 'assistant_coach' && m.permission === 'view') {
    return [
      {
        id: `${m.id}-access`,
        kind: 'needs_plan_access',
        scope: TEAM_SCOPE,
        count: null,
        dueAtUtc: null,
      },
    ];
  }

  return [];
}

function serialize(member: MemberFx, season: TeamSeasonRef | null): TeamMember {
  const m = member as MemberFx & {
    lastActivityAtUtc?: string;
    invitedAtUtc?: string;
    expiresAtUtc?: string;
    nextSession?: { title: string; sport: string; startAtUtc: string } | null;
    tasks?: TaskFx[];
  };
  return {
    ...m,
    lastActivityAtUtc: fresh(m.lastActivityAtUtc),
    invitedAtUtc: fresh(m.invitedAtUtc),
    expiresAtUtc: fresh(m.expiresAtUtc),
    tasks: [...derivedTasks(member, season), ...rescope(m.tasks, season)],
    ...(m.nextSession
      ? {
          nextSession: {
            ...m.nextSession,
            startAtUtc: fresh(m.nextSession.startAtUtc),
          },
        }
      : {}),
  } as TeamMember;
}

// ─── El registro de lo que ha hecho cada uno ────────────────────────────────

/**
 * Lo que el fixture declara de una entrada. `scope` es una PALABRA —`'season'` o
 * `'team'`— y no el objeto entero: quién es la temporada lo decide la petición, no el
 * JSON. Escribirlo en el fixture sería volver a servir la temporada de demo bajo el
 * título de la que estés mirando, que es el error que `TeamScope` existe para impedir.
 */
interface ActivityEntryFx {
  id: string;
  actor: {
    personId: string;
    name: string;
    avatarUrl?: string;
    kind: TeamActorRef['kind'];
  };
  action: TeamMemberAction;
  resourceLabel: string;
  scope: 'season' | 'team';
  atUtc: string;
}

interface ActivityFx {
  hasMore: boolean;
  entries: ActivityEntryFx[];
}

/** Lo que cabe en un desplegable sin convertirlo en una auditoría. */
const ACTIVITY_LIMIT = 20;

const activityFixture = memberActivityFx as Record<string, ActivityFx | undefined>;

export const myTeamHandlers = [
  // GET planning/my-team?season={slug} → { members, teamName?, season } (FRONTEND-FIRST).
  http.get(`${API}/planning/my-team`, ({ request }) => {
    const season = resolveSeason(request.url);
    return HttpResponse.json({
      teamName: myTeamFx.teamName,
      season,
      // FILTRADO POR TEMPORADA. Antes salían todos: invitar a alguien a la temporada A y
      // cambiar a la B lo seguía enseñando allí, bajo un subtítulo que dice "quién
      // trabaja en ESTA temporada". Ver `belongsToSeason`.
      members: state.members
        .filter((m) => belongsToSeason(m.id, season))
        .map((m) => serialize(m, season)),
    });
  }),

  // GET planning/my-team/members/:memberId/activity → qué ha hecho esa persona.
  //
  // Es un hueco de MODELO, no de pantalla: hoy ninguna sesión, versión de plan ni métrica
  // guarda quién la tocó (ver el contrato de al lado). El fixture ES la especificación de
  // lo que el backend tendrá que registrar, y enseña las clases que la pantalla tiene que
  // saber pintar —programar, cambiar, borrar, activar el plan, anotar y LEER—, porque la
  // última es la que hoy no cuenta nadie.
  //
  // Quien NO está en el fixture devuelve lista vacía, y eso NO es "no ha hecho nada": la
  // pantalla lo rotula como falta de registro. Un 404 aquí obligaría a la pantalla a
  // tratar como error algo que es el estado normal de casi todo el mundo.
  //
  // Y el ámbito se sella con la temporada REALMENTE pedida, igual que las tareas: sin
  // `?season` no se puede afirmar de qué temporada es nada, así que sólo salen las
  // entradas que no cuelgan de ninguna.
  http.get(`${API}/planning/my-team/members/:memberId/activity`, ({ params, request }) => {
    const memberId = String(params.memberId);
    const season = resolveSeason(request.url);
    const limitParam = Number(new URL(request.url).searchParams.get('limit'));
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : ACTIVITY_LIMIT;

    const fx = activityFixture[memberId];
    if (!fx) return HttpResponse.json({ memberId, entries: [], hasMore: false });

    const entries: TeamMemberChange[] = fx.entries
      .filter((entry) => entry.scope === 'team' || season !== null)
      .map((entry) => ({
        id: entry.id,
        actor: { avatarUrl: null, ...entry.actor },
        action: entry.action,
        resourceLabel: entry.resourceLabel,
        // Hoy SIEMPRE null: los destinos son caminos de servidor, sin locale, y la
        // pantalla no puede pintarlos como enlace sin pasar por los builders (B9).
        resourceHref: null,
        scope: entry.scope === 'team' || !season ? TEAM_SCOPE : seasonScope(season),
        atUtc: fresh(entry.atUtc),
      }));

    const page = entries.slice(0, limit);
    return HttpResponse.json({
      memberId,
      entries: page,
      hasMore: page.length < entries.length || fx.hasMore,
    });
  }),

  // POST planning/my-team/invitations → alta como `invited`.
  http.post(`${API}/planning/my-team/invitations`, async ({ request }) => {
    const body = (await request.json()) as {
      email: string;
      role: 'athlete' | 'assistant_coach' | 'staff';
      sports: string[];
      permission?: TeamPermission;
      specialty?: string;
      scope?: TeamScope;
    };
    // Nombre provisional desde el correo: quien aún no ha aceptado no tiene perfil.
    const local = body.email.split('@')[0] ?? body.email;
    const name =
      local
        .split(/[._-]+/)
        .filter(Boolean)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(' ') || body.email;

    const common = {
      id: `tm-invited-${state.members.length + 1}`,
      name,
      status: 'invited' as const,
      email: body.email,
      invitedAtUtc: new Date().toISOString(),
      expiresAtUtc: inDays(14),
    };
    // Cada figura se construye con SUS campos: la unión discriminada del contrato
    // rechazaría un fisio con `sports` o un atleta con `specialty`.
    const invited =
      body.role === 'staff'
        ? {
            ...common,
            role: 'staff' as const,
            specialty: body.specialty ?? null,
          }
        : body.role === 'assistant_coach'
          ? {
              ...common,
              role: 'assistant_coach' as const,
              sports: body.sports,
              sportLabels: body.sports.map((s) => s.charAt(0).toUpperCase() + s.slice(1)),
              permission: body.permission ?? 'view',
              coveredAthleteCount: null,
            }
          : {
              ...common,
              role: 'athlete' as const,
              sports: body.sports,
              sportLabels: body.sports.map((s) => s.charAt(0).toUpperCase() + s.slice(1)),
            };

    state.members = [...state.members, invited as unknown as MemberFx];
    // EL ÁMBITO SE GUARDA, no sólo se contesta. Era el agujero: el `scope` llegaba, se
    // usaba para componer la respuesta y se tiraba, así que el siguiente `GET` de
    // CUALQUIER temporada devolvía igualmente a esta persona.
    if (body.scope) state.scopeByMemberId[common.id] = body.scope;
    // La invitación ya viaja ligada a una temporada (`scope`): la respuesta la contesta
    // con ese mismo ámbito y no con el del fixture.
    const season =
      body.scope?.kind === 'season' && body.scope.seasonId
        ? {
            id: body.scope.seasonId,
            slug: '',
            name: body.scope.seasonName ?? body.scope.seasonId,
          }
        : null;
    return HttpResponse.json(serialize(invited as unknown as MemberFx, season), { status: 201 });
  }),

  // POST planning/my-team/invitations/:id/resend → nuevas fechas.
  http.post(`${API}/planning/my-team/invitations/:memberId/resend`, ({ params }) => {
    const member = state.members.find((m) => m.id === params.memberId);
    if (!member || member.status !== 'invited') return new HttpResponse(null, { status: 404 });
    const invitedAtUtc = new Date().toISOString();
    const expiresAtUtc = inDays(14);
    Object.assign(member, { invitedAtUtc, expiresAtUtc });
    // Ya escritas contra "ahora": no pasan por `fresh`, que las adelantaría otra vez.
    return HttpResponse.json({ invitedAtUtc, expiresAtUtc });
  }),

  // PATCH planning/my-team/members/:id → permiso del coach asistente.
  http.patch(`${API}/planning/my-team/members/:memberId`, async ({ params, request }) => {
    const member = state.members.find((m) => m.id === params.memberId);
    if (!member || member.role !== 'assistant_coach')
      return new HttpResponse(null, { status: 404 });
    const body = (await request.json()) as { permission: TeamPermission };
    Object.assign(member, { permission: body.permission });
    return HttpResponse.json(serialize(member, resolveSeason(request.url)));
  }),

  // DELETE planning/my-team/members/:id → quitar del equipo o cancelar invitación.
  http.delete(`${API}/planning/my-team/members/:memberId`, ({ params }) => {
    const exists = state.members.some((m) => m.id === params.memberId);
    if (!exists) return new HttpResponse(null, { status: 404 });
    state.members = state.members.filter((m) => m.id !== params.memberId);
    // El ámbito muere con la pertenencia: dejarlo colgando haría que un id reutilizado
    // heredara la temporada de quien estuvo antes.
    delete state.scopeByMemberId[String(params.memberId)];
    return new HttpResponse(null, { status: 204 });
  }),
];
