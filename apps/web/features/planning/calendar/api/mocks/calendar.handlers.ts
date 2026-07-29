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

/** Instante por el que se filtra el evento en el rango (respalda en `date` si no hay hora). */
function eventInstant(event: CalendarEvent): number | null {
  const raw = event.startAtUtc ?? (event.date ? `${event.date.slice(0, 10)}T00:00:00Z` : null);
  if (!raw) return null;
  const parsed = new Date(raw).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

function matchesSeasonId(eventSeasonId: string | null, targetSeasonId: string | null): boolean {
  if (!targetSeasonId) return true;
  if (!eventSeasonId) return true;
  if (eventSeasonId === targetSeasonId) return true;
  // Match sample-1 <-> 2d580000-0000-4000-8000-000000000001 alias in mock mode
  const aliases = new Set(['sample-1', '2d580000-0000-4000-8000-000000000001']);
  return aliases.has(eventSeasonId) && aliases.has(targetSeasonId);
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
    // `planificationId` no viaja en el DTO de evento: el backend real filtra server-side por
    // la planificación de la temporada. El mock no puede resolverlo, así que lo ignora.

    const events = calendarEvents.filter((event) => {
      const instant = eventInstant(event);
      if (instant === null) return false;
      if (!Number.isNaN(fromUtc) && instant < fromUtc) return false;
      if (!Number.isNaN(toUtc) && instant > toUtc) return false;
      if (seasonId && !matchesSeasonId(event.seasonId, seasonId)) return false;
      if (hasSessionPlanRaw !== null) {
        const wants = hasSessionPlanRaw === 'true';
        if (wants !== (event.sessionPlanId !== null)) return false;
      }
      return true;
    });

    return HttpResponse.json(cloneFixture(events));
  }),

  // Telemetry range analysis MSW handler: POST /api/v1/sessions/:sessionId/telemetry/range-analysis
  http.post('/api/v1/sessions/:sessionId/telemetry/range-analysis', async ({ request, params }) => {
    const { sessionId } = params;
    const body = (await request.json()) as { startPct: number; endPct: number; startKm?: number; endKm?: number };

    const minPct = Math.min(body.startPct, body.endPct);
    const maxPct = Math.max(body.startPct, body.endPct);
    const spanPct = Math.max(1, maxPct - minPct);

    const startKm = body.startKm ?? Math.round((minPct / 100) * 67.97 * 10) / 10;
    const endKm = body.endKm ?? Math.round((maxPct / 100) * 67.97 * 10) / 10;

    const rangeSec = Math.round((spanPct / 100) * 9613);
    const m = Math.floor(rangeSec / 60);
    const s = Math.floor(rangeSec % 60);
    const durationFormatted = `${m}:${s < 10 ? '0' : ''}${s}`;

    return HttpResponse.json({
      sessionId: String(sessionId),
      label: 'Rango · seleccionado',
      durationFormatted,
      startKm,
      endKm,
      avgSpeedKmh: 26.8,
      avgPowerWatts: 182,
      avgHrBpm: 152,
      maxSpeedKmh: 39.3,
      maxPowerWatts: 842,
      maxHrBpm: 166,
    });
  }),

  // Update session blocks MSW handler: PUT /api/v1/sessions/:sessionId/blocks
  http.put('/api/v1/sessions/:sessionId/blocks', async ({ request, params }) => {
    const { sessionId } = params;
    const body = (await request.json()) as { blocks: unknown[] };

    return HttpResponse.json({
      sessionId: String(sessionId),
      success: true,
      blocksCount: body.blocks?.length || 0,
      updatedAtUtc: new Date().toISOString(),
    });
  }),
];
