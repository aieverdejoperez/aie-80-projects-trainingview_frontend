// API contract — GET /api/planning/list
// Devuelve la lista resumida de plannings del usuario (cards en /seasons).
//
// Migrado de `lib/api/contracts/r013.contract.ts` en TV-527.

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
      }),
    ),
  })
  .strict();
export type PlanningListResponse = z.infer<typeof PlanningListResponseSchema>;
