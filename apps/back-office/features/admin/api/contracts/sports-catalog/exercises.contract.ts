import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { GROUP } from './shared';

// ── Exercises ───────────────────────────────────────────────────────────────
export const ExerciseSchema = z
  .object({
    id: z.string().uuid(),
    sportId: z.string().uuid(),
    name: z.string(),
    requiredFactorIds: z.array(z.string().uuid()),
  })
  .strict();
export type Exercise = z.infer<typeof ExerciseSchema>;

export async function fetchExercises(): Promise<Exercise[]> {
  const response = await apiClient.get(`${GROUP}/exercises`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los ejercicios.',
    'No tienes permisos para ver los ejercicios.',
  );

  return z.array(ExerciseSchema).parse(payload);
}

export const CreateExerciseRequestSchema = z
  .object({
    sportId: z.string().uuid('Selecciona un deporte'),
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(200, 'El nombre no puede superar 200 caracteres'),
    // Lista de factores requeridos: sin duplicados (se de-duplica con un Set en el
    // form, pero el schema también lo rechaza como red de seguridad del contrato).
    requiredFactorIds: z
      .array(z.string().uuid())
      .optional()
      .refine((ids) => !ids || ids.length === new Set(ids).size, {
        message: 'La lista de factores no puede contener duplicados',
      }),
  })
  .strict();
export type CreateExerciseRequest = z.infer<typeof CreateExerciseRequestSchema>;

export const UpdateExerciseRequestSchema = CreateExerciseRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateExerciseRequest = z.infer<typeof UpdateExerciseRequestSchema>;

export async function createExercise(input: CreateExerciseRequest): Promise<Exercise> {
  const body = CreateExerciseRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/exercises`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el ejercicio.',
    'No tienes permisos para crear ejercicios.',
  );
  return ExerciseSchema.parse(payload);
}

export async function updateExercise(input: UpdateExerciseRequest): Promise<Exercise> {
  const body = UpdateExerciseRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/exercises/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar el ejercicio.',
    'No tienes permisos para actualizar ejercicios.',
  );
  return ExerciseSchema.parse(payload);
}
