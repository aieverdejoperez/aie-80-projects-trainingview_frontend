// API contract — POST /api/season/create
// Crea una TEMPORADA nueva (Season: identidad + objetivos). El backend auto-crea
// su planificación MAESTRA vacía (version_kind 'master', is_active true) y
// devuelve el Season con `active_planning_id` apuntando a ella.
//
// Doctrina Temporada≠Planificación (SEASON_PLANNING_MODEL.md): crear temporada
// ≠ crear planificación. Las versiones de plan se gestionan en plan-versions.
//
// FRONTEND-FIRST: el MSW (season-list.handlers) + este contrato son la spec.
// REAL (Pedro): módulo TrainingPlanning, /season/*.

import { apiClient } from '@/lib/api/client';
import type { z } from 'zod';

import { SeasonSchema } from './_shared';

// Alta: identidad de la temporada sin campos de servidor. `status`/`objectives`
// tienen default en el schema → opcionales en el body (alta mínima del modal).
export const SeasonCreateRequestSchema = SeasonSchema.omit({
  id: true,
  updated_at: true,
  active_planning_id: true,
});
export type SeasonCreateRequest = z.input<typeof SeasonCreateRequestSchema>;

// ─── POST season/create ───────────────────────────────────────────────
// Respuesta: el Season COMPLETO recién creado, con `active_planning_id` de la
// planificación maestra auto-creada. El modal "Nueva temporada" lo consume vía
// useCreateSeasonMutation; el container navega con el id devuelto.
export const SeasonCreateResponseSchema = SeasonSchema;
export type SeasonCreateResponse = z.infer<typeof SeasonCreateResponseSchema>;

export async function createSeason(body: SeasonCreateRequest): Promise<SeasonCreateResponse> {
  const parsed = SeasonCreateRequestSchema.parse(body);
  const response = await apiClient.post('season/create', { json: parsed }).json();
  return SeasonCreateResponseSchema.parse(response);
}
