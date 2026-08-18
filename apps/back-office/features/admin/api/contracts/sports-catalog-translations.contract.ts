import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';

const GROUP = 'backoffice/sports-catalog';

export const CatalogTranslationItemSchema = z
  .object({
    entityType: z.string(),
    entityId: z.string().uuid(),
    locale: z.string(),
    isSource: z.boolean(),
    name: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export type CatalogTranslationItem = z.infer<typeof CatalogTranslationItemSchema>;

export const CatalogTranslationsViewSchema = z
  .object({
    entityType: z.string(),
    entityId: z.string().uuid(),
    items: z.array(CatalogTranslationItemSchema),
  })
  .strict();

export type CatalogTranslationsView = z.infer<typeof CatalogTranslationsViewSchema>;

export const UpsertCatalogTranslationRequestSchema = z
  .object({
    locale: z.string().trim().min(1, 'El locale es obligatorio'),
    name: z.string().trim().min(1, 'El nombre es obligatorio'),
    sourceLocale: z.string().trim().min(1).optional(),
  })
  .strict();

export type UpsertCatalogTranslationRequest = z.infer<typeof UpsertCatalogTranslationRequestSchema>;

async function fetchTranslations(path: string): Promise<CatalogTranslationsView> {
  const response = await apiClient.get(path, { throwHttpErrors: false });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las traducciones.',
    'No tienes permisos para ver las traducciones de este elemento.',
  );
  return CatalogTranslationsViewSchema.parse(payload);
}

async function upsertTranslation(
  path: string,
  input: UpsertCatalogTranslationRequest,
): Promise<CatalogTranslationItem> {
  const body = UpsertCatalogTranslationRequestSchema.parse(input);
  const response = await apiClient.put(path, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo guardar la traducción.',
    'No tienes permisos para guardar traducciones de este elemento.',
  );
  return CatalogTranslationItemSchema.parse(payload);
}

export function fetchSportTranslations(sportId: string): Promise<CatalogTranslationsView> {
  return fetchTranslations(`${GROUP}/sports/${sportId}/translations`);
}

export function upsertSportTranslation(
  sportId: string,
  input: UpsertCatalogTranslationRequest,
): Promise<CatalogTranslationItem> {
  return upsertTranslation(`${GROUP}/sports/${sportId}/translations/${input.locale}`, input);
}

export function fetchDisciplineTranslations(
  disciplineId: string,
): Promise<CatalogTranslationsView> {
  return fetchTranslations(`${GROUP}/disciplines/${disciplineId}/translations`);
}

export function upsertDisciplineTranslation(
  disciplineId: string,
  input: UpsertCatalogTranslationRequest,
): Promise<CatalogTranslationItem> {
  return upsertTranslation(
    `${GROUP}/disciplines/${disciplineId}/translations/${input.locale}`,
    input,
  );
}

export function fetchExerciseTranslations(exerciseId: string): Promise<CatalogTranslationsView> {
  return fetchTranslations(`${GROUP}/exercises/${exerciseId}/translations`);
}

export function upsertExerciseTranslation(
  exerciseId: string,
  input: UpsertCatalogTranslationRequest,
): Promise<CatalogTranslationItem> {
  return upsertTranslation(`${GROUP}/exercises/${exerciseId}/translations/${input.locale}`, input);
}

export function fetchMetricTranslations(metricId: string): Promise<CatalogTranslationsView> {
  return fetchTranslations(`${GROUP}/metrics/${metricId}/translations`);
}

export function upsertMetricTranslation(
  metricId: string,
  input: UpsertCatalogTranslationRequest,
): Promise<CatalogTranslationItem> {
  return upsertTranslation(`${GROUP}/metrics/${metricId}/translations/${input.locale}`, input);
}

export function fetchFactorTranslations(factorId: string): Promise<CatalogTranslationsView> {
  return fetchTranslations(`${GROUP}/factors/${factorId}/translations`);
}

export function upsertFactorTranslation(
  factorId: string,
  input: UpsertCatalogTranslationRequest,
): Promise<CatalogTranslationItem> {
  return upsertTranslation(`${GROUP}/factors/${factorId}/translations/${input.locale}`, input);
}

export function fetchFactorCategoryTranslations(
  categoryId: string,
): Promise<CatalogTranslationsView> {
  return fetchTranslations(`${GROUP}/training-factor-categories/${categoryId}/translations`);
}

export function upsertFactorCategoryTranslation(
  categoryId: string,
  input: UpsertCatalogTranslationRequest,
): Promise<CatalogTranslationItem> {
  return upsertTranslation(
    `${GROUP}/training-factor-categories/${categoryId}/translations/${input.locale}`,
    input,
  );
}
