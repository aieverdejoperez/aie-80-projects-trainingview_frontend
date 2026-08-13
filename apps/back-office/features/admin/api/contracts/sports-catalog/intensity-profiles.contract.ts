import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { GROUP } from './shared';

// ── Intensity Profiles ──────────────────────────────────────────────────────
export const IntensityProfileZoneMetricValueSchema = z
  .object({
    metricId: z.string().uuid(),
    lowerValue: z.number(),
    upperValue: z.number(),
  })
  .strict();
export type IntensityProfileZoneMetricValue = z.infer<typeof IntensityProfileZoneMetricValueSchema>;

export const IntensityProfileZoneSchema = z
  .object({
    id: z.string().uuid(),
    zoneNumber: z.number().int().min(0),
    subzoneCode: z.string().nullable().optional(),
    metricValues: z.array(IntensityProfileZoneMetricValueSchema),
  })
  .strict();
export type IntensityProfileZone = z.infer<typeof IntensityProfileZoneSchema>;

export const IntensityProfileSchema = z.preprocess(
  (val: unknown) => {
    if (val && typeof val === 'object') {
      const obj = val as Record<string, unknown>;
      const { intensityZones, ...rest } = obj;
      const rawZones = intensityZones ?? obj.zones;
      const zones = Array.isArray(rawZones) ? rawZones : [];
      return {
        ...rest,
        zones: zones.map((z: unknown) => {
          if (z && typeof z === 'object') {
            const zObj = z as Record<string, unknown>;
            const { metricRanges, ...zRest } = zObj;
            return {
              ...zRest,
              metricValues: metricRanges ?? zObj.metricValues ?? [],
            };
          }
          return z;
        }),
      };
    }
    return val;
  },
  z
    .object({
      id: z.string().uuid(),
      name: z.string(),
      description: z.string().nullable().optional(),
      zones: z.array(IntensityProfileZoneSchema),
    })
    .strict(),
);
export type IntensityProfile = z.infer<typeof IntensityProfileSchema>;

export async function fetchIntensityProfiles(): Promise<IntensityProfile[]> {
  const response = await apiClient.get(`${GROUP}/intensity-profiles`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los perfiles de intensidad.',
    'No tienes permisos para ver los perfiles de intensidad.',
  );

  return z.array(IntensityProfileSchema).parse(payload);
}

export async function fetchIntensityProfile(id: string): Promise<IntensityProfile> {
  const response = await apiClient.get(`${GROUP}/intensity-profiles/${id}`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar el perfil de intensidad.',
    'No tienes permisos para ver el perfil de intensidad.',
  );

  return IntensityProfileSchema.parse(payload);
}

export const CreateIntensityProfileRequestSchema = z
  .object({
    name: z.string().trim().min(1, 'El nombre es obligatorio'),
    description: z.string().nullable().optional(),
  })
  .strict();
export type CreateIntensityProfileRequest = z.infer<typeof CreateIntensityProfileRequestSchema>;

export const UpdateIntensityProfileRequestSchema = CreateIntensityProfileRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateIntensityProfileRequest = z.infer<typeof UpdateIntensityProfileRequestSchema>;

export async function createIntensityProfile(
  input: CreateIntensityProfileRequest,
): Promise<IntensityProfile> {
  const body = CreateIntensityProfileRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/intensity-profiles`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el perfil de intensidad.',
    'No tienes permisos para crear perfiles de intensidad.',
  );
  return IntensityProfileSchema.parse(payload);
}

export async function updateIntensityProfile(
  input: UpdateIntensityProfileRequest,
): Promise<IntensityProfile> {
  const body = UpdateIntensityProfileRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/intensity-profiles/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar el perfil de intensidad.',
    'No tienes permisos para actualizar perfiles de intensidad.',
  );
  return IntensityProfileSchema.parse(payload);
}

export async function deleteIntensityProfile(id: string): Promise<void> {
  const response = await apiClient.delete(`${GROUP}/intensity-profiles/${id}`, {
    throwHttpErrors: false,
  });
  if (!response.ok) {
    await readBackofficeJson(
      response,
      'No se pudo eliminar el perfil de intensidad.',
      'No tienes permisos para eliminar perfiles de intensidad.',
    );
  }
}

// ── Update Zones ──

export const UpdateIntensityProfileZoneMetricValueRequestSchema = z
  .object({
    metricId: z.string().uuid(),
    lowerValue: z.number().min(0),
    upperValue: z.number().min(0),
  })
  .strict();
export type UpdateIntensityProfileZoneMetricValueRequest = z.infer<
  typeof UpdateIntensityProfileZoneMetricValueRequestSchema
>;

export const UpdateIntensityProfileZoneRequestSchema = z
  .object({
    id: z.string().uuid(),
    zoneNumber: z.number().int().min(0),
    subzoneCode: z.string().nullable().optional(),
    metricValues: z.array(UpdateIntensityProfileZoneMetricValueRequestSchema),
  })
  .strict();
export type UpdateIntensityProfileZoneRequest = z.infer<
  typeof UpdateIntensityProfileZoneRequestSchema
>;

export const UpdateIntensityProfileZonesRequestSchema = z
  .object({
    id: z.string().uuid(),
    zones: z.array(UpdateIntensityProfileZoneRequestSchema),
  })
  .strict();
export type UpdateIntensityProfileZonesRequest = z.infer<
  typeof UpdateIntensityProfileZonesRequestSchema
>;

export async function updateIntensityProfileZones(
  input: UpdateIntensityProfileZonesRequest,
): Promise<IntensityProfile> {
  const body = UpdateIntensityProfileZonesRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/intensity-profiles/${body.id}/intensity-zones`, {
    json: {
      zones: body.zones.map((z) => ({
        id: z.id,
        zoneNumber: z.zoneNumber,
        subzoneCode: z.subzoneCode,
        metricRanges: z.metricValues,
      })),
    },
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron actualizar las zonas del perfil.',
    'No tienes permisos para actualizar zonas de perfiles de intensidad.',
  );
  return IntensityProfileSchema.parse(payload);
}
