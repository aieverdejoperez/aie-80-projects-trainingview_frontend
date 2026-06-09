// API contract: Sports catalog admin (TV-454).
//
// ENDURECIDO strict-by-default.
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   REAL-BE · Este contrato apunta al catálogo de deportes del backoffice real.
//   La pantalla solo expone `name` en formulario y listado, sin traducciones ni
//   columnas extra. Se mantiene el shape mínimo para que el frontend no invente
//   campos que no existen en el modelo vigente.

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
  const response = await apiClient.get('backoffice/sports', { throwHttpErrors: false }).json();
  return z.array(SportCatalogItemSchema).parse(response);
}

export async function createSportCatalogItem(
  body: SportCatalogUpsertRequest,
): Promise<SportCatalogItem> {
  const response = await apiClient
    .post('backoffice/sports', {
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
    .patch(`backoffice/sports/${id}`, {
      json: SportCatalogUpsertRequestSchema.parse(body),
      throwHttpErrors: false,
    })
    .json();
  return SportCatalogItemSchema.parse(response);
}
