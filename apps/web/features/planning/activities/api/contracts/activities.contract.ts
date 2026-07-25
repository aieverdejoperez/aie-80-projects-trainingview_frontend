// API contracts — dominio ACTIVIDADES (configurar / programar / catálogo).
//
// Endpoints backend reales (grupo /api/v1/activities, RequireAuthorization):
//   backend/src/apps/webApi/Endpoints/TrainingSession/ActivityEndpoints.cs
//     POST /api/v1/activities            → ConfigureActivity (body ConfigureActivityRequest) → 201 ActivityView
//     POST /api/v1/activities/{id}/schedule → ScheduleActivity (body ScheduleActivityRequest) → 201 { eventId, startAtUtc, durationMin }
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
// Casing: el host .NET serializa camelCase por defecto (los records no llevan
// [JsonPropertyName]); estos schemas usan camelCase en consecuencia.
//
// ── Verdad del backend (read-only review) ──────────────────────────────────
//   ConfigureActivityRequest (ActivityEndpoints.cs): Title (Required, ≤200) +
//     Blocks[] → Sets[] → Iterations[] → PerformedExercises[] → Measurements[].
//     Todos los campos del árbol son requeridos (records C# posicionales).
//   ActivityView (Application/Activities/Shared/ActivityView.cs): ActivityId, UserId,
//     Title, BlockCount → 4 campos, todos requeridos.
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

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── ConfigureActivity — POST /activities ──────────────────────────────────────
// Shape derivada de ConfigureActivityRequest y sus records anidados
// (ActivityEndpoints.cs): Title + árbol Blocks → Sets → Iterations →
// PerformedExercises → Measurements.

export const ConfigureMeasuredFactorRequestSchema = z
  .object({
    factorId: z.string().uuid(),
    value: z.number(),
  })
  .strict();
export type ConfigureMeasuredFactorRequest = z.infer<typeof ConfigureMeasuredFactorRequestSchema>;

export const ConfigurePerformedExerciseRequestSchema = z
  .object({
    exerciseId: z.string().uuid(),
    measurements: z.array(ConfigureMeasuredFactorRequestSchema),
  })
  .strict();
export type ConfigurePerformedExerciseRequest = z.infer<
  typeof ConfigurePerformedExerciseRequestSchema
>;

export const ConfigureActivityIterationRequestSchema = z
  .object({
    sequence: z.number().int(),
    performedExercises: z.array(ConfigurePerformedExerciseRequestSchema),
  })
  .strict();
export type ConfigureActivityIterationRequest = z.infer<
  typeof ConfigureActivityIterationRequestSchema
>;

export const ConfigureActivitySetRequestSchema = z
  .object({
    goal: z.string().max(160),
    order: z.number().int(),
    iterations: z.array(ConfigureActivityIterationRequestSchema),
  })
  .strict();
export type ConfigureActivitySetRequest = z.infer<typeof ConfigureActivitySetRequestSchema>;

export const ConfigureActivityBlockRequestSchema = z
  .object({
    label: z.string().max(120),
    order: z.number().int(),
    sets: z.array(ConfigureActivitySetRequestSchema),
  })
  .strict();
export type ConfigureActivityBlockRequest = z.infer<typeof ConfigureActivityBlockRequestSchema>;

export const ConfigureActivityRequestSchema = z
  .object({
    title: z.string().max(200),
    blocks: z.array(ConfigureActivityBlockRequestSchema),
    sport: z.string().optional(),
    block: z.string().optional(),
  })
  .strict();
export type ConfigureActivityRequest = z.infer<typeof ConfigureActivityRequestSchema>;

/** Respuesta 201 de ConfigureActivity (ActivityView). */
export const ActivityViewSchema = z
  .object({
    activityId: z.string().uuid(),
    userId: z.string().uuid(),
    title: z.string(),
    blockCount: z.number().int(),
  })
  .strict();
export type ActivityView = z.infer<typeof ActivityViewSchema>;

export async function configureActivityRequest(
  body: ConfigureActivityRequest,
): Promise<ActivityView> {
  const response = await apiClient.post('activities', { json: body }).json();
  return ActivityViewSchema.parse(response);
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
// La respuesta NO es el CalendarEventHeader completo: son solo los 3 campos del hueco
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
