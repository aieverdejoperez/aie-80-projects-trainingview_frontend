import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { GROUP } from './shared';

// ── Metrics ─────────────────────────────────────────────────────────────────
export const MetricUnitDefinitionSchema = z
  .object({
    unitCode: z.string().trim().min(1),
    displayUnit: z.string().trim().min(1),
    quantityKind: z.string().trim().min(1),
    hasVolume: z.boolean(),
  })
  .strict();
export type MetricUnitDefinition = z.infer<typeof MetricUnitDefinitionSchema>;

export async function fetchMetricUnitDefinitions(): Promise<MetricUnitDefinition[]> {
  const response = await apiClient
    .get(`${GROUP}/metrics/unit-definitions`, { throwHttpErrors: false })
    .json();
  return z.array(MetricUnitDefinitionSchema).parse(response);
}

export const MetricVolumeSchema = z
  .object({
    volume: z.number(),
    volumeUnit: z.string().trim().min(1),
  })
  .strict();
export type MetricVolume = z.infer<typeof MetricVolumeSchema>;

export async function calculateMetricVolume(input: {
  durationSeconds: number;
  unitValue: number;
  unitCode: string;
}): Promise<MetricVolume> {
  const response = await apiClient
    .get(`${GROUP}/metrics/volume`, {
      searchParams: {
        durationSeconds: input.durationSeconds,
        unitValue: input.unitValue,
        unitCode: input.unitCode,
      },
      throwHttpErrors: false,
    })
    .json();
  return MetricVolumeSchema.parse(response);
}

export const MetricSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    measure: z.string(),
  })
  .strict();
export type Metric = z.infer<typeof MetricSchema>;

export async function fetchMetrics(): Promise<Metric[]> {
  const response = await apiClient.get(`${GROUP}/metrics`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las métricas.',
    'No tienes permisos para ver las métricas.',
  );

  return z.array(MetricSchema).parse(payload);
}

export const CreateMetricRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'El nombre es obligatorio')
      .max(200, 'El nombre no puede superar 200 caracteres'),
    measure: z
      .string()
      .trim()
      .min(1, 'La medida es obligatoria')
      .max(50, 'La medida no puede superar 50 caracteres'),
  })
  .strict();
export type CreateMetricRequest = z.infer<typeof CreateMetricRequestSchema>;

export const UpdateMetricRequestSchema = CreateMetricRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateMetricRequest = z.infer<typeof UpdateMetricRequestSchema>;

export async function createMetric(input: CreateMetricRequest): Promise<Metric> {
  const body = CreateMetricRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/metrics`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear la métrica.',
    'No tienes permisos para crear métricas.',
  );
  return MetricSchema.parse(payload);
}

export async function updateMetric(input: UpdateMetricRequest): Promise<Metric> {
  const body = UpdateMetricRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/metrics/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la métrica.',
    'No tienes permisos para actualizar métricas.',
  );
  return MetricSchema.parse(payload);
}

export async function deleteMetric(id: string): Promise<void> {
  const response = await apiClient.delete(`${GROUP}/metrics/${id}`, {
    throwHttpErrors: false,
  });
  await readBackofficeJson<unknown>(
    response,
    'No se pudo eliminar la métrica.',
    'No tienes permisos para eliminar métricas.',
  );
}
