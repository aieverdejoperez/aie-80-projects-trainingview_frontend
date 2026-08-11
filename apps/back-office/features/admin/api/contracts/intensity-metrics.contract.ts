import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';

const GROUP = 'backoffice/sports-catalog';

export const IntensityMetricSchema = z
  .object({
    id: z.string().uuid(),
    disciplineId: z.string().uuid(),
    name: z.string().trim(),
    measureType: z.string().trim(),
  })
  .strict();
export type IntensityMetric = z.infer<typeof IntensityMetricSchema>;

export async function fetchIntensityMetrics(disciplineId: string): Promise<IntensityMetric[]> {
  const response = await apiClient.get(`${GROUP}/disciplines/${disciplineId}/intensity-metrics`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las métricas de intensidad.',
    'No tienes permisos para ver las métricas de intensidad.',
  );
  return z.array(IntensityMetricSchema).parse(payload);
}

export const CreateIntensityMetricRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'El nombre es obligatorio')
      .max(200, 'El nombre no puede superar 200 caracteres'),
    measureType: z
      .string()
      .trim()
      .min(1, 'El tipo de medida es obligatorio')
      .max(200, 'El tipo de medida no puede superar 200 caracteres'),
  })
  .strict();
export type CreateIntensityMetricRequest = z.infer<typeof CreateIntensityMetricRequestSchema>;

export const UpdateIntensityMetricRequestSchema = CreateIntensityMetricRequestSchema.extend({
  id: z.string().uuid(),
  disciplineId: z.string().uuid(),
}).strict();
export type UpdateIntensityMetricRequest = z.infer<typeof UpdateIntensityMetricRequestSchema>;

export async function createIntensityMetric(input: {
  disciplineId: string;
  name: string;
  measureType: string;
}): Promise<IntensityMetric> {
  const { disciplineId, ...payload } = input;
  const body = CreateIntensityMetricRequestSchema.parse(payload);
  const response = await apiClient.post(`${GROUP}/disciplines/${disciplineId}/intensity-metrics`, {
    json: body,
    throwHttpErrors: false,
  });
  const result = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear la métrica de intensidad.',
    'No tienes permisos para crear métricas de intensidad.',
  );
  return IntensityMetricSchema.parse(result);
}

export async function updateIntensityMetric(
  input: UpdateIntensityMetricRequest,
): Promise<IntensityMetric> {
  const body = UpdateIntensityMetricRequestSchema.parse(input);
  const response = await apiClient.put(
    `${GROUP}/disciplines/${body.disciplineId}/intensity-metrics/${body.id}`,
    {
      json: body,
      throwHttpErrors: false,
    },
  );
  const result = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la métrica de intensidad.',
    'No tienes permisos para actualizar métricas de intensidad.',
  );
  return IntensityMetricSchema.parse(result);
}
