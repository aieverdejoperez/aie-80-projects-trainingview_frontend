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

import { http, HttpResponse } from 'msw';
import calendarSummaryByIdFx from './fixtures/calendar-summary-by-id.json';
import calendarSummaryFx from './fixtures/calendar-summary.json';
import calendarViewByIdFx from './fixtures/calendar-view-by-id.json';
import calendarViewFx from './fixtures/calendar-view.json';
import calendarsFx from './fixtures/calendars.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

const DEFAULT_CALENDAR_ID = 'c0000000-0000-4000-8000-000000000001';
const viewById = calendarViewByIdFx as Record<string, unknown[]>;
const summaryById = calendarSummaryByIdFx as Record<string, unknown>;

export const calendarHandlers = [
  // GET /calendars → Calendar[] (lista de calendarios del usuario).
  http.get(`${API}/calendars`, () => HttpResponse.json(calendarsFx)),

  // GET /activities/calendar?calendarId&fromUtc&toUtc → CalendarEventHeader[] enriquecido.
  // Scopeado por calendarId: el default sirve el fixture principal; el resto, su fixture
  // por id. No filtra por rango (suficiente como spec; el backend real sí filtrará).
  http.get(`${API}/activities/calendar`, ({ request }) => {
    const calendarId = new URL(request.url).searchParams.get('calendarId');
    if (!calendarId || calendarId === DEFAULT_CALENDAR_ID) {
      return HttpResponse.json(calendarViewFx);
    }
    return HttpResponse.json(viewById[calendarId] ?? []);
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
      summaryById[calendarId] ?? { volume: 0, totalTimeMin: 0, totalLoad: 0, byBlock: [] },
    );
  }),
];
