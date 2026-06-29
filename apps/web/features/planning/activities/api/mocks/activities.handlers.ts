// MSW handlers — dominio ACTIVIDADES (planning).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los 3 endpoints de features/planning/api/contracts/activities.contract.ts:
//   POST /activities                       (ConfigureActivity, backend real)
//   POST /activities/{activityId}/schedule (ScheduleActivity, backend real)
//   GET  /activities/catalog               (catálogo, FRONTEND-FIRST: no existe en backend)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import activitiesCatalogFx from './fixtures/activities-catalog.json';

const API = getApiBaseUrl();

export const activitiesHandlers = [
  // POST /activities → 201 ActivityView (mock transport: eco mínimo del body).
  http.post(`${API}/activities`, async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      blocks?: unknown[];
    };
    return HttpResponse.json(
      {
        activityId: '9c8b7a6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d',
        userId: '11111111-1111-1111-1111-111111111111',
        title: body.title ?? 'Actividad sin título',
        blockCount: Array.isArray(body.blocks) ? body.blocks.length : 0,
      },
      { status: 201 },
    );
  }),

  // POST /activities/{activityId}/schedule → 201 CalendarEventHeader.
  http.post(`${API}/activities/:activityId/schedule`, async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as {
      startAtUtc?: string;
      durationMinutes?: number;
    };
    const start = body.startAtUtc ?? '2026-06-09T07:00:00+00:00';
    const durationMinutes = body.durationMinutes ?? 60;
    const end = new Date(new Date(start).getTime() + durationMinutes * 60_000).toISOString();
    return HttpResponse.json(
      {
        eventId: '3f2e1d0c-9b8a-4756-8493-2a1b0c9d8e7f',
        sourceModule: 'TrainingSession',
        eventType: 'ActivityScheduled',
        userId: '11111111-1111-1111-1111-111111111111',
        title: 'Actividad programada',
        startAtUtc: start,
        endAtUtc: end,
        subtitle: `${durationMinutes} min`,
      },
      { status: 201 },
    );
  }),

  // GET /activities/catalog → { categories, activities } (FRONTEND-FIRST, fixture).
  http.get(`${API}/activities/catalog`, () => HttpResponse.json(activitiesCatalogFx)),
];
