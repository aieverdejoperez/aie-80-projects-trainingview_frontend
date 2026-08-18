import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { GROUP } from './shared';

// ── Exercise Variants (TV-938) ──────────────────────────────────
export const ExerciseVariantFactorLinkSchema = z.object({
  id: z.string().uuid(),
  metadata: z.record(z.unknown()).nullable().optional(),
});
export type ExerciseVariantFactorLink = z.infer<typeof ExerciseVariantFactorLinkSchema>;

export const ExerciseVariantSchema = z
  .object({
    id: z.string().uuid(),
    exerciseId: z.string().uuid(),
    name: z.string(),
    description: z.string().nullable().optional(),
    requiredFactorIds: z.array(z.string().uuid()),
    requiredFactors: z.array(ExerciseVariantFactorLinkSchema).optional(),
    disciplineIds: z.array(z.string().uuid()),
  })
  .strict();
export type ExerciseVariant = z.infer<typeof ExerciseVariantSchema>;

export const CreateExerciseVariantRequestSchema = z
  .object({
    exerciseId: z.string().uuid('Selecciona un ejercicio padre'),
    name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(200),
    description: z.string().nullable().optional(),
    requiredFactorIds: z.array(z.string().uuid()).optional(),
    requiredFactors: z.array(ExerciseVariantFactorLinkSchema).optional(),
    disciplineIds: z.array(z.string().uuid()).optional(),
  })
  .strict();
export type CreateExerciseVariantRequest = z.infer<typeof CreateExerciseVariantRequestSchema>;

export const UpdateExerciseVariantRequestSchema = CreateExerciseVariantRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateExerciseVariantRequest = z.infer<typeof UpdateExerciseVariantRequestSchema>;

export async function fetchExerciseVariants(): Promise<ExerciseVariant[]> {
  const response = await apiClient.get(`${GROUP}/exercise-variants`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las variantes de ejercicios.',
    'No tienes permisos.',
  );
  return z.array(ExerciseVariantSchema).parse(payload);
}

export async function createExerciseVariant(
  input: CreateExerciseVariantRequest,
): Promise<ExerciseVariant> {
  const body = CreateExerciseVariantRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/exercise-variants`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear la variante de ejercicio.',
    'No tienes permisos.',
  );
  return ExerciseVariantSchema.parse(payload);
}

export async function updateExerciseVariant(
  input: UpdateExerciseVariantRequest,
): Promise<ExerciseVariant> {
  const body = UpdateExerciseVariantRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/exercise-variants/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la variante de ejercicio.',
    'No tienes permisos.',
  );
  return ExerciseVariantSchema.parse(payload);
}
