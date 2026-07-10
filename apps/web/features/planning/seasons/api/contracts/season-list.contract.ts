// API contract — GET /api/season/list
// Devuelve la lista resumida de TEMPORADAS del usuario (cards en /season/plan).
//
// Doctrina Temporada≠Planificación (SEASON_PLANNING_MODEL.md): la lista es de
// Seasons (el "qué y cuándo": identidad + objetivos A/B/C + KPIs), no de árboles
// de periodización. Antes este contrato (planning-list) devolvía Plannings; el
// árbol vive ahora en plan-detail / plan-versions.
//
// FRONTEND-FIRST: AppApi no expone hoy season/list — el MSW (season-list.handlers)
// + este contrato son la spec. REAL (Pedro): módulo TrainingPlanning, /season/*.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import { SeasonSchema } from './_shared';

// La card del listado es un subset del Season. `.strip()` porque el backend
// puede devolver el Season completo; nos quedamos con los campos del pick sin
// que el `.strict()` heredado rechace el resto.
export const SeasonListItemSchema = SeasonSchema.pick({
  id: true,
  name: true,
  sport: true,
  start_date: true,
  end_date: true,
  status: true,
  objectives: true,
  athlete_id: true,
  athlete_name: true,
  group_id: true,
  group_name: true,
  periodization_model: true,
  sport_distribution: true,
  summary: true,
  active_planning_id: true,
}).strip();
export type SeasonListItem = z.infer<typeof SeasonListItemSchema>;

// Wrapper `.passthrough()`: el backend puede añadir paginación (total, page…)
// sin romper el parse (decisión ef7c5fe, heredada del contrato anterior).
export const SeasonListResponseSchema = z
  .object({
    seasons: z.array(SeasonListItemSchema),
  })
  .passthrough();
export type SeasonListResponse = z.infer<typeof SeasonListResponseSchema>;

// ─── GET season/list ──────────────────────────────────────────────────
// Lista resumida de temporadas del coach/atleta. La consume useSeasonListQuery
// (selector de temporada del top-nav + listado del board).
export async function getSeasonList(): Promise<SeasonListResponse> {
  const response = await apiClient.get('season/list').json();
  return SeasonListResponseSchema.parse(response);
}
