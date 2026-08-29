// API contract — CRUD granular de ciclos de la temporada (F2 editor jerárquico).
//
// AppApi y los mocks MSW implementan estos endpoints. Casing snake_case,
// .strict() en request/response; misma doctrina que planning-actions.contract.ts.
//
// Árbol de rutas (prefijo `plan/` — el árbol es de la PLANIFICACIÓN, doctrina
// Temporada≠Planificación; antes colgaba de `season/:id`, semánticamente mal):
//
//   POST   plan/:planId/macrocycle                                     → crear Macrocycle
//   PATCH  plan/:planId/macrocycle/:macroId                            → editar Macrocycle
//   DELETE plan/:planId/macrocycle/:macroId                            → borrar Macrocycle
//
//   POST   plan/:planId/macrocycle/:macroId/mesocycle                  → crear Mesocycle
//   PATCH  plan/:planId/macrocycle/:macroId/mesocycle/:mesoId          → editar Mesocycle
//   DELETE plan/:planId/macrocycle/:macroId/mesocycle/:mesoId          → borrar Mesocycle
//
//   POST   plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle          → crear Microcycle
//   PATCH  plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId → editar Microcycle
//   DELETE plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId → borrar Microcycle
//
// NOTA de reordenación: F2 NO incluye drag-and-drop. La reordenación de ciclos se
// añadirá en F3 via POST plan/:planId/macrocycle/:macroId/reorder (array de ids).
//
// Las operaciones devuelven el nodo afectado; los borrados devuelven `{ ok: true }`.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import {
  MacrocycleSchema,
  MesoTypeSchema,
  MesocycleSchema,
  MicroFocusSchema,
  MicrocycleSchema,
  PlanningSchema,
  SessionCategorySchema,
  SessionSchema,
} from './_shared';

// ─── Respuesta de confirmación para borrado ──────────────────────────────────
const OkResponseSchema = z.object({ ok: z.literal(true) }).strict();
type OkResponse = z.infer<typeof OkResponseSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// MACROCYCLE
// ─────────────────────────────────────────────────────────────────────────────

export const CreateMacrocycleRequestSchema = z
  .object({
    name: z.string().min(1).max(80),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    objectives: z.array(z.string().max(120)).default([]),
    color: z.string().max(40).optional(),
    // Referencia a SeasonObjective.id (ver MacrocycleSchema en _shared.ts).
    objective_id: z.string().optional(),
  })
  .strict();
export type CreateMacrocycleRequest = z.infer<typeof CreateMacrocycleRequestSchema>;

export const UpdateMacrocycleRequestSchema = CreateMacrocycleRequestSchema.partial();
export type UpdateMacrocycleRequest = z.infer<typeof UpdateMacrocycleRequestSchema>;

export async function createMacrocycle(
  planningId: string,
  body: CreateMacrocycleRequest,
): Promise<z.infer<typeof MacrocycleSchema>> {
  const parsed = CreateMacrocycleRequestSchema.parse(body);
  const response = await apiClient.post(`plan/${planningId}/macrocycle`, { json: parsed }).json();
  return MacrocycleSchema.parse(response);
}

export async function updateMacrocycle(
  planningId: string,
  macroId: string,
  body: UpdateMacrocycleRequest,
): Promise<z.infer<typeof MacrocycleSchema>> {
  const parsed = UpdateMacrocycleRequestSchema.parse(body);
  const response = await apiClient
    .patch(`plan/${planningId}/macrocycle/${macroId}`, { json: parsed })
    .json();
  return MacrocycleSchema.parse(response);
}

export async function deleteMacrocycle(planningId: string, macroId: string): Promise<OkResponse> {
  const response = await apiClient.delete(`plan/${planningId}/macrocycle/${macroId}`).json();
  return OkResponseSchema.parse(response);
}

// ─────────────────────────────────────────────────────────────────────────────
// MESOCYCLE
// ─────────────────────────────────────────────────────────────────────────────

export const CreateMesocycleRequestSchema = z
  .object({
    name: z.string().min(1).max(60),
    type: MesoTypeSchema,
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    objectives: z.array(z.string().max(120)).default([]),
    focus_label: z.string().max(40).optional(),
    target_neuromuscular_pct: z.number().min(0).max(100).optional(),
    target_cardiovascular_pct: z.number().min(0).max(100).optional(),
    target_metabolic_pct: z.number().min(0).max(100).optional(),
  })
  .strict();
export type CreateMesocycleRequest = z.infer<typeof CreateMesocycleRequestSchema>;

export const UpdateMesocycleRequestSchema = CreateMesocycleRequestSchema.partial();
export type UpdateMesocycleRequest = z.infer<typeof UpdateMesocycleRequestSchema>;

export async function createMesocycle(
  planningId: string,
  macroId: string,
  body: CreateMesocycleRequest,
): Promise<z.infer<typeof MesocycleSchema>> {
  const parsed = CreateMesocycleRequestSchema.parse(body);
  const response = await apiClient
    .post(`plan/${planningId}/macrocycle/${macroId}/mesocycle`, {
      json: parsed,
    })
    .json();
  return MesocycleSchema.parse(response);
}

export async function updateMesocycle(
  planningId: string,
  macroId: string,
  mesoId: string,
  body: UpdateMesocycleRequest,
): Promise<z.infer<typeof MesocycleSchema>> {
  const parsed = UpdateMesocycleRequestSchema.parse(body);
  const response = await apiClient
    .patch(`plan/${planningId}/macrocycle/${macroId}/mesocycle/${mesoId}`, {
      json: parsed,
    })
    .json();
  return MesocycleSchema.parse(response);
}

export async function deleteMesocycle(
  planningId: string,
  macroId: string,
  mesoId: string,
): Promise<OkResponse> {
  const response = await apiClient
    .delete(`plan/${planningId}/macrocycle/${macroId}/mesocycle/${mesoId}`)
    .json();
  return OkResponseSchema.parse(response);
}

// ─────────────────────────────────────────────────────────────────────────────
// MICROCYCLE
// ─────────────────────────────────────────────────────────────────────────────

export const CreateMicrocycleRequestSchema = z
  .object({
    name: z.string().min(1).max(60),
    focus: MicroFocusSchema,
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    notes: z.string().max(300).default(''),
    target_neuromuscular_load: z.number().int().min(0).optional(),
    target_cardiovascular_load: z.number().int().min(0).optional(),
    target_metabolic_load: z.number().int().min(0).optional(),
  })
  .strict();
export type CreateMicrocycleRequest = z.infer<typeof CreateMicrocycleRequestSchema>;

export const UpdateMicrocycleRequestSchema = CreateMicrocycleRequestSchema.partial();
export type UpdateMicrocycleRequest = z.infer<typeof UpdateMicrocycleRequestSchema>;

export async function createMicrocycle(
  planningId: string,
  macroId: string,
  mesoId: string,
  body: CreateMicrocycleRequest,
): Promise<z.infer<typeof MicrocycleSchema>> {
  const parsed = CreateMicrocycleRequestSchema.parse(body);
  const response = await apiClient
    .post(`plan/${planningId}/macrocycle/${macroId}/mesocycle/${mesoId}/microcycle`, {
      json: parsed,
    })
    .json();
  return MicrocycleSchema.parse(response);
}

export async function updateMicrocycle(
  planningId: string,
  macroId: string,
  mesoId: string,
  microId: string,
  body: UpdateMicrocycleRequest,
): Promise<z.infer<typeof MicrocycleSchema>> {
  const parsed = UpdateMicrocycleRequestSchema.parse(body);
  const response = await apiClient
    .patch(`plan/${planningId}/macrocycle/${macroId}/mesocycle/${mesoId}/microcycle/${microId}`, {
      json: parsed,
    })
    .json();
  return MicrocycleSchema.parse(response);
}

export async function deleteMicrocycle(
  planningId: string,
  macroId: string,
  mesoId: string,
  microId: string,
): Promise<OkResponse> {
  const response = await apiClient
    .delete(`plan/${planningId}/macrocycle/${macroId}/mesocycle/${mesoId}/microcycle/${microId}`)
    .json();
  return OkResponseSchema.parse(response);
}

// Mutación atómica del calendario de un único nivel de hermanos. Solo viajan
// los nodos afectados; el backend conserva metadatos y descendientes.
const CycleScheduleItemSchema = z
  .object({
    id: z.string().uuid(),
    create: z.boolean(),
    name: z.string().min(1).max(80),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    type: MesoTypeSchema.optional(),
    focus: MicroFocusSchema.optional(),
    objectives: z.array(z.string().max(120)).optional(),
    notes: z.string().max(300).optional(),
    color: z.string().max(40).optional(),
    objective_id: z.string().uuid().optional(),
  })
  .strict();

export const CycleScheduleBulkRequestSchema = z
  .object({
    level: z.enum(['macro', 'meso', 'micro']),
    macro_id: z.string().uuid().optional(),
    meso_id: z.string().uuid().optional(),
    cycles: z.array(CycleScheduleItemSchema).min(1),
  })
  .strict();
export type CycleScheduleBulkRequest = z.infer<typeof CycleScheduleBulkRequestSchema>;

export async function applyCycleSchedule(
  planningId: string,
  body: CycleScheduleBulkRequest,
): Promise<z.infer<typeof PlanningSchema>> {
  const parsed = CycleScheduleBulkRequestSchema.parse(body);
  const response = await apiClient
    .post(`plan/${planningId}/cycle-schedule/bulk`, { json: parsed })
    .json();
  return PlanningSchema.parse(response);
}

// SESSION PLAN

export const CreateSessionPlanRequestSchema = z
  .object({
    name: z.string().min(1).max(80),
    type: z.string().min(1).max(40),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    duration_min: z.number().int().min(0).max(600),
    intensity: z.enum(['low', 'moderate', 'high', 'maximal']).default('moderate'),
    description: z.string().max(500).default(''),
    category: SessionCategorySchema.optional(),
    sport_discipline_id: z.string().uuid().optional(),
  })
  .strict();
export type CreateSessionPlanRequest = z.infer<typeof CreateSessionPlanRequestSchema>;

export const UpdateSessionPlanRequestSchema = CreateSessionPlanRequestSchema.partial();
export type UpdateSessionPlanRequest = z.infer<typeof UpdateSessionPlanRequestSchema>;

function sessionPlanPath(
  planningId: string,
  macroId: string,
  mesoId: string,
  microId: string,
): string {
  return `plan/${planningId}/macrocycle/${macroId}/mesocycle/${mesoId}/microcycle/${microId}/session-plan`;
}

export async function createSessionPlan(
  planningId: string,
  macroId: string,
  mesoId: string,
  microId: string,
  body: CreateSessionPlanRequest,
): Promise<z.infer<typeof SessionSchema>> {
  const parsed = CreateSessionPlanRequestSchema.parse(body);
  const response = await apiClient
    .post(sessionPlanPath(planningId, macroId, mesoId, microId), {
      json: parsed,
    })
    .json();
  return SessionSchema.parse(response);
}

export async function updateSessionPlan(
  planningId: string,
  macroId: string,
  mesoId: string,
  microId: string,
  sessionPlanId: string,
  body: UpdateSessionPlanRequest,
): Promise<z.infer<typeof SessionSchema>> {
  const parsed = UpdateSessionPlanRequestSchema.parse(body);
  const response = await apiClient
    .patch(`${sessionPlanPath(planningId, macroId, mesoId, microId)}/${sessionPlanId}`, {
      json: parsed,
    })
    .json();
  return SessionSchema.parse(response);
}

export async function deleteSessionPlan(
  planningId: string,
  macroId: string,
  mesoId: string,
  microId: string,
  sessionPlanId: string,
): Promise<OkResponse> {
  const response = await apiClient
    .delete(`${sessionPlanPath(planningId, macroId, mesoId, microId)}/${sessionPlanId}`)
    .json();
  return OkResponseSchema.parse(response);
}
