// Contrato — zonas de intensidad del catálogo del sistema (backoffice).
//
//   GET /api/v1/sports-catalog/disciplines/{disciplineId}/intensity-zones
//
// Endpoint PÚBLICO (RequireAuthorization sin permisos de backoffice).
// Devuelve las zonas configuradas en el catálogo del sistema para una disciplina.
// Se usa como FALLBACK cuando el atleta no tiene la disciplina en su perfil.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const SystemIntensityMetricRangeSchema = z
  .object({
    metricId: z.string().uuid(),
    lowerValue: z.number(),
    upperValue: z.number(),
  })
  .strict();

export const SystemIntensityZoneSchema = z
  .object({
    zoneId: z.string().uuid(),
    sequenceOrder: z.number().int().nonnegative(),
    zoneNumber: z.number().int().nonnegative(),
    subzoneCode: z.string().nullable(),
    label: z.string(),
    metricRanges: z.array(SystemIntensityMetricRangeSchema),
  })
  .strict();
export type SystemIntensityZone = z.infer<typeof SystemIntensityZoneSchema>;

export const SystemIntensityMetricSchema = z
  .object({
    metricId: z.string().uuid(),
    name: z.string(),
    measureType: z.string(),
  })
  .strict();

export const DisciplineSystemZonesSchema = z
  .object({
    disciplineId: z.string().uuid(),
    metrics: z.array(SystemIntensityMetricSchema),
    zones: z.array(SystemIntensityZoneSchema),
  })
  .strict();
export type DisciplineSystemZones = z.infer<typeof DisciplineSystemZonesSchema>;

export async function getDisciplineSystemZones(
  disciplineId: string,
): Promise<DisciplineSystemZones | null> {
  try {
    const response = await apiClient
      .get(`sports-catalog/disciplines/${encodeURIComponent(disciplineId)}/intensity-zones`)
      .json();
    return DisciplineSystemZonesSchema.parse(response);
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  } catch (error: any) {
    if (error.name === 'HTTPError' && error.response?.status === 404) {
      return null;
    }
    throw await normalizeApiError(error);
  }
}
