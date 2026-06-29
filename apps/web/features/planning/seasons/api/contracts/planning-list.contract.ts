// API contract — GET /api/season/list
// Devuelve la lista resumida de plannings del usuario (cards en /season/seasons).
//
// Migrado de `lib/api/contracts/r013.contract.ts` en TV-527.
//
// F1b (board de coach): además del schema, este contrato expone ya la función
// tipada `getPlanningList` que consume el listado (cards/tabla de /season/seasons).
// Hasta F1a sólo era schema-only; el listado nuevo necesita la llamada cableada
// vía TanStack Query (ver api/queries/use-planning.ts). Ruta alineada con
// detail/create/actions (prefijo `season/`). FRONTEND-FIRST: AppApi no expone
// hoy season/list — el MSW (planning-list.handlers) + este contrato son la spec.
//
// REAL (Pedro): exponer en backend como /season/* (no /planning); transport-mock
// de referencia TV-712 a actualizar.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import { PlanningSchema } from './_shared';

// La card del listado es un subset del Planning. Aparte de los 5 campos base
// (id/name/sport/fechas) el diseño Figma 16059-8602 muestra en cada card el
// estado, a quién está asignada, el modelo de periodización y los KPIs de
// resumen. Todos esos campos son OPCIONALES en el PlanningSchema, así que el
// `.pick` los hereda como opcionales: la card antigua (solo 5 campos) sigue
// parseando y la nueva puede traer el resto.
export const PlanningListResponseSchema = z
  .object({
    plannings: z.array(
      // .strip() porque el backend (Pedro) devuelve el Planning completo; nos
      // quedamos solo con los campos del pick, ignorando el resto (mode, macrocycles,
      // updated_at…). Sin .strip(), el schema heredaría .strict() del PlanningSchema
      // padre y rechazaría campos extra — la lista mostraría error en lugar de datos.
      PlanningSchema.pick({
        id: true,
        name: true,
        sport: true,
        start_date: true,
        end_date: true,
        status: true,
        athlete_id: true,
        athlete_name: true,
        group_id: true,
        group_name: true,
        periodization_model: true,
        target_event: true,
        target_date: true,
        sport_distribution: true,
        summary: true,
      }).strip(),
    ),
  })
  .passthrough();
export type PlanningListResponse = z.infer<typeof PlanningListResponseSchema>;

/** Una fila/card del listado de temporadas (subset del Planning). */
export type PlanningListItem = PlanningListResponse['plannings'][number];

// ─── GET season/list ──────────────────────────────────────────────────
// Devuelve la lista resumida de temporadas del coach. El listado (tabla +
// estado vacío) la consume vía usePlanningListQuery.
//
// Compatibilidad: el backend transport-stub devuelve un único planning plano
// en lugar de { plannings: [...] }. Si el response no tiene la clave
// `plannings`, lo envolvemos para que el contrato sea válido.
export async function getPlanningList(): Promise<PlanningListResponse> {
  const response = (await apiClient.get('season/list').json()) as Record<string, unknown>;
  if (
    response &&
    typeof response === 'object' &&
    !Array.isArray(response) &&
    !('plannings' in response)
  ) {
    return { plannings: [response as PlanningListItem] };
  }
  return PlanningListResponseSchema.parse(response);
}
