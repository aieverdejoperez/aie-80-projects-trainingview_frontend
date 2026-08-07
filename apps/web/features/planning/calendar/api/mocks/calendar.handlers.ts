// MSW handlers — planning / calendario.
//
// Un ÚNICO handler, porque hay un único endpoint de calendario en el backend:
//   GET /activities/calendar?fromUtc&toUtc&seasonId&planificationId&hasSessionPlan
//     → CalendarEvent[] (contrato calendar-view, alineado 1:1 con el DTO real de beta)
//
// Se retiraron los handlers de `/calendars`, `/calendars/:id`, `/calendars/:id/days/:date` y
// `/calendars/:id/summary`: ninguno existe en el backend y ninguno existirá — multi-calendario
// está descartado y el día es una agrupación de eventos, no una entidad. La UI agrupa por día
// y por temporada en cliente (`../../lib/calendar-derive.ts`).
//
// La URL se resuelve con `getApiBaseUrl()`, NUNCA leyendo `process.env` directo: en modo
// proxy (transport=proxy) el prefijo es `/bff/...` y un handler con la URL cruda no
// intercepta nada — la petición se escapa al backend real.
//
// El handler filtra de verdad por rango y por los filtros server-side: así el mock se comporta
// como el backend y un bug de rango se ve en dev, no solo en beta.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { listSeasons } from '../../../seasons/api/mocks/_seasons-store';
import type { CalendarEvent } from '../contracts/calendar-view.contract';
import calendarViewFx from './fixtures/calendar-view.json';

const API = getApiBaseUrl();

function cloneFixture<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Store en memoria de los eventos del calendario del usuario (mock stateful). */
export const calendarEvents: CalendarEvent[] = cloneFixture(calendarViewFx as CalendarEvent[]);

export function addMockEvent(event: CalendarEvent): void {
  calendarEvents.push(event);
}

export function findMockEvent(eventId: string): CalendarEvent | undefined {
  return calendarEvents.find((event) => event.eventId === eventId);
}

// ── MOCK · eventos POR ATLETA ────────────────────────────────────────────────
// El fixture es el calendario de UN usuario: no hay 24 calendarios sembrados ni tiene
// sentido inventarlos a mano. Para que cambiar de atleta en el carril se VEA —y para que
// se note si la query key se olvida del sujeto— se deriva un calendario DETERMINISTA a
// partir del id: mismo atleta, mismo resultado, siempre. Es mock y solo mock; cuando el
// backend acepte `athleteId` este bloque se retira y el filtro lo hace él.
//
// La derivación desplaza los días y descarta un tercio de los eventos: dos atletas nunca
// coinciden ni en las fechas ni en el número de sesiones, que es exactamente lo que hay
// que poder ver de un vistazo.

/** Hash estable de un id a un entero pequeño (no criptográfico: solo reparto). */
function idHash(id: string): number {
  let acc = 0;
  for (let i = 0; i < id.length; i++) acc = (acc * 31 + id.charCodeAt(i)) % 100000;
  return acc;
}

function shiftIso(value: string | null, days: number): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  parsed.setUTCDate(parsed.getUTCDate() + days);
  // `date` es día suelto (YYYY-MM-DD) y los instantes llevan hora: se conserva la forma
  // de cada uno para no romper el contrato por el camino.
  return value.length <= 10 ? parsed.toISOString().slice(0, 10) : parsed.toISOString();
}

function eventsForAthlete(athleteId: string): CalendarEvent[] {
  const hash = idHash(athleteId);
  const offset = (hash % 5) - 2; // −2…+2 días
  const dropped = hash % 3; // se cae 1 de cada 3, distinto por atleta
  return calendarEvents
    .filter((_, index) => index % 3 !== dropped)
    .map((event) => ({
      ...event,
      startAtUtc: shiftIso(event.startAtUtc, offset),
      endAtUtc: shiftIso(event.endAtUtc, offset),
      date: shiftIso(event.date, offset),
    }));
}

/** Instante por el que se filtra el evento en el rango (respalda en `date` si no hay hora). */
function eventInstant(event: CalendarEvent): number | null {
  const raw = event.startAtUtc ?? (event.date ? `${event.date.slice(0, 10)}T00:00:00Z` : null);
  if (!raw) return null;
  const parsed = new Date(raw).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

export const calendarHandlers = [
  // GET /activities/calendar → CalendarEvent[].
  //
  // "Vacío + stateful" (Carles 2026-06-19): SIN temporada creada devuelve [] → la pantalla
  // muestra el estado vacío de Temporadas. En cuanto existe ≥1 temporada en el store, los
  // eventos sembrados aparecen. Mantiene coherente toda la sección Temporada.
  http.get(`${API}/activities/calendar`, ({ request }) => {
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

    // Un GRUPO no se agrega todavía (ni aquí ni en el backend): devolver el calendario del
    // entrenador sería servir los datos de otra persona sin decirlo. Vacío y explícito; la
    // pantalla lo cuenta con `GroupSubjectNotice`.
    if (groupId) return HttpResponse.json([]);

    // Sin `athleteId` sigue mandando el store del usuario: el caso `self` no cambia.
    const source = athleteId ? eventsForAthlete(athleteId) : calendarEvents;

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
