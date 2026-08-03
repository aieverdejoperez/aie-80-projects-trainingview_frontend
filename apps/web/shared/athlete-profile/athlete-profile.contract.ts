import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const AthleteIntensityMetricRangeSchema = z
  .object({
    metricId: z.string().uuid(),
    lowerValue: z.number().nonnegative(),
    upperValue: z.number().positive(),
  })
  .strict();

export const AthleteIntensityZoneSchema = z
  .object({
    zoneId: z.string().uuid(),
    sequenceOrder: z.number().int().nonnegative(),
    zoneNumber: z.number().int().nonnegative(),
    subzoneCode: z.string().max(1).nullable(),
    label: z.string().min(1),
    metricRanges: z.array(AthleteIntensityMetricRangeSchema).min(1),
  })
  .strict();

export const AthleteIntensityMetricSchema = z
  .object({
    metricId: z.string().uuid(),
    name: z.string().min(1),
    measureType: z.string().min(1),
  })
  .strict();

export const AthleteExerciseIntensityValueSchema = z
  .object({
    zoneId: z.string().uuid(),
    metricId: z.string().uuid(),
    lowerValue: z.number().nonnegative(),
    upperValue: z.number().positive(),
  })
  .strict();

export const AthleteExerciseIntensityOverrideSchema = z
  .object({
    configurationId: z.string().uuid(),
    exerciseId: z.string().uuid(),
    exerciseVariantId: z.string().uuid().nullable(),
    updatedAtUtc: z.string().datetime(),
    values: z.array(AthleteExerciseIntensityValueSchema).min(1),
  })
  .strict();

export const AthleteDisciplineSchema = z
  .object({
    athleteDisciplineId: z.string().uuid(),
    disciplineId: z.string().uuid(),
    sportId: z.string().uuid(),
    disciplineName: z.string().min(1),
    configurationMode: z.enum(['system', 'custom']),
    sourceFingerprint: z.string().nullable(),
    copiedAtUtc: z.string().datetime(),
    isSystemDivergent: z.boolean(),
    metrics: z.array(AthleteIntensityMetricSchema).min(1),
    zones: z.array(AthleteIntensityZoneSchema).min(1),
    exerciseOverrides: z.array(AthleteExerciseIntensityOverrideSchema).default([]),
  })
  .strict();

export const AthleteProfileSchema = z
  .object({
    userId: z.string().uuid(),
    disciplines: z.array(AthleteDisciplineSchema),
  })
  .strict();

export type AthleteProfile = z.infer<typeof AthleteProfileSchema>;
export type AthleteDiscipline = z.infer<typeof AthleteDisciplineSchema>;
export type AthleteIntensityZone = z.infer<typeof AthleteIntensityZoneSchema>;
export type AthleteExerciseIntensityValue = z.infer<typeof AthleteExerciseIntensityValueSchema>;

const ReplaceZonesSchema = z
  .object({
    zones: z.array(AthleteIntensityZoneSchema).min(1),
  })
  .strict();

async function parseProfile(request: Promise<Response>): Promise<AthleteProfile> {
  try {
    const response = await request;
    return AthleteProfileSchema.parse(await response.json());
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

export async function getAthleteProfile(): Promise<AthleteProfile> {
  return parseProfile(apiClient.get('users/me/athlete-profile'));
}

export async function addAthleteDiscipline(disciplineId: string): Promise<AthleteProfile> {
  return parseProfile(
    apiClient.post('users/me/athlete-profile/disciplines', {
      json: { disciplineId },
    }),
  );
}

export async function removeAthleteDiscipline(
  athleteDisciplineId: string,
): Promise<AthleteProfile> {
  return parseProfile(
    apiClient.delete(`users/me/athlete-profile/disciplines/${athleteDisciplineId}`),
  );
}

export async function replaceAthleteIntensityZones(
  athleteDisciplineId: string,
  zones: AthleteIntensityZone[],
): Promise<AthleteProfile> {
  const body = ReplaceZonesSchema.parse({ zones });
  return parseProfile(
    apiClient.put(`users/me/athlete-profile/disciplines/${athleteDisciplineId}/zones`, {
      json: body,
    }),
  );
}

const ReplaceExerciseConfigurationSchema = z
  .object({
    exerciseId: z.string().uuid(),
    exerciseVariantId: z.string().uuid().nullable().optional(),
    values: z.array(AthleteExerciseIntensityValueSchema).min(1),
  })
  .strict();

export async function replaceAthleteExerciseConfiguration(
  athleteDisciplineId: string,
  input: {
    exerciseId: string;
    exerciseVariantId?: string | null;
    values: AthleteExerciseIntensityValue[];
  },
): Promise<AthleteProfile> {
  const body = ReplaceExerciseConfigurationSchema.parse(input);
  return parseProfile(
    apiClient.put(
      `users/me/athlete-profile/disciplines/${athleteDisciplineId}/exercise-configurations`,
      { json: body },
    ),
  );
}

export async function updateAthleteDisciplineFromSystem(
  athleteDisciplineId: string,
): Promise<AthleteProfile> {
  return parseProfile(
    apiClient.post(
      `users/me/athlete-profile/disciplines/${athleteDisciplineId}/update-from-system`,
    ),
  );
}

export async function keepAthleteDisciplineAsCustom(
  athleteDisciplineId: string,
): Promise<AthleteProfile> {
  return parseProfile(
    apiClient.post(`users/me/athlete-profile/disciplines/${athleteDisciplineId}/keep-as-custom`),
  );
}

export interface ReplaceExerciseConfigInput {
  athleteDisciplineId: string;
  exerciseId: string;
  exerciseVariantId?: string | null;
  values: Array<{
    zoneId: string;
    metricId: string;
    lowerValue: number;
    upperValue: number;
  }>;
}
