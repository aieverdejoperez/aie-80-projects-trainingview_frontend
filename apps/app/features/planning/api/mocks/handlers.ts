// MSW handlers — planning (planning / calendario).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre el endpoint GET /activities/calendar (ver features/planning/api/contracts/calendar-view.contract.ts).

import { http, HttpResponse } from 'msw';
import calendarViewFx from './fixtures/calendar-view.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const calendarHandlers = [
  // GET /activities/calendar?fromUtc&toUtc → CalendarEventHeader[]
  // Mock transport: devuelve el fixture (no filtra por rango; suficiente como spec).
  http.get(`${API}/activities/calendar`, () => HttpResponse.json(calendarViewFx)),
];
