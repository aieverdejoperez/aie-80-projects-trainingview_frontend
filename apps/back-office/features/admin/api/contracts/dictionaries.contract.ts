// API contract: Dictionaries admin (R025.C08 EJ-10).
// 8 diccionarios canónicos PRD §16 + moderación user_custom_exercises.
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · El catálogo real de deportes/ejercicios vive en BackofficeApi
//     SportsCatalog (SportEndpoints, ExerciseEndpoints, etc.) con OTRO shape. Este
//     contrato es el editor de diccionarios genérico del diseño R025.C08 contra el
//     mock (MOCK_DICTIONARIES). → strict-match al mock. camelCase, prefix backoffice/*.

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const DictionaryTypeSchema = z.enum([
  'sports',
  'exercise_types',
  'equipment',
  'metrics',
  'intensity_zones',
  'test_protocols',
  'chip_categories',
  'user_custom_exercises', // moderación · contenido user-generated
]);
export type DictionaryType = z.infer<typeof DictionaryTypeSchema>;

export const DictionaryEntrySchema = z
  .object({
    id: z.string(),
    type: DictionaryTypeSchema,
    /** Ej. "Running", "Squat", "Z3 Tempo". */
    name: z.string(),
    /** Slug machine-readable (sin espacios). */
    slug: z.string(),
    /** Categoría/grupo (ej. "cardio" para exercise_types). */
    category: z.string().nullable(),
    description: z.string().nullable(),
    isActive: z.boolean(),
    /** Solo aplica a user_custom_exercises (moderación). */
    isApproved: z.boolean().nullable(),
    /** Usuario autor solo aplica a user_custom_exercises. */
    authorEmail: z.string().email().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();
export type DictionaryEntry = z.infer<typeof DictionaryEntrySchema>;

export async function fetchDictionary(type: DictionaryType): Promise<DictionaryEntry[]> {
  const response = await apiClient
    .get(`backoffice/dictionaries/${type}`, { throwHttpErrors: false })
    .json();
  return z.array(DictionaryEntrySchema).parse(response);
}

export async function dictionaryToggleActive(
  type: DictionaryType,
  id: string,
  isActive: boolean,
): Promise<void> {
  await apiClient.patch(`backoffice/dictionaries/${type}/${id}`, {
    json: { isActive },
    throwHttpErrors: false,
  });
}

export async function dictionaryApproveCustom(id: string, approved: boolean): Promise<void> {
  await apiClient.post(
    `backoffice/dictionaries/user_custom_exercises/${id}/${approved ? 'approve' : 'reject'}`,
    {
      throwHttpErrors: false,
    },
  );
}
