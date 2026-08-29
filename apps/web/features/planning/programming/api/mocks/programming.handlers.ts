// MSW handlers — planning / programmingio.
//
// Un ÚNICO handler, porque hay un único endpoint de programmingio en el backend:
//   GET /activities/calendar?fromUtc&toUtc&seasonId&planificationId&hasSessionPlan&athleteId&groupId
//     → ProgrammingEvent[] (contrato programming-view, alineado 1:1 con el DTO real de beta)
//
// Se retiraron los handlers de `/programmings`, `/programmings/:id`, `/programmings/:id/days/:date` y
// `/programmings/:id/summary`: ninguno existe en el backend y ninguno existirá — multi-programmingio
// está descartado y el día es una agrupación de eventos, no una entidad. La UI agrupa por día
// y por temporada en cliente (`../../lib/programming-derive.ts`).
//
// La URL se resuelve con `getApiBaseUrl()`, NUNCA leyendo `process.env` directo: en modo
// proxy (transport=proxy) el prefijo es `/bff/...` y un handler con la URL cruda no
// intercepta nada — la petición se escapa al backend real.
//
// El handler filtra de verdad por rango y por los filtros server-side: así el mock se comporta
// como el backend y un bug de rango se ve en dev, no solo en beta.
//
// ── DE DÓNDE SALEN LOS EVENTOS DE UN ATLETA O DE UN GRUPO ───────────────────
// Antes se DERIVABAN por hash del id: se desplazaban las fechas del fixture y se tiraba una
// de cada tres sesiones. Eso servía para ver que el carril cambiaba algo y para nada más —y
// un grupo devolvía lista vacía, que en pantalla no se distingue de estar roto—. Ahora salen
// del MODELO DE ÁMBITO real (`../../../sessions/api/mocks/_sessions-store.ts`):
//   · `athleteId` → su programmingio RESUELTO: personales + las de sus grupos − sobrescritas −
//     excluidas, con la procedencia ya calculada.
//   · `groupId`   → lo que ese grupo entrena.
// El programmingio del usuario autenticado sigue viniendo del fixture de eventos, que es lo que
// las pantallas de actividad y las pruebas existentes esperan.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { listSeasons } from '../../../seasons/api/mocks/_seasons-store';
import {
  type StoredSession,
  resolvedSessionsForAthlete,
  resolvedSessionsForGroup,
} from '../../../sessions/api/mocks/_sessions-store';
import type { ResolvedSession } from '../../../sessions/lib/resolve-athlete-sessions';
import type { ProgrammingEvent } from '../contracts/programming-view.contract';
import programmingViewFx from './fixtures/programming-view.json';

const API = getApiBaseUrl();

function cloneFixture<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Store en memoria del programmingio del usuario autenticado (mock stateful). */
export const programmingEvents: ProgrammingEvent[] = cloneFixture(
  programmingViewFx as ProgrammingEvent[],
);

/**
 * Lo creado PARA otro atleta, en su propio cajón. Un evento pertenece a una persona:
 * mezclarlos en un array común es justo lo que hacía que una sesión de Ana saliera en
 * el programmingio de Javier.
 */
const createdByAthlete: Record<string, ProgrammingEvent[]> = {};

/**
 * Índice de los eventos PROYECTADOS desde sesiones. Se rellena al servirlos.
 *
 * Sin él, arrastrar en la rejilla una sesión de un atleta fallaba en silencio:
 * `POST activities/{id}/schedule` busca el evento con `findMockEvent` y los proyectados no
 * estaban en ninguna lista. Es una caché de sólo lectura; la verdad sigue siendo el store
 * de sesiones.
 */
const projectedEvents = new Map<string, ProgrammingEvent>();

/** `athleteId` ausente = del usuario autenticado, igual que en el resto del contrato. */
export function addMockEvent(event: ProgrammingEvent, athleteId?: string | null): void {
  if (!athleteId) {
    programmingEvents.push(event);
    return;
  }
  createdByAthlete[athleteId] = [...(createdByAthlete[athleteId] ?? []), event];
}

export function findMockEvent(eventId: string): ProgrammingEvent | undefined {
  const own = programmingEvents.find((event) => event.eventId === eventId);
  if (own) return own;
  // También hay que encontrar lo de los demás: mover o reprogramar un evento de un
  // atleta pasa por aquí, y si no se encuentra la operación falla en silencio.
  for (const list of Object.values(createdByAthlete)) {
    const hit = list.find((event) => event.eventId === eventId);
    if (hit) return hit;
  }
  return projectedEvents.get(eventId);
}

// ── Proyección sesión → evento de programmingio ─────────────────────────────────
// El programmingio habla en eventos y el modelo de ámbito en sesiones. La traducción es
// mecánica salvo por un detalle: el DTO real exige GUID en `eventId`, `userId` y
// `sportDisciplineId`, y los ids del store son legibles ('gses-tri-lun'). Se derivan
// GUIDs DETERMINISTAS del id: el mismo id da siempre el mismo GUID, así que el evento
// conserva identidad entre peticiones y el arrastre sigue funcionando.

/** GUID determinista con forma v4 a partir de una semilla. No criptográfico: sólo identidad. */
function stableUuid(seed: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  let h3 = 0x9e3779b9;
  let h4 = 0x85ebca6b;
  for (let i = 0; i < seed.length; i++) {
    const code = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 16777619) >>> 0;
    h2 = Math.imul(h2 + code, 2654435761) >>> 0;
    h3 = Math.imul(h3 ^ (code + i), 2246822519) >>> 0;
    h4 = Math.imul(h4 + code * (i + 1), 3266489917) >>> 0;
  }
  const hex = (value: number) => value.toString(16).padStart(8, '0');
  const raw = `${hex(h1)}${hex(h2)}${hex(h3)}${hex(h4)}`;
  // Nibble de versión '4' y de variante '8': si no, `z.string().uuid()` lo rechaza y la
  // pantalla se queda sin programmingio por un detalle de formato.
  return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-4${raw.slice(13, 16)}-8${raw.slice(17, 20)}-${raw.slice(20, 32)}`;
}

/**
 * Disciplina del catálogo real por `code`. Los ids de deporte del store son códigos
 * ('swimming', 'cycling'); el DTO quiere el GUID de la disciplina. Los dos alias son los
 * casos donde el catálogo es más específico que el store.
 */
const DISCIPLINE_BY_SPORT: Record<string, string> = {
  swimming: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01',
  cycling: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c02',
  running: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03',
  strength: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04',
  triathlon: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05',
  trail: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c06',
};
const DEFAULT_DISCIPLINE = DISCIPLINE_BY_SPORT.running as string;

/** Estado de sesión → `status` del evento (string libre en el DTO, ver F4 del contrato). */
const EVENT_STATUS: Record<string, string> = {
  draft: 'planned',
  assigned: 'Scheduled',
  confirmed: 'Scheduled',
  completed: 'Completed',
  skipped: 'Skipped',
};

function totalDuration(session: StoredSession): number {
  return (session.blocks ?? []).reduce((acc, block) => acc + (block.durationMin ?? 0), 0);
}

function toProgrammingEvent(
  session: ResolvedSession<StoredSession>,
  ownerId: string,
): ProgrammingEvent {
  const durationMin = totalDuration(session) || 60;
  const startAtUtc = `${session.date}T${session.time}:00+00:00`;
  const endAtUtc = new Date(new Date(startAtUtc).getTime() + durationMin * 60_000).toISOString();

  return {
    eventId: stableUuid(`event:${ownerId}:${session.id}`),
    userId: stableUuid(`user:${ownerId}`),
    seasonId: session.seasonId,
    sportDisciplineId: DISCIPLINE_BY_SPORT[session.sportId] ?? DEFAULT_DISCIPLINE,
    // La sesión prescriptiva existe, pero su id no es un GUID y el DTO lo exige. Antes
    // que mandar un GUID inventado que no resuelve en `GET training-sessions/{id}`, se
    // manda null: un enlace roto es peor que la ausencia declarada del enlace.
    sessionPlanId: null,
    sessionId: null,
    sessionResultId: null,
    sourceModule: 'TrainingSession',
    eventType: 'ActivityScheduled',
    scheduled: session.status !== 'planned',
    startAtUtc,
    endAtUtc,
    date: session.date,
    durationMin,
    title: session.title ?? null,
    status: EVENT_STATUS[session.status] ?? 'Scheduled',
  };
}

function project(sessions: ResolvedSession<StoredSession>[], ownerId: string): ProgrammingEvent[] {
  const events = sessions.map((session) => toProgrammingEvent(session, ownerId));
  for (const event of events) projectedEvents.set(event.eventId, event);
  return events;
}

/** Instante por el que se filtra el evento en el rango (respalda en `date` si no hay hora). */
function eventInstant(event: ProgrammingEvent): number | null {
  const raw = event.startAtUtc ?? (event.date ? `${event.date.slice(0, 10)}T00:00:00Z` : null);
  if (!raw) return null;
  const parsed = new Date(raw).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

export const programmingHandlers = [
  // GET /activities/calendar → ProgrammingEvent[].
  //
  // "Vacío + stateful" (Carles 2026-06-19): SIN temporada creada devuelve [] → la pantalla
  // muestra el estado vacío de Temporadas. En cuanto existe ≥1 temporada en el store, los
  // eventos sembrados aparecen. Mantiene coherente toda la sección Temporada.
  http.get(`${API}/activities/programming`, ({ request }) => {
    if (listSeasons().length === 0) return HttpResponse.json([]);

    const url = new URL(request.url);
    const fromUtc = Date.parse(url.searchParams.get('fromUtc') ?? '');
    const toUtc = Date.parse(url.searchParams.get('toUtc') ?? '');
    const seasonId = url.searchParams.get('seasonId');
    const hasSessionPlanRaw = url.searchParams.get('hasSessionPlan');
    const athleteId = url.searchParams.get('athleteId');
    const groupId = url.searchParams.get('groupId');
    // `planificationId` no viaja en el DTO de evento: el backend real filtra server-side por
    // la planificación de la temporada. El mock no puede resolverlo, así que lo ignora.

    // Sin sujeto sigue mandando el store del usuario: el caso `self` no cambia.
    const source = athleteId
      ? [
          ...project(resolvedSessionsForAthlete(athleteId), athleteId),
          ...(createdByAthlete[athleteId] ?? []),
        ]
      : groupId
        ? project(resolvedSessionsForGroup(groupId), groupId)
        : programmingEvents;

    const hasDirectSeasonMatch = Boolean(seasonId && source.some((ev) => ev.seasonId === seasonId));

    const events = source
      .map((event) => {
        if (
          seasonId &&
          !hasDirectSeasonMatch &&
          (event.seasonId === '2d580000-0000-4000-8000-000000000001' || !event.seasonId)
        ) {
          return { ...event, seasonId };
        }
        return event;
      })
      .filter((event) => {
        const instant = eventInstant(event);
        if (instant === null) return false;
        if (!Number.isNaN(fromUtc) && instant < fromUtc) return false;
        if (!Number.isNaN(toUtc) && instant > toUtc) return false;
        if (seasonId && event.seasonId !== seasonId) return false;
        if (hasSessionPlanRaw !== null) {
          const wants = hasSessionPlanRaw === 'true';
          if (wants !== (event.sessionPlanId !== null)) return false;
        }
        return true;
      });

    return HttpResponse.json(cloneFixture(events));
  }),
];
