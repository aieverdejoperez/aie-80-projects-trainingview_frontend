// MSW handlers — dominio ACTIVIDADES (planning).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los 3 endpoints de features/planning/api/contracts/activities.contract.ts:
//   POST /activities                       (ConfigureActivity, backend real)
//   POST /activities/{activityId}/schedule (ScheduleActivity, backend real)
//   GET  /activities/catalog               (catálogo, FRONTEND-FIRST: no existe en backend)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type { CalendarBlock } from '../../../calendar/api/contracts/calendar-view.contract';
import {
  type CalendarMockEvent,
  addMockEvent,
} from '../../../calendar/api/mocks/calendar.handlers';
import activitiesCatalogFx from './fixtures/activities-catalog.json';

const API = getApiBaseUrl();

// In-memory store for configured activities to link with scheduling
const configuredActivities = new Map<
  string,
  { title: string; sport?: string; block?: CalendarBlock }
>();

export const activitiesHandlers = [
  // POST /activities → 201 ActivityView (mock transport: eco mínimo del body).
  http.post(`${API}/activities`, async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      sport?: string;
      block?: CalendarBlock;
      blocks?: unknown[];
    };
    const activityId = `act_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
    configuredActivities.set(activityId, {
      title: body.title ?? 'Actividad sin título',
      sport: body.sport,
      block: body.block,
    });
    return HttpResponse.json(
      {
        activityId,
        userId: '11111111-1111-1111-1111-111111111111',
        title: body.title ?? 'Actividad sin título',
        blockCount: Array.isArray(body.blocks) ? body.blocks.length : 0,
      },
      { status: 201 },
    );
  }),

  // POST /activities/{activityId}/schedule → 201 CalendarEventHeader.
  http.post(`${API}/activities/:activityId/schedule`, async ({ params, request }) => {
    const activityId = params.activityId as string;
    const body = (await request.json().catch(() => ({}))) as {
      startAtUtc?: string;
      durationMinutes?: number;
    };
    const start = body.startAtUtc ?? '2026-06-09T07:00:00+00:00';
    const durationMinutes = body.durationMinutes ?? 60;
    const end = new Date(new Date(start).getTime() + durationMinutes * 60_000).toISOString();

    const config = configuredActivities.get(activityId) ?? {
      title: 'Actividad programada',
      sport: 'running',
      block: 'deportiva',
    };

    const newEvent: CalendarMockEvent = {
      eventId: `ev_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`,
      calendarId: 'c0000000-0000-4000-8000-000000000001',
      sourceModule: 'TrainingSession',
      eventType: 'ActivityScheduled',
      userId: '11111111-1111-1111-1111-111111111111',
      title: config.title,
      startAtUtc: start,
      endAtUtc: end,
      subtitle: `${durationMinutes} min · ${config.sport || 'running'}`,
      block: config.block || 'deportiva',
      load: 50,
      durationMin: durationMinutes,
      position: 0,
      sport: config.sport || 'running',
    };

    addMockEvent(newEvent);

    return HttpResponse.json(newEvent, { status: 201 });
  }),

  // PATCH /activities/:activityId/schedule → updates the start date of the event in calendarEventsMap
  http.patch(`${API}/activities/:activityId/schedule`, async ({ params, request }) => {
    const activityId = params.activityId as string;
    const body = (await request.json().catch(() => ({}))) as {
      startAtUtc?: string;
    };
    if (!body.startAtUtc) {
      return HttpResponse.json({ error: 'invalid_input' }, { status: 400 });
    }

    const { calendarEventsMap } = await import('../../../calendar/api/mocks/calendar.handlers');
    let event: CalendarMockEvent | undefined;
    for (const eventsList of calendarEventsMap.values()) {
      event = eventsList.find((ev) => ev.eventId === activityId);
      if (event) break;
    }

    if (event) {
      event.startAtUtc = body.startAtUtc;
      // Recalculate endAtUtc
      const durationMinutes = event.durationMin || 60;
      const start = new Date(body.startAtUtc);
      event.endAtUtc = new Date(start.getTime() + durationMinutes * 60000).toISOString();

      // Update subtitle to match new duration/sport
      event.subtitle = `${durationMinutes} min · ${event.sport || 'running'}`;

      return HttpResponse.json(event);
    }
    return HttpResponse.json({ error: 'not_found' }, { status: 404 });
  }),

  // GET /activities/catalog → { categories, activities } (FRONTEND-FIRST, fixture).
  http.get(`${API}/activities/catalog`, () => HttpResponse.json(activitiesCatalogFx)),
];
