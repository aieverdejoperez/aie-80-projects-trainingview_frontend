import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { type TrainingListParams, toTrainingSearchParams } from './training-scope.contract';

const ActivityOwnerSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().min(1),
    sport: z.string().min(1),
    start_at_utc: z.string(),
    access_mode: z.literal('owner'),
    owner_user_id: z.string().uuid(),
    season_id: z.string().uuid().optional(),
    planification_id: z.string().uuid().optional(),
    summary: z.string().optional(),
  })
  .strict();

const ActivityPublicSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().min(1),
    sport: z.string().min(1),
    start_at_utc: z.string(),
    access_mode: z.literal('public'),
    owner_user_id: z.string().uuid().optional(),
    summary: z.string().optional(),
  })
  .strict();

export const ActivityReadSchema = z.discriminatedUnion('access_mode', [
  ActivityOwnerSchema,
  ActivityPublicSchema,
]);
export type ActivityRead = z.infer<typeof ActivityReadSchema>;
export const ActivityReadPageSchema = z
  .object({
    items: z.array(ActivityReadSchema),
    next_cursor: z.string().nullable(),
  })
  .strict();
export type ActivityReadPage = z.infer<typeof ActivityReadPageSchema>;

export async function listTrainingActivities(
  params: TrainingListParams & { seasonId?: string; planificationId?: string },
): Promise<ActivityReadPage> {
  const searchParams = toTrainingSearchParams(params);
  if (params.seasonId) searchParams.season_id = params.seasonId;
  if (params.planificationId) searchParams.planification_id = params.planificationId;
  const response = await apiClient.get('training/activities', { searchParams }).json();
  return ActivityReadPageSchema.parse(response);
}

export async function getTrainingActivity(
  id: string,
  scope: 'own' | 'public' | 'all' = 'own',
): Promise<ActivityRead> {
  const response = await apiClient
    .get(`training/activities/${id}`, { searchParams: { scope } })
    .json();
  return ActivityReadSchema.parse(response);
}
