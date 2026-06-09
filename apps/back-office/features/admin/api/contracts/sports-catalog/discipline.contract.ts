// API contract: Sports catalog admin CRUD (TV-657).
// Backend source of truth: /api/v1/backoffice/sports-catalog/*.

import { apiClient } from '@shared/api';
import { z } from 'zod';

const UuidSchema = z.string().uuid();

export const SportsCatalogSportSchema = z.object({
  id: UuidSchema,
  name: z.string().min(1).max(200),
});
export type SportsCatalogSport = z.infer<typeof SportsCatalogSportSchema>;

export const SportsCatalogDisciplineSchema = z.object({
  id: UuidSchema,
  sportId: UuidSchema,
  name: z.string().min(1).max(200),
  exerciseIds: z.array(UuidSchema),
});
export type SportsCatalogDiscipline = z.infer<typeof SportsCatalogDisciplineSchema>;

export const SportsCatalogDisciplineTranslationSchema = z.object({
  entityType: z.literal('discipline'),
  entityId: UuidSchema,
  locale: z.string().min(2).max(20),
  isSource: z.boolean(),
  name: z.string().min(1).max(200),
  updatedAt: z.string().datetime(),
});
export type SportsCatalogDisciplineTranslation = z.infer<
  typeof SportsCatalogDisciplineTranslationSchema
>;

export const SportsCatalogDisciplineTranslationsSchema = z.object({
  entityType: z.literal('discipline'),
  entityId: UuidSchema,
  items: z.array(SportsCatalogDisciplineTranslationSchema),
});
export type SportsCatalogDisciplineTranslations = z.infer<
  typeof SportsCatalogDisciplineTranslationsSchema
>;

export const SportsCatalogDisciplineUpsertSchema = z.object({
  sportId: UuidSchema,
  name: z.string().trim().min(2).max(200),
  exerciseIds: z.array(UuidSchema).optional(),
});
export type SportsCatalogDisciplineUpsert = z.infer<typeof SportsCatalogDisciplineUpsertSchema>;

export async function fetchSportsCatalogSports(): Promise<SportsCatalogSport[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/sports', {
      throwHttpErrors: false,
    })
    .json();
  return z.array(SportsCatalogSportSchema).parse(response);
}

export async function fetchSportsCatalogDisciplines(): Promise<SportsCatalogDiscipline[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/disciplines', {
      throwHttpErrors: false,
    })
    .json();
  return z.array(SportsCatalogDisciplineSchema).parse(response);
}

export async function fetchSportsCatalogDiscipline(id: string): Promise<SportsCatalogDiscipline> {
  const response = await apiClient
    .get(`backoffice/sports-catalog/disciplines/${id}`, {
      throwHttpErrors: false,
    })
    .json();
  return SportsCatalogDisciplineSchema.parse(response);
}

export async function fetchSportsCatalogDisciplineTranslations(
  id: string,
): Promise<SportsCatalogDisciplineTranslations> {
  const response = await apiClient
    .get(`backoffice/sports-catalog/disciplines/${id}/translations`, {
      throwHttpErrors: false,
    })
    .json();
  return SportsCatalogDisciplineTranslationsSchema.parse(response);
}

export async function createSportsCatalogDiscipline(
  body: SportsCatalogDisciplineUpsert,
): Promise<SportsCatalogDiscipline> {
  const parsed = SportsCatalogDisciplineUpsertSchema.parse(body);
  const response = await apiClient
    .post('backoffice/sports-catalog/disciplines', {
      json: parsed,
      throwHttpErrors: false,
    })
    .json();
  return SportsCatalogDisciplineSchema.parse(response);
}

export async function updateSportsCatalogDiscipline(
  id: string,
  body: SportsCatalogDisciplineUpsert,
): Promise<SportsCatalogDiscipline> {
  const parsed = SportsCatalogDisciplineUpsertSchema.parse(body);
  const response = await apiClient
    .put(`backoffice/sports-catalog/disciplines/${id}`, {
      json: parsed,
      throwHttpErrors: false,
    })
    .json();
  return SportsCatalogDisciplineSchema.parse(response);
}
