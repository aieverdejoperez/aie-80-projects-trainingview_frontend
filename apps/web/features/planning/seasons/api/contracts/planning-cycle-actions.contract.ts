// API contract — CRUD granular de ciclos de la temporada (F2 editor jerárquico).
//
// ── FRONTEND-FIRST (TV-713, TV-706) ─────────────────────────────────────
// AppApi NO expone hoy estos endpoints. Este contrato + sus mocks MSW son la
// SPEC EJECUTABLE para Pedro (temporadas de entrenamiento). Casing snake_case,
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
// TODO Pedro: implementar estos 9 endpoints en AppApi/SeasonEndpoints.cs con
// persistencia contra PostgreSQL. El mock devuelve siempre el árbol afectado para
// que el frontend invalide el query de detalle sin rehacer el GET completo.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import {
  MacrocycleSchema,
  MesoTypeSchema,
  MesocycleSchema,
  MicroFocusSchema,
  MicrocycleSchema,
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
    objectives: z.string().max(500).default(''),
    color: z.string().max(40).optional(),
    target_event: z.string().max(120).optional(),
    target_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD')
      .optional(),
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
    target_tss: z.number().int().min(0).optional(),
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
