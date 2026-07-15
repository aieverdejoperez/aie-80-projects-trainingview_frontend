// API contract — GET/PATCH /api/plan/:planId
//
// Detalle COMPLETO de una PLANIFICACIÓN: la jerarquía entera de periodización
// (Planning → Macrocycle → Mesocycle → Microcycle → Day → Session).
//
// Doctrina Temporada≠Planificación (SEASON_PLANNING_MODEL.md): el árbol es de
// la Planificación (versionada, N por temporada), NO de la Temporada. Por eso
// la ruta es `plan/:planId` (antes vivía en `season/:id`, semánticamente mal).
// La planificación ACTIVA de una temporada se obtiene sin conocer su id vía
// GET season/:seasonId/plan/active (plan-versions.contract.ts).
//
// ── FRONTEND-FIRST (gap backend) ──────────────────────────────────────
// AppApi NO expone hoy estos endpoints. Este contrato es la SPEC EJECUTABLE
// para Pedro (módulo TrainingPlanning). Casing snake_case del feature.
//
// Rutas:
//   GET   plan/:planId  → PlanningSchema (árbol completo)
//   PATCH plan/:planId  → PlanningSchema (guarda la edición del árbol)

import { apiClient } from '@/lib/api/client';
import type { z } from 'zod';

import { PlanningSchema } from './_shared';

// ─── GET plan/:planId ─────────────────────────────────────────────────
// La respuesta es la planificación COMPLETA con toda su jerarquía anidada.
export const PlanDetailResponseSchema = PlanningSchema;
export type PlanDetailResponse = z.infer<typeof PlanDetailResponseSchema>;

export async function getPlanDetail(planId: string): Promise<PlanDetailResponse> {
  const response = await apiClient.get(`plan/${planId}`).json();
  return PlanDetailResponseSchema.parse(response);
}

// ─── PATCH plan/:planId ───────────────────────────────────────────────
// PATCH PARCIAL: solo viajan los campos que cambian (un rename manda `{name}`;
// guardar el árbol manda `{macrocycles}`). El servidor conserva lo omitido —
// omitir `macrocycles` NUNCA borra el árbol. Quedan fuera los campos de
// servidor (`id` viaja en la URL; `updated_at` lo fija el backend; `season_id`
// es inmutable — un plan no cambia de temporada).
export const PlanUpdateRequestSchema = PlanningSchema.omit({
  id: true,
  updated_at: true,
  season_id: true,
}).partial();
export type PlanUpdateRequest = z.infer<typeof PlanUpdateRequestSchema>;

export async function updatePlan(
  planId: string,
  body: PlanUpdateRequest,
): Promise<PlanDetailResponse> {
  const response = await apiClient.patch(`plan/${planId}`, { json: body }).json();
  return PlanDetailResponseSchema.parse(response);
}
