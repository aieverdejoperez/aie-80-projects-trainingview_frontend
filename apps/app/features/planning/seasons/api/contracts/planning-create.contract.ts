// API contract — POST /api/season/create
// Crea una temporada nueva (cabecera; los ciclos se añaden después via update).
//
// Migrado de `lib/api/contracts/r013.contract.ts` en TV-527.
//
// REAL (Pedro): exponer en backend como /season/* (no /planning); transport-mock
// de referencia TV-712 a actualizar.

import { apiClient } from '@/lib/api/client';
import type { z } from 'zod';

import { PlanningSchema } from './_shared';

export const PlanningCreateRequestSchema = PlanningSchema.omit({
  id: true,
  updated_at: true,
  macrocycles: true,
});
export type PlanningCreateRequest = z.infer<typeof PlanningCreateRequestSchema>;

// ─── POST season/create ───────────────────────────────────────────────
// La respuesta es la temporada COMPLETA recién creada (PlanningSchema): el
// backend (mock) genera el id, macrocycles vacíos y updated_at. El alta mínima
// (modal "Nueva temporada") la consume vía useCreateSeasonMutation.
export const PlanningCreateResponseSchema = PlanningSchema;
export type PlanningCreateResponse = z.infer<typeof PlanningCreateResponseSchema>;

export async function createSeason(body: PlanningCreateRequest): Promise<PlanningCreateResponse> {
  const parsed = PlanningCreateRequestSchema.parse(body);
  const response = await apiClient.post('season/create', { json: parsed }).json();
  return PlanningCreateResponseSchema.parse(response);
}
