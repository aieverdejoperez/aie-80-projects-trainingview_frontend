// API contract — POST /api/planning/create
// Crea un planning nuevo (cabecera; los ciclos se añaden después via update).
//
// Migrado de `lib/api/contracts/r013.contract.ts` en TV-527.

import type { z } from 'zod';

import { PlanningSchema } from './_shared';

export const PlanningCreateRequestSchema = PlanningSchema.omit({
  id: true,
  updated_at: true,
  macrocycles: true,
});
export type PlanningCreateRequest = z.infer<typeof PlanningCreateRequestSchema>;
