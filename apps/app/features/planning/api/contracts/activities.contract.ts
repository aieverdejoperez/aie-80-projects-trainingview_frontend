// API contracts — dominio ACTIVIDADES (configurar / programar / catálogo).
//
// Endpoints backend reales (grupo /api/v1/activities, RequireAuthorization):
//   backend/src/Apps/AppApi/Endpoints/TrainingSession/ActivityEndpoints.cs
//     POST /api/v1/activities            → ConfigureActivity (body ConfigureActivityRequest) → 201 ActivityView
//     POST /api/v1/activities/{id}/schedule → ScheduleActivity (body ScheduleActivityRequest) → 201 CalendarEventHeader
//
// Casing: el host .NET serializa camelCase por defecto (los records no llevan
// [JsonPropertyName]); estos schemas usan camelCase en consecuencia.
//
// El catálogo de actividades (getActivitiesCatalog) es FRONTEND-FIRST: el backend
// AÚN no expone GET /api/v1/activities/catalog. El contrato se deriva de la shape
// local lib/data/activities-catalog.ts y se sirve por mock MSW. Cuando backend lo
// implemente, apuntar este contrato a la ruta real sin cambiar la firma.
//
// Estado: contratos + mocks listos (spec ejecutable). Migración de la UID del
// catálogo/planificador a estos contratos es trabajo aparte (no incluido aquí).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── ConfigureActivity — POST /activities ──────────────────────────────────────
// Shape derivada de ConfigureActivityRequest y sus records anidados
// (ActivityEndpoints.cs): Title + árbol Blocks → Sets → Iterations →
// PerformedExercises → Measurements.

export const ConfigureMeasuredFactorRequestSchema = z.object({
  factorId: z.string().uuid(),
  value: z.number(),
});
export type ConfigureMeasuredFactorRequest = z.infer<typeof ConfigureMeasuredFactorRequestSchema>;

export const ConfigurePerformedExerciseRequestSchema = z.object({
  exerciseId: z.string().uuid(),
  measurements: z.array(ConfigureMeasuredFactorRequestSchema),
});
export type ConfigurePerformedExerciseRequest = z.infer<
  typeof ConfigurePerformedExerciseRequestSchema
>;

export const ConfigureActivityIterationRequestSchema = z.object({
  sequence: z.number().int(),
  performedExercises: z.array(ConfigurePerformedExerciseRequestSchema),
});
export type ConfigureActivityIterationRequest = z.infer<
  typeof ConfigureActivityIterationRequestSchema
>;

export const ConfigureActivitySetRequestSchema = z.object({
  goal: z.string().max(160),
  order: z.number().int(),
  iterations: z.array(ConfigureActivityIterationRequestSchema),
});
export type ConfigureActivitySetRequest = z.infer<typeof ConfigureActivitySetRequestSchema>;

export const ConfigureActivityBlockRequestSchema = z.object({
  label: z.string().max(120),
  order: z.number().int(),
  sets: z.array(ConfigureActivitySetRequestSchema),
});
export type ConfigureActivityBlockRequest = z.infer<typeof ConfigureActivityBlockRequestSchema>;

export const ConfigureActivityRequestSchema = z.object({
  title: z.string().max(200),
  blocks: z.array(ConfigureActivityBlockRequestSchema),
});
export type ConfigureActivityRequest = z.infer<typeof ConfigureActivityRequestSchema>;

/** Respuesta 201 de ConfigureActivity (ActivityView). */
export const ActivityViewSchema = z.object({
  activityId: z.string().uuid(),
  userId: z.string().uuid(),
  title: z.string(),
  blockCount: z.number().int(),
});
export type ActivityView = z.infer<typeof ActivityViewSchema>;

export async function configureActivityRequest(
  body: ConfigureActivityRequest,
): Promise<ActivityView> {
  const response = await apiClient.post('activities', { json: body }).json();
  return ActivityViewSchema.parse(response);
}

// ─── ScheduleActivity — POST /activities/{activityId}/schedule ──────────────────
// Shape derivada de ScheduleActivityRequest (StartAtUtc + DurationMinutes>=1).
// Respuesta 201 = CalendarEventHeader (SharedKernel.Calendar), mismo shape que
// usa calendar-view.contract.ts.

export const ScheduleActivityRequestSchema = z.object({
  startAtUtc: z.string().datetime({ offset: true }),
  durationMinutes: z.number().int().min(1),
});
export type ScheduleActivityRequest = z.infer<typeof ScheduleActivityRequestSchema>;

export const ScheduledActivityHeaderSchema = z.object({
  eventId: z.string().uuid(),
  sourceModule: z.string(),
  eventType: z.string(),
  userId: z.string().uuid(),
  title: z.string(),
  startAtUtc: z.string().datetime({ offset: true }),
  endAtUtc: z.string().datetime({ offset: true }),
  subtitle: z.string().nullable().optional(),
});
export type ScheduledActivityHeader = z.infer<typeof ScheduledActivityHeaderSchema>;

export async function scheduleActivityRequest(
  activityId: string,
  body: ScheduleActivityRequest,
): Promise<ScheduledActivityHeader> {
  const response = await apiClient.post(`activities/${activityId}/schedule`, { json: body }).json();
  return ScheduledActivityHeaderSchema.parse(response);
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

export const CatalogCategorySchema = z.object({
  id: CatalogCategoryIdSchema,
  label: z.string(),
  description: z.string(),
});
export type CatalogCategory = z.infer<typeof CatalogCategorySchema>;

export const CatalogActivitySchema = z.object({
  id: z.string(),
  category: CatalogCategoryIdSchema,
  label: z.string(),
  description: z.string(),
  /** Tipo del store al que mapea al crear una sesión desde aquí. */
  mapsTo: z.string(),
  /** Tag corto para facetar (Resistencia, Equipo, Raqueta…). */
  facet: z.string().optional(),
});
export type CatalogActivity = z.infer<typeof CatalogActivitySchema>;

export const ActivitiesCatalogResponseSchema = z.object({
  categories: z.array(CatalogCategorySchema),
  activities: z.array(CatalogActivitySchema),
});
export type ActivitiesCatalogResponse = z.infer<typeof ActivitiesCatalogResponseSchema>;

export async function getActivitiesCatalog(): Promise<ActivitiesCatalogResponse> {
  const response = await apiClient.get('activities/catalog').json();
  return ActivitiesCatalogResponseSchema.parse(response);
}
