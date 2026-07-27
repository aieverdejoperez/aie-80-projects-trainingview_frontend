// MSW handlers — dominio ACTIVIDADES (planning).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los endpoints de los contratos activities + activity-result:
//   POST   /activities                          (mock puro: ConfigureActivity fue eliminado del backend)
//   POST   /activities/{activityId}/schedule    (ScheduleActivity, backend real)
//   GET    /activities/catalog                  (catálogo, FRONTEND-FIRST: no existe en backend)
//   POST   /activities/{activityId}/result      (RecordActivityResult, R12/TV-863)
//   DELETE /activities/{activityId}/result      (RemoveActivityResult, R12/TV-863)
//
// Las URL se resuelven con `getApiBaseUrl()`, nunca leyendo `process.env` directo.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type { CalendarEvent } from '../../../calendar/api/contracts/calendar-view.contract';
import { addMockEvent, findMockEvent } from '../../../calendar/api/mocks/calendar.handlers';
import {
  type ActivityResultView,
  RecordActivityResultRequestSchema,
} from '../contracts/activity-result.contract';
import activitiesCatalogFx from './fixtures/activities-catalog.json';

const API = getApiBaseUrl();

const MOCK_USER_ID = '11111111-1111-1111-1111-111111111111';
const MOCK_DISCIPLINE_ID = 'd15c0000-0000-4000-8000-000000000009';
const MOCK_SEASON_ID = '2d580000-0000-4000-8000-000000000001';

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
