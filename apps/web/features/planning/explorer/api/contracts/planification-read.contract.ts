import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { type TrainingListParams, toTrainingSearchParams } from './training-scope.contract';

const PlanificationCycleSchema = z
  .object({ name: z.string(), start_date: z.string(), end_date: z.string() })
  .strict();

const PlanificationOwnerSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().min(1),
    access_mode: z.literal('owner'),
    owner_user_id: z.string().uuid(),
    season_id: z.string().uuid().optional(),
    season_name: z.string().min(1).optional(),
    cycles: z.array(PlanificationCycleSchema).optional(),
  })
  .strict();

const PlanificationPublicSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().min(1),
    access_mode: z.literal('public'),
    season_id: z.string().uuid().optional(),
    season_name: z.string().min(1).optional(),
    cycles: z.array(PlanificationCycleSchema).optional(),
  })
  .strict();

export const PlanificationReadSchema = z.discriminatedUnion('access_mode', [
  PlanificationOwnerSchema,
  PlanificationPublicSchema,
]);
export type PlanificationRead = z.infer<typeof PlanificationReadSchema>;
export const PlanificationReadPageSchema = z
  .object({
    items: z.array(PlanificationReadSchema),
    next_cursor: z.string().nullable(),
  })
  .strict();
export type PlanificationReadPage = z.infer<typeof PlanificationReadPageSchema>;

export async function listTrainingPlanifications(
  params: TrainingListParams & { seasonId?: string },
): Promise<PlanificationReadPage> {
  const searchParams = toTrainingSearchParams(params);
  if (params.seasonId) searchParams.season_id = params.seasonId;
  const response = await apiClient.get('training/planifications', { searchParams }).json();
  return PlanificationReadPageSchema.parse(response);
}

export async function getTrainingPlanification(
  id: string,
  scope: 'own' | 'public' | 'all' = 'own',
): Promise<PlanificationRead> {
  const response = await apiClient
    .get(`training/planifications/${id}`, { searchParams: { scope } })
    .json();
  return PlanificationReadSchema.parse(response);
}
