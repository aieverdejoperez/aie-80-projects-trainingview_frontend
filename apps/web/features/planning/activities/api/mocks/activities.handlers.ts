// MSW handlers — dominio ACTIVIDADES (planning).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los endpoints de los contratos activities + activity-result:
//   POST   /activities                          (ConfigureActivity, backend real)
//   POST   /activities/{activityId}/schedule    (ScheduleActivity, backend real)
//   GET    /activities/catalog                  (catálogo, FRONTEND-FIRST: no existe en backend)
//   POST   /activities/{activityId}/result      (RecordActivityResult, R12/TV-863)
//   DELETE /activities/{activityId}/result      (RemoveActivityResult, R12/TV-863)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type { CalendarBlock } from '../../../calendar/api/contracts/calendar-view.contract';
import {
  type CalendarMockEvent,
  addMockEvent,
} from '../../../calendar/api/mocks/calendar.handlers';
import {
  type ActivityResultView,
  RecordActivityResultRequestSchema,
} from '../contracts/activity-result.contract';
import activitiesCatalogFx from './fixtures/activities-catalog.json';

const API = getApiBaseUrl();

// ─── Resultado de actividad (R12) — espejo del backend ──────────────────────────
// Un resultado por actividad (índice único ux_training_session_results_activity).
// Sobre de error {errorCode, errorMessage} con switch explícito de códigos, como
// ActivityResultEndpoints.cs. Los opcionales se OMITEN en la respuesta, nunca null.

const activityResults = new Map<string, ActivityResultView>();

/** Solo para tests: vacía el store in-memory de resultados. */
export function resetActivityResultsMock(): void {
  activityResults.clear();
}

// La ruta real restringe {activityId:guid}: un id no-uuid ni siquiera casa la ruta
// y termina en 404. El mock replica esa frontera devolviendo activity_not_found
// (indistinguible de "actividad de otro usuario", igual que el backend).
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resultError(status: number, errorCode: string, errorMessage: string) {
  return HttpResponse.json({ errorCode, errorMessage }, { status });
}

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

  // POST /activities/{activityId}/schedule → 201 CalendarEventHeader (programación nueva)
  // o 200 con el evento actualizado si el id corresponde a un evento ya en calendario
  // (reprogramación por drag&drop). El contrato real (api-spec + real-app-modules) usa
  // POST para esta ruta, no PATCH: el mock implementa el contrato.
  http.post(`${API}/activities/:activityId/schedule`, async ({ params, request }) => {
    const activityId = params.activityId as string;
    const body = (await request.json().catch(() => ({}))) as {
      startAtUtc?: string;
      durationMinutes?: number;
    };

    // Reprogramación: si el id coincide con un evento existente, movemos su fecha.
    const { calendarEventsMap } = await import('../../../calendar/api/mocks/calendar.handlers');
    let existing: CalendarMockEvent | undefined;
    for (const eventsList of calendarEventsMap.values()) {
      existing = eventsList.find((ev) => ev.eventId === activityId);
      if (existing) break;
    }
    if (existing) {
      if (!body.startAtUtc) {
        return HttpResponse.json({ error: 'invalid_input' }, { status: 400 });
      }
      existing.startAtUtc = body.startAtUtc;
      // Recalcular endAtUtc conservando la duración del evento.
      const existingDuration = existing.durationMin || 60;
      existing.endAtUtc = new Date(
        new Date(body.startAtUtc).getTime() + existingDuration * 60_000,
      ).toISOString();
      existing.subtitle = `${existingDuration} min · ${existing.sport || 'running'}`;
      return HttpResponse.json(existing);
    }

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

  // GET /activities/catalog → { categories, activities } (FRONTEND-FIRST, fixture).
  http.get(`${API}/activities/catalog`, () => HttpResponse.json(activitiesCatalogFx)),

  // POST /activities/{activityId}/result → 201 ActivityResultView.
  // Cuerpo opcional: vacío es válido y significa "la hice" (CA-R12-001).
  http.post(`${API}/activities/:activityId/result`, async ({ params, request }) => {
    const activityId = params.activityId as string;
    if (!UUID_PATTERN.test(activityId)) {
      return resultError(404, 'activity_not_found', 'La actividad no existe.');
    }
    if (activityResults.has(activityId)) {
      return resultError(409, 'result_already_exists', 'La actividad ya tiene resultado.');
    }
    const body = (await request.json().catch(() => ({}))) ?? {};
    const parsed = RecordActivityResultRequestSchema.safeParse(body);
    if (!parsed.success) {
      return resultError(400, 'validation_failed', 'El resultado no es válido.');
    }
    const { rpe, durationMin, distanceM, notes } = parsed.data;
    const result: ActivityResultView = {
      activityId,
      // Misma serialización que el backend: ISO-8601 UTC con precisión de segundos.
      recordedAtUtc: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      // Opcionales presentes solo si vienen: se OMITEN, jamás se serializan null.
      ...(rpe !== undefined && { rpe }),
      ...(durationMin !== undefined && { durationMin }),
      ...(distanceM !== undefined && { distanceM }),
      ...(notes !== undefined && { notes }),
      status: 'completed',
    };
    activityResults.set(activityId, result);
    return HttpResponse.json(result, { status: 201 });
  }),

  // DELETE /activities/{activityId}/result → 204. La actividad vuelve a `planned`
  // derivado en la siguiente lectura del calendario (CA-R12-007).
  http.delete(`${API}/activities/:activityId/result`, ({ params }) => {
    const activityId = params.activityId as string;
    if (!UUID_PATTERN.test(activityId)) {
      return resultError(404, 'activity_not_found', 'La actividad no existe.');
    }
    if (!activityResults.has(activityId)) {
      return resultError(404, 'result_not_found', 'La actividad no tiene resultado.');
    }
    activityResults.delete(activityId);
    return new HttpResponse(null, { status: 204 });
  }),
];
