// Sports catalog factor contract.
// Backend source of truth: /api/v1/backoffice/sports-catalog/factors*.

import { apiClient } from '@shared/api';
import { z } from 'zod';

const UuidSchema = z.string().uuid();

export const SportsCatalogFactorSchema = z
  .object({
    id: UuidSchema,
    categoryId: UuidSchema,
    name: z.string().min(1).max(200),
    applicableSportIds: z.array(UuidSchema),
    appliesToAllSports: z.boolean(),
  })
  .strict();
export type SportsCatalogFactor = z.infer<typeof SportsCatalogFactorSchema>;

export async function fetchSportsCatalogFactors(): Promise<SportsCatalogFactor[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/factors', {
      throwHttpErrors: false,
    })
    .json();
  return z.array(SportsCatalogFactorSchema).parse(response);
}
