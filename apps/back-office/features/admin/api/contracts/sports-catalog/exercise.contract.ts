// Sports catalog exercise contract.
// Backend source of truth: /api/v1/backoffice/sports-catalog/exercises*.

import { apiClient } from '@shared/api';
import { z } from 'zod';

const UuidSchema = z.string().uuid();

export const SportsCatalogExerciseSchema = z
  .object({
    id: UuidSchema,
    sportId: UuidSchema,
    name: z.string().min(1).max(200),
    requiredFactorIds: z.array(UuidSchema),
  })
  .strict();
export type SportsCatalogExercise = z.infer<typeof SportsCatalogExerciseSchema>;

export const SportsCatalogExerciseUpsertSchema = z
  .object({
    sportId: UuidSchema,
    name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(200),
    requiredFactorIds: z.array(UuidSchema).optional(),
  })
  .strict();
export type SportsCatalogExerciseUpsert = z.infer<typeof SportsCatalogExerciseUpsertSchema>;

export async function fetchSportsCatalogExercises(): Promise<SportsCatalogExercise[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/exercises', {
      throwHttpErrors: false,
    })
    .json();
  return z.array(SportsCatalogExerciseSchema).parse(response);
}

export async function fetchSportsCatalogExercise(id: string): Promise<SportsCatalogExercise> {
  const response = await apiClient
    .get(`backoffice/sports-catalog/exercises/${id}`, {
      throwHttpErrors: false,
    })
    .json();
  return SportsCatalogExerciseSchema.parse(response);
}

export async function createSportsCatalogExercise(
  body: SportsCatalogExerciseUpsert,
): Promise<SportsCatalogExercise> {
  const response = await apiClient
    .post('backoffice/sports-catalog/exercises', {
      json: SportsCatalogExerciseUpsertSchema.parse(body),
      throwHttpErrors: false,
    })
    .json();
  return SportsCatalogExerciseSchema.parse(response);
}

export async function updateSportsCatalogExercise(
  id: string,
  body: SportsCatalogExerciseUpsert,
): Promise<SportsCatalogExercise> {
  const response = await apiClient
    .put(`backoffice/sports-catalog/exercises/${id}`, {
      json: SportsCatalogExerciseUpsertSchema.parse(body),
      throwHttpErrors: false,
    })
    .json();
  return SportsCatalogExerciseSchema.parse(response);
}
