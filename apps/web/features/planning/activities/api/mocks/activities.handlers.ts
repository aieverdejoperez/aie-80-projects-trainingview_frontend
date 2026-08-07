// MSW handlers — dominio ACTIVIDADES (planning).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre los endpoints de los contratos activities + activity-result:
//   POST   /activities                          (CreateActivity, alta planificada R12: espejo del backend en curso)
//   POST   /activities/{activityId}/schedule    (ScheduleActivity, backend real)
//   GET    /activities/catalog                  (catálogo, FRONTEND-FIRST: no existe en backend)
//   POST   /activities/{activityId}/result      (RecordActivityResult, R12/TV-863)
//   DELETE /activities/{activityId}/result      (RemoveActivityResult, R12/TV-863)
//
// Las URL se resuelven con `getApiBaseUrl()`, nunca leyendo `process.env` directo.

import { getApiBaseUrl } from '@/lib/api/base-url';
import sportsDisciplinesFx from '@/shared/sports-catalog/fixtures/sports-disciplines.json';
import { http, HttpResponse } from 'msw';
import type { CalendarEvent } from '../../../calendar/api/contracts/calendar-view.contract';
import { addMockEvent, findMockEvent } from '../../../calendar/api/mocks/calendar.handlers';
import { findMockSession } from '../../../sessions/api/mocks/sessions.handlers';
import { CreateActivityRequestSchema } from '../contracts/activities.contract';

/** Id de atleta del fixture = el usuario autenticado. Ver `sessions.handlers.ts`. */
const MOCK_SELF_ATHLETE_ID = 'marti';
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

function isoDay(instant: string): string {
  if (/^\d{4}-\d{2}-\d{2}/.test(instant)) {
    return instant.slice(0, 10);
  }
  const parsed = new Date(instant);
  if (Number.isNaN(parsed.getTime())) {
    return instant.slice(0, 10);
  }
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** ¿La disciplina existe en el catálogo (fixture espejo de sports_catalog)? */
function disciplineExists(sportDisciplineId: string): boolean {
  return sportsDisciplinesFx.some((d) => d.id === sportDisciplineId);
}

export const activitiesHandlers = [
  // POST /activities → 201 con la MISMA CalendarEventHeader que /calendar (R12
  // alta-actividad). Espejo del backend en curso: valida el body contra el propio
  // contrato, exige disciplina del catálogo, resuelve el título vía snapshot de la
  // sesión prescriptiva y responde con eventId uuid REAL — el mock viejo devolvía
  // `act_…` y el contrato del FE (con razón) lo escupía.
  http.post(`${API}/activities`, async ({ request }) => {
    const body = await request.json().catch(() => ({}));
    const parsed = CreateActivityRequestSchema.safeParse(body);
    if (!parsed.success) {
      return resultError(400, 'validation_failed', 'Revisa los datos de la actividad.');
    }
    const { startAtUtc, sessionId, seasonId, sessionPlan } = parsed.data;
    const { sportDisciplineId, durationMinutes } = sessionPlan;
    if (Number.isNaN(Date.parse(startAtUtc))) {
      return resultError(400, 'validation_failed', 'startAtUtc no es un instante válido.');
    }
    if (!disciplineExists(sportDisciplineId)) {
      return resultError(400, 'discipline_not_found', 'La disciplina no existe en el catálogo.');
    }
    // Snapshot de la sesión prescriptiva: ajena == inexistente (mismo 404 opaco
    // que el backend). El título del evento sale del snapshot, no del body.
    const session = sessionId ? findMockSession(sessionId) : undefined;
    if (sessionId && !session) {
      return resultError(404, 'session_not_found', 'La sesión no existe.');
    }

    const statusRaw = ((body as { status?: string }).status ?? 'planned').trim().toLowerCase();
    const mappedStatus =
      statusRaw === 'draft' || statusRaw === 'planificada' || statusRaw === 'borrador'
        ? 'draft'
        : statusRaw === 'completed' || statusRaw === 'realizada'
          ? 'completed'
          : statusRaw === 'planned'
            ? 'planned'
            : 'scheduled';

    const event: CalendarEvent = {
      eventId: crypto.randomUUID(),
      userId: MOCK_USER_ID,
      // seasonId del evento es Guid? en el DTO: solo se refleja si es un uuid real.
      seasonId: seasonId && UUID_PATTERN.test(seasonId) ? seasonId : null,
      sportDisciplineId,
      sessionPlanId: null,
      sessionId: sessionId ?? null,
      sessionResultId: null,
      sourceModule: 'TrainingSession',
      eventType: 'ActivityScheduled',
      scheduled: mappedStatus !== 'draft',
      startAtUtc,
      endAtUtc: new Date(new Date(startAtUtc).getTime() + durationMinutes * 60_000).toISOString(),
      date: isoDay(startAtUtc),
      durationMin: durationMinutes,
      title: sessionPlan.name ?? session?.title ?? null,
      status: mappedStatus,
      sessionPlan: {
        ...sessionPlan,
        category: sessionPlan.category ?? null,
        distanceKm: sessionPlan.distanceKm ?? null,
        zones: sessionPlan.zones ?? null,
      },
    };
    // De quién es el evento lo dice SU SESIÓN, que ya nació con `athleteId`. Sin esto
    // el evento caía en el calendario del entrenador aunque la sesión fuera de otro, y
    // acababa apareciendo en el de todos.
    //
    // `MOCK_SELF_ATHLETE_ID` es el atleta del fixture, o sea "yo": tratarlo como a un
    // tercero mandaría las sesiones propias a un cajón ajeno y desaparecerían del
    // calendario del propio usuario.
    const ownerAthleteId =
      session?.athleteId && session.athleteId !== MOCK_SELF_ATHLETE_ID ? session.athleteId : null;
    addMockEvent(event, ownerAthleteId);
    return HttpResponse.json(event, { status: 201 });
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
      title: 'Actividad programada',
      status: 'Scheduled',
      sessionPlan: null,
    };

    addMockEvent(newEvent);

    return HttpResponse.json(
      {
        eventId: newEvent.eventId,
        startAtUtc: newEvent.startAtUtc,
        durationMin,
      },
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
