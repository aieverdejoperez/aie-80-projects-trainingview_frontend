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

const IntensityZonesApiErrorSchema = z
  .object({
    errorCode: z.string().optional(),
    errorMessage: z.string().optional(),
    message: z.string().optional(),
    title: z.string().optional(),
    detail: z.string().optional(),
    status: z.number().optional(),
  })
  .passthrough();

export type IntensityZonesApiError = Error & {
  status?: number;
  details?: unknown;
  code?: string;
};

function createIntensityZonesApiError(
  payload: unknown,
  status: number,
  fallbackMessage: string,
  forbiddenMessage?: string,
): IntensityZonesApiError {
  const parsed = IntensityZonesApiErrorSchema.safeParse(payload);
  const body = parsed.success ? parsed.data : undefined;
  const code =
    body?.errorCode?.trim() ||
    (typeof body?.status === 'number' ? `http_${body.status}` : `http_${status}`);
  const message =
    (status === 403 && forbiddenMessage) ||
    body?.errorMessage?.trim() ||
    body?.detail?.trim() ||
    body?.message?.trim() ||
    body?.title?.trim() ||
    fallbackMessage;

  const error = new Error(message) as IntensityZonesApiError;
  error.status = status;
  error.details = parsed.success ? parsed.data : payload;
  error.code = code;
  return error;
}

export async function fetchIntensityZones(disciplineId: string): Promise<IntensityZonesView> {
  const response = await apiClient.get(`${GROUP}/disciplines/${disciplineId}/intensity-zones`, {
    throwHttpErrors: false,
  });
  const payload = await response.json().catch(() => undefined);

  if (!response.ok) {
    throw createIntensityZonesApiError(
      payload,
      response.status,
      'No se pudieron cargar las zonas de intensidad.',
      'No tienes permisos para ver las zonas de intensidad.',
    );
  }

  return IntensityZonesViewSchema.parse(payload);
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
  const response = await apiClient.put(`${GROUP}/disciplines/${disciplineId}/intensity-zones`, {
    json: body,
  });
  const payload = await response.json().catch(() => undefined);

  if (!response.ok) {
    throw createIntensityZonesApiError(
      payload,
      response.status,
      'No se pudieron guardar las zonas de intensidad.',
      'No tienes permisos para guardar las zonas de intensidad.',
    );
  }

  return IntensityZonesViewSchema.parse(payload);
}

export async function fetchExerciseIntensityZones(exerciseId: string): Promise<IntensityZone[]> {
  const response = await apiClient.get(`${GROUP}/exercise-definitions/${exerciseId}/intensity`, {
    throwHttpErrors: false,
  });

  if (!response.ok) {
    throw createIntensityZonesApiError(
      await response.json().catch(() => ({})),
      response.status,
      'Error al cargar las zonas de intensidad del ejercicio.',
    );
  }

  const json = await response.json();
  return z.array(IntensityZoneSchema).parse(json);
}

export const ReplaceExerciseIntensityZonesRequestSchema = z
  .object({
    values: z.array(
      z.object({
        zoneNumber: z.number().int().nonnegative(),
        subzoneCode: z.string().trim().length(1).nullable(),
        metricRanges: z.array(IntensityZoneMetricValueSchema),
      }),
    ),
  })
  .strict();
export type ReplaceExerciseIntensityZonesRequest = z.infer<
  typeof ReplaceExerciseIntensityZonesRequestSchema
>;

export async function replaceExerciseIntensityZones(
  exerciseId: string,
  request: ReplaceExerciseIntensityZonesRequest,
): Promise<IntensityZone[]> {
  const response = await apiClient.put(`${GROUP}/exercise-definitions/${exerciseId}/intensity`, {
    json: request,
    throwHttpErrors: false,
  });

  if (!response.ok) {
    throw createIntensityZonesApiError(
      await response.json().catch(() => ({})),
      response.status,
      'Error al reemplazar las zonas de intensidad del ejercicio.',
    );
  }

  const json = await response.json();
  return z.array(IntensityZoneSchema).parse(json);
}
