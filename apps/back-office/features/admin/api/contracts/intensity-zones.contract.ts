import { apiClient } from '@shared/api';
import { z } from 'zod';

const GROUP = 'backoffice/sports-catalog';

export const IntensityZonesMetricSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().trim(),
    measureType: z.string().trim(),
  })
  .strict();
export type IntensityZonesMetric = z.infer<typeof IntensityZonesMetricSchema>;

export const IntensityZoneMetricValueSchema = z
  .object({
    metricId: z.string().uuid(),
    lowerValue: z.number(),
    upperValue: z.number(),
  })
  .strict();
export type IntensityZoneMetricValue = z.infer<typeof IntensityZoneMetricValueSchema>;

export const IntensityZoneSchema = z
  .object({
    id: z.string().uuid(),
    sequenceOrder: z.number().int().nonnegative(),
    zoneNumber: z.number().int().nonnegative(),
    subzoneCode: z.string().trim().length(1).nullable(),
    label: z.string().trim(),
    metricValues: z.array(IntensityZoneMetricValueSchema),
  })
  .strict();
export type IntensityZone = z.infer<typeof IntensityZoneSchema>;

export const IntensityZonesViewSchema = z
  .object({
    disciplineId: z.string().uuid(),
    metrics: z.array(IntensityZonesMetricSchema),
    zones: z.array(IntensityZoneSchema),
  })
  .strict();
export type IntensityZonesView = z.infer<typeof IntensityZonesViewSchema>;

export async function fetchIntensityZones(disciplineId: string): Promise<IntensityZonesView> {
  const response = await apiClient
    .get(`${GROUP}/disciplines/${disciplineId}/intensity-zones`, { throwHttpErrors: false })
    .json();
  return IntensityZonesViewSchema.parse(response);
}

export const ReplaceIntensityZoneMetricValueRequestSchema = IntensityZoneMetricValueSchema;
export type ReplaceIntensityZoneMetricValueRequest = z.infer<
  typeof ReplaceIntensityZoneMetricValueRequestSchema
>;

export const ReplaceIntensityZoneRequestSchema = z
  .object({
    zoneNumber: z.number().int().nonnegative(),
    subzoneCode: z.string().trim().length(1).nullable(),
    metricValues: z.array(ReplaceIntensityZoneMetricValueRequestSchema),
  })
  .strict();
export type ReplaceIntensityZoneRequest = z.infer<typeof ReplaceIntensityZoneRequestSchema>;

export const ReplaceIntensityZonesRequestSchema = z
  .object({
    zones: z.array(ReplaceIntensityZoneRequestSchema),
  })
  .strict();
export type ReplaceIntensityZonesRequest = z.infer<typeof ReplaceIntensityZonesRequestSchema>;

export async function replaceIntensityZones(
  disciplineId: string,
  input: ReplaceIntensityZonesRequest,
): Promise<IntensityZonesView> {
  const body = ReplaceIntensityZonesRequestSchema.parse(input);
  const response = await apiClient
    .put(`${GROUP}/disciplines/${disciplineId}/intensity-zones`, { json: body })
    .json();
  return IntensityZonesViewSchema.parse(response);
}
