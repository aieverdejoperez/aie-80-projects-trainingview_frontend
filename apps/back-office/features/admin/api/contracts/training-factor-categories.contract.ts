import { apiClient } from '@shared/api';
import { z } from 'zod';

import { type FactorCategory, FactorCategorySchema } from './sports-catalog.contract';

const GROUP = 'backoffice/sports-catalog';

export const CreateFactorCategoryRequestSchema = z
  .object({
    name: z.string().trim().min(1, 'El nombre es obligatorio'),
  })
  .strict();

export type CreateFactorCategoryRequest = z.infer<typeof CreateFactorCategoryRequestSchema>;

export const UpdateFactorCategoryRequestSchema = CreateFactorCategoryRequestSchema.extend({
  id: z.string().uuid(),
}).strict();

export type UpdateFactorCategoryRequest = z.infer<typeof UpdateFactorCategoryRequestSchema>;

export async function createFactorCategory(
  input: CreateFactorCategoryRequest,
): Promise<FactorCategory> {
  const body = CreateFactorCategoryRequestSchema.parse(input);
  const response = await apiClient
    .post(`${GROUP}/training-factor-categories`, { json: body })
    .json();
  return FactorCategorySchema.parse(response);
}

export async function updateFactorCategory(
  input: UpdateFactorCategoryRequest,
): Promise<FactorCategory> {
  const body = UpdateFactorCategoryRequestSchema.parse(input);
  const response = await apiClient
    .put(`${GROUP}/training-factor-categories/${body.id}`, { json: body })
    .json();
  return FactorCategorySchema.parse(response);
}
