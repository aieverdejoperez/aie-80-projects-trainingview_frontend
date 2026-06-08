// Sport catalog admin contract.
// Aligns strictly with the backend model.

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const SportCatalogItemSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
  })
  .strict();
export type SportCatalogItem = z.infer<typeof SportCatalogItemSchema>;

export const SportCatalogUpsertRequestSchema = z
  .object({
    name: z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'Máximo 80 caracteres'),
  })
  .strict();
export type SportCatalogUpsertRequest = z.infer<typeof SportCatalogUpsertRequestSchema>;

export async function fetchSportsCatalog(): Promise<SportCatalogItem[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/sports', { throwHttpErrors: false })
    .json();
  return z.array(SportCatalogItemSchema).parse(response);
}

export async function createSportCatalogItem(
  body: SportCatalogUpsertRequest,
): Promise<SportCatalogItem> {
  const response = await apiClient
    .post('backoffice/sports-catalog/sports', {
      json: SportCatalogUpsertRequestSchema.parse(body),
      throwHttpErrors: false,
    })
    .json();
  return SportCatalogItemSchema.parse(response);
}

export async function updateSportCatalogItem(
  id: string,
  body: SportCatalogUpsertRequest,
): Promise<SportCatalogItem> {
  const response = await apiClient
    .put(`backoffice/sports-catalog/sports/${id}`, {
      json: SportCatalogUpsertRequestSchema.parse(body),
      throwHttpErrors: false,
    })
    .json();
  return SportCatalogItemSchema.parse(response);
}
