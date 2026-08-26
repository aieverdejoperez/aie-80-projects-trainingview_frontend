// API contracts — dominio ACTIVIDADES (alta planificada / programar / catálogo).
//
// Endpoints (grupo /api/v1/activities, RequireAuthorization):
//   POST /api/v1/activities               → CreateActivity (alta planificada, R12
//     alta-actividad) → 201 con la MISMA ProgrammingEventHeader de /activities/calendar
//   POST /api/v1/activities/{id}/schedule → ScheduleActivity → 201 { eventId,
//     startAtUtc, durationMin }
//
// ⚠️ El viejo ConfigureActivity (Title+blocks → ActivityView con blockCount) fue
// ELIMINADO del backend en la refactor CQRS (~22-07) y RETIRADO de aquí: su mock
// devolvía un activityId no-UUID que el propio contrato rechazaba y el flujo del
// modal moría en silencio (spec R12-alta-actividad, reproducción beta 27-07).
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
// Casing camelCase: los DTO de /activities lo declaran a mano con [JsonPropertyName].
//
// ── Verdad del backend ──────────────────────────────────────────────────────
//   CreateActivity: spec R12-alta-actividad §IN (backend EN PARALELO en tv-be-alta;
//     a 2026-07-27 la ruta aún no está en Endpoints/TrainingActivities). El 201 se
//     ancla al DTO YA TIPADO ActivityCalendarHeaderDto (ActivityCalendarEndpoints.cs),
//     que es 1:1 con ProgrammingEventSchema — el alta comparte proyección con el
//     calendario a propósito: un DTO nuevo sería drift gratuito.
//   ScheduleActivityRequest: StartAtUtc (DateTimeOffset) + DurationMin (Range 1..), opcional.
//   Respuesta 201 schedule = { eventId, startAtUtc?, durationMin } — el hueco asignado,
//     no la cabecera completa del evento.
//
// ── Findings FE↔BE ──────────────────────────────────────────────────────────
//   F1 · `getActivitiesCatalog` es FRONTEND-FIRST (TV-699): el backend AÚN no expone
//        GET /api/v1/activities/catalog. El mock/fixture ES la spec; strict-match a él.
//        `facet` queda `.optional()` porque el fixture tiene actividades sin facet.
//   F2 · El render del catálogo usa el dataset local (lib/data/activities-catalog) por
//        sus campos visuales (icon/accent/surface). El swap requiere enriquecer el DTO.
//
// Estado: contratos + mocks listos (spec ejecutable).

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import {
  type ProgrammingEvent,
  ProgrammingEventSchema,
} from '../../../programming/api/contracts/programming-view.contract';

// ─── CreateActivity — POST /activities (alta planificada, R12 alta-actividad) ───
// Alta de la actividad planificada desde el modal Nueva sesión: disciplina del
// catálogo real, inicio y duración; `sessionId` opcional adjunta la sesión
// prescriptiva propia como snapshot (Activity.SetSession valida la pertenencia) y
// da título al evento. `seasonId` opcional agrupa por temporada.
//
// ⚠️ El campo es `durationMinutes` (spec §IN), NO `durationMin` (ese nombre es el
// del body de /schedule): mezclar los dos perdería la duración en silencio.
//
// Errores {errorCode, errorMessage}: validation_failed 400 · discipline_not_found
// 400 · session_not_found 404 (ajena == inexistente) · 401.

export const CreateActivityRequestSchema = z
  .object({
    /** Disciplina del catálogo real (GET /sports-catalog/disciplines), NUNCA un GUID local. */
    /** Instante de inicio ISO 8601 en UTC. */
    startAtUtc: z.string(),
    /** Sesión prescriptiva propia; adjunta snapshot y aporta el título del evento. */
    sessionId: z.string().uuid().optional(),
    seasonId: z.string().optional(),
    status: z.string().optional(),
    sessionPlan: z
      .object({
        sportDisciplineId: z.string().uuid(),
        name: z.string().min(1).max(80),
        type: z.string().min(1).max(40),
        durationMinutes: z.number().int().min(1),
        intensity: z.enum(['low', 'moderate', 'high', 'maximal']),
        description: z.string().max(500),
        category: z.string().nullable().optional(),
        distanceKm: z.number().min(0).nullable().optional(),
        zones: z
          .array(
            z
              .object({
                zone: z.string(),
                minutes: z.number().int().min(0).nullable(),
                distanceKm: z.number().min(0).nullable(),
              })
              .strict(),
          )
          .optional(),
      })
      .strict(),
  })
  .strict();
export type CreateActivityRequest = z.infer<typeof CreateActivityRequestSchema>;

/** errorCode → copy de UI. La clave es el `errorCode` literal del backend. */
export const CREATE_ACTIVITY_ERROR_MESSAGES: Record<string, string> = {
  validation_failed: 'Revisa los datos de la actividad: hay algún campo no válido.',
  discipline_not_found: 'Ese deporte ya no está en el catálogo. Recarga e inténtalo de nuevo.',
  session_not_found: 'La sesión asociada ya no existe o no es tuya.',
  unauthorized: 'Tu sesión ha caducado. Vuelve a iniciar sesión.',
};

const CREATE_ACTIVITY_FALLBACK_MESSAGE = 'No se pudo crear la actividad en el calendario.';

/** Mensaje de UI para un fallo del alta (ya normalizado o no). */
export function createActivityErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  return (code && CREATE_ACTIVITY_ERROR_MESSAGES[code]) || CREATE_ACTIVITY_FALLBACK_MESSAGE;
}

/**
 * POST activities → 201 con la MISMA ProgrammingEventHeader que GET
 * /activities/calendar (reutiliza ProgrammingEventSchema: cero DTO nuevo).
 */
export async function createActivityRequest(
  body: CreateActivityRequest,
): Promise<ProgrammingEvent> {
  try {
    const response = await apiClient
      .post('activities', { json: CreateActivityRequestSchema.parse(body) })
      .json();
    return ProgrammingEventSchema.parse(response);
  } catch (error) {
    const normalized = await normalizeApiError(error, CREATE_ACTIVITY_FALLBACK_MESSAGE);
    const message = CREATE_ACTIVITY_ERROR_MESSAGES[normalized.code];
    if (message) normalized.message = message;
    throw normalized;
  }
}

// ─── ScheduleActivity — POST /activities/{activityId}/schedule ──────────────────
//
// Endpoint REAL, desplegado en beta (401 sin sesión = existe). Es el que usa el calendario
// para MOVER (drag&drop) y REDIMENSIONAR un evento.
//
// ⚠️ El campo del body es `durationMin`, NO `durationMinutes`. El frontend mandaba
// `durationMinutes` y el backend no lo entiende: la duración se perdía silenciosamente en
// cada resize. Verificado contra el OpenAPI de beta (2026-07-25):
//   body  { startAtUtc: string, durationMin?: int }
//   201   { eventId: uuid, startAtUtc: string?, durationMin: int }
// La respuesta NO es el ProgrammingEventHeader completo: son solo los 3 campos del hueco
// recién asignado.

export const ScheduleActivityRequestSchema = z
  .object({
    startAtUtc: z.string(),
    /** Opcional: omitirlo deja la duración que ya tuviera el evento. */
    durationMin: z.number().int().min(1).optional(),
  })
  .strict();
export type ScheduleActivityRequest = z.infer<typeof ScheduleActivityRequestSchema>;

/** Respuesta 201: el hueco asignado (`startAtUtc` nullable, como en el DTO de calendario). */
export const ScheduleActivityResponseSchema = z
  .object({
    eventId: z.string().uuid(),
    startAtUtc: z.string().nullable(),
    durationMin: z.number().int(),
  })
  .strict();
export type ScheduleActivityResponse = z.infer<typeof ScheduleActivityResponseSchema>;

export async function scheduleActivityRequest(
  activityId: string,
  body: ScheduleActivityRequest,
  options: { keepalive?: boolean } = {},
): Promise<ScheduleActivityResponse> {
  const parsed = ScheduleActivityRequestSchema.parse(body);
  const response = await apiClient
    .post(`activities/${activityId}/schedule`, {
      json: parsed,
      // keepalive: la petición sobrevive al cierre del documento (beforeunload).
      ...(options.keepalive ? { keepalive: true } : {}),
    })
    .json();
  return ScheduleActivityResponseSchema.parse(response);
}

// ─── ActivitiesCatalog — GET /activities/catalog (FRONTEND-FIRST) ───────────────
// ⚠️ El backend AÚN no expone esta ruta. Contrato frontend-first derivado de
// lib/data/activities-catalog.ts (categorías + actividades planificables). Sirve
// la lista para descubrimiento/filtrado en /planning/actividades. Resuelto por
// mock MSW hasta que backend implemente GET /api/v1/activities/catalog.

export const CatalogCategoryIdSchema = z.enum([
  'sports',
  'health-fitness',
  'professional',
  'recovery',
  'nutrition',
]);
export type CatalogCategoryId = z.infer<typeof CatalogCategoryIdSchema>;

export const CatalogCategorySchema = z
  .object({
    id: CatalogCategoryIdSchema,
    label: z.string().min(1),
    description: z.string().min(1),
  })
  .strict();
export type CatalogCategory = z.infer<typeof CatalogCategorySchema>;

export const CatalogActivitySchema = z
  .object({
    id: z.string().min(1),
    category: CatalogCategoryIdSchema,
    label: z.string().min(1),
    description: z.string().min(1),
    /** Tipo del store al que mapea al crear una sesión desde aquí. */
    mapsTo: z.string().min(1),
    /** Tag corto para facetar (Resistencia, Equipo, Raqueta…). FE-first: fixture
     *  tiene actividades sin facet → opcional legítimo de la spec. */
    facet: z.string().optional(),
  })
  .strict();
export type CatalogActivity = z.infer<typeof CatalogActivitySchema>;

export const ActivitiesCatalogResponseSchema = z
  .object({
    categories: z.array(CatalogCategorySchema),
    activities: z.array(CatalogActivitySchema),
  })
  .strict();
export type ActivitiesCatalogResponse = z.infer<typeof ActivitiesCatalogResponseSchema>;

export async function getActivitiesCatalog(): Promise<ActivitiesCatalogResponse> {
  const response = await apiClient.get('activities/catalog').json();
  return ActivitiesCatalogResponseSchema.parse(response);
}

/** DELETE activities/{id} */
export async function deleteActivityRequest(id: string): Promise<void> {
  await apiClient.delete('activities/' + id);
}
