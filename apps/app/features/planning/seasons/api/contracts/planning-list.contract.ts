// API contract — GET /api/planning/list
// Devuelve la lista resumida de plannings del usuario (cards en /seasons).
//
// Migrado de `lib/api/contracts/r013.contract.ts` en TV-527.

import { z } from 'zod';

import { PlanningSchema } from './_shared';

export const PlanningListResponseSchema = z
  .object({
    plannings: z.array(
      PlanningSchema.pick({
        id: true,
        name: true,
        sport: true,
        start_date: true,
        end_date: true,
      }),
    ),
  })
  .strict();
export type PlanningListResponse = z.infer<typeof PlanningListResponseSchema>;
