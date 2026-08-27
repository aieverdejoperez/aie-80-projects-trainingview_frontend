import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const SportCodeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9-]+$/, {
    message: 'Formato de code inválido (slugify: a-z, 0-9, guiones)',
  });

export const MilestoneMethodSchema = z.enum([
  'measured',
  'modeled',
  'estimated_by_relation',
  'convention_vN',
  'fallback',
]);
export type MilestoneMethod = z.infer<typeof MilestoneMethodSchema>;

export const PhysiologicalAnchorSchema = z.enum(['vt1', 'lt2', 'vt2', 'vo2max', 'max_hr']);
export type PhysiologicalAnchor = z.infer<typeof PhysiologicalAnchorSchema>;

export const MilestoneSchema = z
  .object({
    id: z.string().uuid(),
    sport_id: SportCodeSchema,
    context_id: z.string().uuid().nullable().optional(),
    anchor_type: PhysiologicalAnchorSchema,
    value_min: z.number().min(0),
    value_max: z.number().min(0),
    unit: z.enum(['w', 'bpm', 'pace', 'speed']),
    method: MilestoneMethodSchema,
    measured_at: z.string().datetime(),
    valid_until: z.string().datetime().nullable().optional(),
  })
  .strict();
export type Milestone = z.infer<typeof MilestoneSchema>;

export const TopologicalZoneSchema = z
  .object({
    id: z.string(),
    label: z.string(),
    description: z.string().optional(),
    color_token: z.string(),
    value_min: z.number().nullable(),
    value_max: z.number().nullable(),
    unit: z.enum(['w', 'bpm', 'pace', 'speed']),
  })
  .strict();
export type TopologicalZone = z.infer<typeof TopologicalZoneSchema>;

export const AthleteZonesProfileSchema = z
  .object({
    athlete_id: z.string().uuid(),
    sport_id: SportCodeSchema,
    milestones: z.array(MilestoneSchema),
    topological_bands: z.array(TopologicalZoneSchema),
  })
  .strict();
export type AthleteZonesProfile = z.infer<typeof AthleteZonesProfileSchema>;

export async function getPerformanceZonesProfile(
  athleteId: string,
  sportId: string,
): Promise<AthleteZonesProfile> {
  const response = await apiClient
    .get('performance/athletes/' + athleteId + '/sports/' + sportId + '/zones-profile')
    .json();
  return AthleteZonesProfileSchema.parse(response);
}
