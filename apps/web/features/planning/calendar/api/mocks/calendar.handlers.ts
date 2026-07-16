// MSW handlers — planning / calendario (Necesidad TV-707, visión CEO Martí).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los 3 endpoints del calendario enriquecido:
//   GET /calendars                       → lista de calendarios del usuario (multi-calendario)
//   GET /activities/calendar?calendarId  → eventos enriquecidos del calendario en rango
//   GET /calendars/:id/summary           → resumen agregado (volumen/tiempo/carga + byBlock)
//
// Las 3 respuestas son la SPEC EJECUTABLE para que el backend las implemente 1:1.
// Los fixtures por id (calendar-view-by-id, calendar-summary-by-id) permiten que el
// selector de calendario de la UI devuelva datos distintos por calendarId. El calendario
// por defecto usa los fixtures sueltos (calendar-view.json / calendar-summary.json).

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { listSeasons } from '../../../seasons/api/mocks/_seasons-store';
import type { CalendarDayResponse } from '../contracts/calendar-day.contract';
import {
  type CalendarEventHeader,
  type CalendarSport,
  CalendarSportSchema,
} from '../contracts/calendar-view.contract';
import calendarDayByDateFx from './fixtures/calendar-day-by-date.json';
import calendarDayFx from './fixtures/calendar-day.json';
import calendarSummaryByIdFx from './fixtures/calendar-summary-by-id.json';
import calendarSummaryFx from './fixtures/calendar-summary.json';
import calendarViewByIdFx from './fixtures/calendar-view-by-id.json';
import calendarViewFx from './fixtures/calendar-view.json';
import calendarsFx from './fixtures/calendars.json';

const API = getApiBaseUrl();

const DEFAULT_CALENDAR_ID = 'c0000000-0000-4000-8000-000000000001';
export type CalendarMockEvent = Omit<CalendarEventHeader, 'sport'> & { sport?: string };

const viewById = calendarViewByIdFx as Record<string, CalendarMockEvent[]>;
const summaryById = calendarSummaryByIdFx as Record<string, unknown>;
const dayByDate = calendarDayByDateFx as unknown as Record<string, CalendarDayResponse>;

function cloneFixture<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// Shared in-memory map of events by calendarId for MSW mocks
export const calendarEventsMap = new Map<string, CalendarMockEvent[]>();

// Initialize default calendar
calendarEventsMap.set(DEFAULT_CALENDAR_ID, cloneFixture(calendarViewFx as CalendarMockEvent[]));

// Initialize other calendars from fixture
for (const [calId, events] of Object.entries(viewById)) {
  calendarEventsMap.set(calId, cloneFixture(events));
}

// Legacy export compatibility
export const mockEvents: CalendarMockEvent[] = calendarEventsMap.get(DEFAULT_CALENDAR_ID)!;

export function addMockEvent(event: CalendarMockEvent) {
  const calId = event.calendarId || DEFAULT_CALENDAR_ID;
  if (!calendarEventsMap.has(calId)) {
    calendarEventsMap.set(calId, []);
  }
  calendarEventsMap.get(calId)!.push(event);
}

// Día "vacío" coherente (sin sesiones) para fechas sin fixture: la UI muestra el detalle
// del día seleccionado igualmente (estado sin sesiones), nunca rompe la pantalla.
function emptyDay(date: string): CalendarDayResponse {
  return {
    date,
    loadLevel: 'baja',
    sessions: [],
    kpis: {
      volumeMin: 0,
      tss: 0,
      loadLevel: 'baja',
      distanceKm: 0,
      calories: 0,
      elevationM: 0,
    },
    zones: { z1Min: 0, z2Min: 0, z3Min: 0, z4Min: 0, z5Min: 0 },
    form: {
      fitness: 0,
      fatigue: 0,
      freshness: 0,
      statusLabel: 'Sin datos de forma',
    },
    weekSummary: {
      weekNumber: 1,
      durationMin: 0,
      distanceKm: 0,
      sessions: 0,
      loadTss: 0,
    },
  };
}

function toCalendarSport(value?: string): CalendarSport {
  const parsed = CalendarSportSchema.safeParse(value);
  return parsed.success ? parsed.data : 'running';
}

// Tipo del fixture de calendarios (shape exacta del CalendarSchema del contrato).
type CalendarFx = {
  calendarId: string;
  name: string;
  isDefault: boolean;
  description: string | null;
  color: string;
  eventCount: number;
};
const calendars = calendarsFx as CalendarFx[];

// Contador determinista para los ids de los calendarios creados vía POST. No usamos
// Date.now/Math.random (regla: el mock debe ser reproducible). Arranca tras el último
// id del fixture (…0003) → el primer alta es …0004, la siguiente …0005, etc.
let nextCalendarSeq = calendars.length;
function mockCalendarId(seq: number): string {
  return `c0000000-0000-4000-8000-${String(seq + 1).padStart(12, '0')}`;
}

export const calendarHandlers = [
  // GET /calendars → Calendar[] (lista de calendarios del usuario).
  // "Vacío + stateful" (Carles 2026-06-19): SIN temporada creada devuelve [] → el gate de
  // calendar-container muestra el estado vacío de Temporadas (Figma 17152:26256). En cuanto
  // existe ≥1 temporada en el store, se "desbloquean" los calendarios sembrados → el
  // calendario se ve poblado. Mantiene coherente toda la sección Temporada.
  http.get(`${API}/calendars`, () =>
    HttpResponse.json(listSeasons().length > 0 ? calendarsFx : []),
  ),

  // POST /calendars → crea un calendario (CRUD multi-calendario, TV-708).
  // Echo del body editable + id determinista nuevo + isDefault:false. El alta nace sin
  // descripción ni eventos (description:null, eventCount:0). Spec ejecutable 1:1.
  http.post(`${API}/calendars`, async ({ request }) => {
    const body = (await request.json()) as { name: string; color?: string };
    const created: CalendarFx = {
      calendarId: mockCalendarId(nextCalendarSeq++),
      name: body.name,
      isDefault: false,
      description: null,
      color: body.color ?? 'neutral',
      eventCount: 0,
    };
    return HttpResponse.json(created, { status: 201 });
  }),

  // PATCH /calendars/:id → edición parcial (name/color). Merge sobre el calendario del
  // fixture; si el id no existe, devuelve un objeto coherente con el merge igualmente.
  http.patch(`${API}/calendars/:calendarId`, async ({ params, request }) => {
    const calendarId = params.calendarId as string;
    const patch = (await request.json()) as { name?: string; color?: string };
    const base: CalendarFx = calendars.find((c) => c.calendarId === calendarId) ?? {
      calendarId,
      name: 'Calendario',
      isDefault: false,
      description: null,
      color: 'neutral',
      eventCount: 0,
    };
    const updated: CalendarFx = {
      ...base,
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.color !== undefined ? { color: patch.color } : {}),
    };
    return HttpResponse.json(updated);
  }),

  // DELETE /calendars/:id → borra el calendario. Devuelve { ok: true } (200).
  http.delete(`${API}/calendars/:calendarId`, () => HttpResponse.json({ ok: true })),

  // GET /activities/calendar?calendarId&fromUtc&toUtc → CalendarEventHeader[] enriquecido.
  // Scopeado por calendarId: el default sirve el fixture principal; el resto, su fixture
  // por id. No filtra por rango (suficiente como spec; el backend real sí filtrará).
  http.get(`${API}/activities/calendar`, ({ request }) => {
    const calendarId = new URL(request.url).searchParams.get('calendarId') || DEFAULT_CALENDAR_ID;
    if (!calendarEventsMap.has(calendarId)) {
      calendarEventsMap.set(calendarId, []);
    }
    return HttpResponse.json(calendarEventsMap.get(calendarId));
  }),

  // GET /calendars/:calendarId/days/:date → CalendarDayResponse (detalle del día, sidebar).
  // El día por defecto del diseño (2026-06-18, "18 SÁBADO") trae el fixture principal; otras
  // fechas con fixture por fecha; el resto, un día vacío coherente. NO scopea por calendarId
  // en el mock (suficiente como spec; el backend real sí lo hará).
  http.get(`${API}/calendars/:calendarId/days/:date`, ({ params }) => {
    const date = params.date as string;
    const calendarId = params.calendarId as string;
    const baseDay: CalendarDayResponse =
      date === '2026-06-18'
        ? cloneFixture(calendarDayFx as CalendarDayResponse)
        : dayByDate[date]
          ? cloneFixture(dayByDate[date])
          : emptyDay(date);

    // Inject any mock events created dynamically for this date and calendar
    const events = calendarEventsMap.get(calendarId) || [];
    const dayEvents = events.filter((ev) => {
      if (!ev.startAtUtc) return false;
      const evDate = ev.startAtUtc.split('T')[0];
      return evDate === date;
    });

    const dynamicSessions = dayEvents.map((ev) => {
      let category = 'Deporte';
      if (ev.block === 'alimentacion') {
        category = 'Alimentación';
      } else {
        if (ev.sport === 'physio') category = 'Fisioterapia';
        else if (ev.sport === 'psychology') category = 'Psicología';
        else if (ev.sport === 'recovery') category = 'Recovery';
        else if (ev.sport === 'nutrition') category = 'Alimentación';
      }

      return {
        sessionId: ev.eventId,
        sport: toCalendarSport(ev.sport),
        title: ev.title,
        category,
        durationMin: ev.durationMin || 60,
        tss: ev.load || 30,
        timeLabel: ev.startAtUtc.split('T')[1]?.substring(0, 5) || '09:00',
      };
    });

    // Avoid duplicates
    const existingIds = new Set(baseDay.sessions.map((session) => session.sessionId));
    for (const s of dynamicSessions) {
      if (!existingIds.has(s.sessionId)) {
        baseDay.sessions.push(s);
      }
    }

    return HttpResponse.json(baseDay);
  }),

  // GET /calendars/:calendarId/summary?fromUtc&toUtc → CalendarSummaryResponse.
  // El default sirve el resumen principal; el resto, su resumen por id. Si el id no
  // existe, devuelve un resumen vacío coherente (cero en todos los agregados).
  http.get(`${API}/calendars/:calendarId/summary`, ({ params }) => {
    const calendarId = params.calendarId as string;
    if (calendarId === DEFAULT_CALENDAR_ID) {
      return HttpResponse.json(calendarSummaryFx);
    }
    return HttpResponse.json(
      summaryById[calendarId] ?? {
        volume: 0,
        totalTimeMin: 0,
        totalLoad: 0,
        byBlock: [],
      },
    );
  }),
];
