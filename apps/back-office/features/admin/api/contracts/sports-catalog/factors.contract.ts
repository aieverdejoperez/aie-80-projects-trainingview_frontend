import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { GROUP } from './shared';

// ── Factors ─────────────────────────────────────────────────────────────────
export const FactorSchema = z
  .object({
    id: z.string().uuid(),
    categoryId: z.string().uuid(),
    name: z.string(),
    applicableSportIds: z.array(z.string().uuid()),
    appliesToAllSports: z.boolean(),
  })
  .strict();
export type Factor = z.infer<typeof FactorSchema>;

/**
 * ¿Es este factor aplicable al deporte dado? Un factor aplica si está marcado para
 * TODOS los deportes (`appliesToAllSports`) o si el deporte está en su lista de
 * deportes aplicables. Se usa para bloquear la selección de factores incompatibles
 * en el editor de ejercicios (UX) y para validar antes de guardar.
 */
export function isFactorApplicableToSport(factor: Factor, sportId: string): boolean {
  return factor.appliesToAllSports || factor.applicableSportIds.includes(sportId);
}

export async function fetchFactors(): Promise<Factor[]> {
  const response = await apiClient.get(`${GROUP}/factors`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los factores.',
    'No tienes permisos para ver los factores.',
  );

  return z.array(FactorSchema).parse(payload);
}

export const CreateFactorRequestSchema = z
  .object({
    categoryId: z.string().uuid('Selecciona una categoría'),
    name: z.string().trim().min(1, 'El nombre es obligatorio'),
    applicableSportIds: z.array(z.string().uuid()).optional(),
  })
  .strict();
export type CreateFactorRequest = z.infer<typeof CreateFactorRequestSchema>;

export const UpdateFactorRequestSchema = CreateFactorRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateFactorRequest = z.infer<typeof UpdateFactorRequestSchema>;

export async function createFactor(input: CreateFactorRequest): Promise<Factor> {
  const body = CreateFactorRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/factors`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el factor.',
    'No tienes permisos para crear factores.',
  );
  return FactorSchema.parse(payload);
}

export async function updateFactor(input: UpdateFactorRequest): Promise<Factor> {
  const body = UpdateFactorRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/factors/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar el factor.',
    'No tienes permisos para actualizar factores.',
  );
  return FactorSchema.parse(payload);
}

// ── Factor categories (read · pobla el select de categoría en el form Factor) ──
export const FactorCategorySchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
  })
  .strict();
export type FactorCategory = z.infer<typeof FactorCategorySchema>;

export async function fetchFactorCategories(): Promise<FactorCategory[]> {
  const response = await apiClient.get(`${GROUP}/training-factor-categories`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las categorías de factores.',
    'No tienes permisos para ver las categorías de factores.',
  );

  return z.array(FactorCategorySchema).parse(payload);
}
