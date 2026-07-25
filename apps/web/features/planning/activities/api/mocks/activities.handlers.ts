// MSW handlers — dominio ACTIVIDADES (planning).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los 3 endpoints de features/planning/activities/api/contracts/activities.contract.ts:
//   POST /activities                       (ConfigureActivity, backend real)
//   POST /activities/{activityId}/schedule (ScheduleActivity, backend real)
//   GET  /activities/catalog               (catálogo, FRONTEND-FIRST: no existe en backend)
//
// Las URL se resuelven con `getApiBaseUrl()`, nunca leyendo `process.env` directo.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type { CalendarEvent } from '../../../calendar/api/contracts/calendar-view.contract';
import { addMockEvent, findMockEvent } from '../../../calendar/api/mocks/calendar.handlers';
import activitiesCatalogFx from './fixtures/activities-catalog.json';

const API = getApiBaseUrl();

const MOCK_USER_ID = '11111111-1111-1111-1111-111111111111';
const MOCK_DISCIPLINE_ID = 'd15c0000-0000-4000-8000-000000000009';
const MOCK_SEASON_ID = '2d580000-0000-4000-8000-000000000001';

// In-memory store for configured activities to link with scheduling
const configuredActivities = new Map<string, { title: string }>();

function isoDay(instant: string): string {
  const parsed = new Date(instant);
  return Number.isNaN(parsed.getTime()) ? instant.slice(0, 10) : parsed.toISOString().slice(0, 10);
}

export const activitiesHandlers = [
  // POST /activities → 201 ActivityView (mock transport: eco mínimo del body).
  http.post(`${API}/activities`, async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      blocks?: unknown[];
    };
    const activityId = `act_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
    configuredActivities.set(activityId, { title: body.title ?? 'Actividad sin título' });
    return HttpResponse.json(
      {
        activityId,
        userId: MOCK_USER_ID,
        title: body.title ?? 'Actividad sin título',
        blockCount: Array.isArray(body.blocks) ? body.blocks.length : 0,
      },
      { status: 201 },
    );
  }),

  // POST /activities/{activityId}/schedule → 201 { eventId, startAtUtc, durationMin }.
  //
  // Sirve tanto el alta (programar una actividad configurada) como la REPROGRAMACIÓN de un
  // evento que ya está en el calendario (drag&drop y resize de la vista semanal): si el id
  // corresponde a un evento existente, se le mueve el hueco. El contrato real usa POST para
  // esta ruta, no PATCH, y el body lleva `durationMin` (no `durationMinutes`).
  http.post(`${API}/activities/:activityId/schedule`, async ({ params, request }) => {
    const activityId = params.activityId as string;
    const body = (await request.json().catch(() => ({}))) as {
      startAtUtc?: string;
      durationMin?: number;
    };

    if (!body.startAtUtc) {
      return HttpResponse.json({ error: 'invalid_input' }, { status: 400 });
    }

    const existing = findMockEvent(activityId);
    if (existing) {
      const durationMin = body.durationMin ?? existing.durationMin ?? 60;
      existing.startAtUtc = body.startAtUtc;
      existing.endAtUtc = new Date(
        new Date(body.startAtUtc).getTime() + durationMin * 60_000,
      ).toISOString();
      existing.date = isoDay(body.startAtUtc);
      existing.durationMin = durationMin;
      existing.scheduled = true;
      return HttpResponse.json({
        eventId: existing.eventId,
        startAtUtc: existing.startAtUtc,
        durationMin: existing.durationMin,
      });
    }

    const durationMin = body.durationMin ?? 60;
    const start = body.startAtUtc;
    const config = configuredActivities.get(activityId) ?? { title: 'Actividad programada' };
    const seq = Date.now().toString().slice(-12).padStart(12, '0');

    const newEvent: CalendarEvent = {
      eventId: `e0e0e0e0-0000-4000-8000-${seq}`,
      userId: MOCK_USER_ID,
      seasonId: MOCK_SEASON_ID,
      sportDisciplineId: MOCK_DISCIPLINE_ID,
      sessionPlanId: null,
      sessionId: null,
      sessionResultId: null,
      sourceModule: 'TrainingSession',
      eventType: 'ActivityScheduled',
      scheduled: true,
      startAtUtc: start,
      endAtUtc: new Date(new Date(start).getTime() + durationMin * 60_000).toISOString(),
      date: isoDay(start),
      durationMin,
      title: config.title,
      status: 'Scheduled',
    };

    addMockEvent(newEvent);

    return HttpResponse.json(
      { eventId: newEvent.eventId, startAtUtc: newEvent.startAtUtc, durationMin },
      { status: 201 },
    );
  }),

  // GET /activities/catalog → { categories, activities } (FRONTEND-FIRST, fixture).
  http.get(`${API}/activities/catalog`, () => HttpResponse.json(activitiesCatalogFx)),
];
