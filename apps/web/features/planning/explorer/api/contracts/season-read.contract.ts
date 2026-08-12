import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import {
  AccessModeSchema,
  type TrainingListParams,
  type TrainingReadScopeSchema,
  toTrainingSearchParams,
} from './training-scope.contract';

const SeasonReadBaseSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().min(1),
    sport: z.string().min(1),
    start_date: z.string(),
    end_date: z.string().nullable(),
    access_mode: AccessModeSchema,
  })
  .strict();

export const SeasonReadSchema = z.discriminatedUnion('access_mode', [
  SeasonReadBaseSchema.extend({
    access_mode: z.literal('owner'),
    owner_user_id: z.string().uuid(),
    status: z.string(),
  }).strict(),
  SeasonReadBaseSchema.extend({
    access_mode: z.literal('public'),
    owner_user_id: z.string().uuid().optional(),
    status: z.string().optional(),
  }).strict(),
]);
export type SeasonRead = z.infer<typeof SeasonReadSchema>;

export const SeasonReadPageSchema = z
  .object({
    items: z.array(SeasonReadSchema),
    next_cursor: z.string().nullable(),
  })
  .strict();
export type SeasonReadPage = z.infer<typeof SeasonReadPageSchema>;

export async function listTrainingSeasons(params: TrainingListParams): Promise<SeasonReadPage> {
  const response = await apiClient
    .get('training/seasons', { searchParams: toTrainingSearchParams(params) })
    .json();
  return SeasonReadPageSchema.parse(response);
}

export async function getTrainingSeason(
  id: string,
  scope: z.infer<typeof TrainingReadScopeSchema> = 'own',
): Promise<SeasonRead> {
  const response = await apiClient
    .get(`training/seasons/${id}`, { searchParams: { scope } })
    .json();
  return SeasonReadSchema.parse(response);
}
