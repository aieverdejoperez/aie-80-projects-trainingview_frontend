import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

const ExerciseSchema = z.object({
  id: z.string().uuid(),
  disciplineId: z.string().uuid(),
  name: z.string(),
});
const VariantSchema = z.object({
  id: z.string().uuid(),
  exerciseId: z.string().uuid(),
  name: z.string(),
  disciplineIds: z.array(z.string().uuid()),
});
const ResponseSchema = z.object({
  exercises: z.array(ExerciseSchema),
  variants: z.array(VariantSchema),
});
export type CatalogExercise = z.infer<typeof ExerciseSchema>;
export type CatalogExerciseVariant = z.infer<typeof VariantSchema>;
export type CatalogExercisesResponse = z.infer<typeof ResponseSchema>;
export async function getCatalogExercises(): Promise<CatalogExercisesResponse> {
  return ResponseSchema.parse(await apiClient.get('sports-catalog/exercises').json());
}
