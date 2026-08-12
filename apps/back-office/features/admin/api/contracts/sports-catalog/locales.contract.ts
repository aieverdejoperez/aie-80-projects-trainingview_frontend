import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { GROUP } from './shared';

// ── Supported locales (trivial · opcional) ──────────────────────────────────
export const SupportedLocaleSchema = z
  .object({
    code: z.string(),
    label: z.string(),
    fallbackLocale: z.string().nullable(),
    isActive: z.boolean(),
    isSource: z.boolean(),
    sortOrder: z.number().int(),
  })
  .strict();
export type SupportedLocale = z.infer<typeof SupportedLocaleSchema>;

export const SupportedLocalesViewSchema = z
  .object({
    items: z.array(SupportedLocaleSchema),
  })
  .strict();

export async function fetchSupportedLocales(): Promise<SupportedLocale[]> {
  const response = await apiClient.get(`${GROUP}/locales`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los locales soportados.',
    'No tienes permisos para ver los locales soportados.',
  );
  return SupportedLocalesViewSchema.parse(payload).items;
}

export const CreateSupportedLocaleRequestSchema = z
  .object({
    code: z.string().trim().min(2, 'El código del locale es obligatorio'),
    label: z.string().trim().min(1, 'La etiqueta es obligatoria'),
    fallbackLocale: z.string().trim().min(2).nullable().optional(),
    isActive: z.boolean(),
    isSource: z.boolean(),
    sortOrder: z.number().int().nonnegative(),
  })
  .strict();
export type CreateSupportedLocaleRequest = z.infer<typeof CreateSupportedLocaleRequestSchema>;

export const UpdateSupportedLocaleRequestSchema = z
  .object({
    label: z.string().trim().min(1, 'La etiqueta es obligatoria'),
    fallbackLocale: z.string().trim().min(2).nullable().optional(),
    isActive: z.boolean(),
    isSource: z.boolean(),
    sortOrder: z.number().int().nonnegative(),
  })
  .strict();
export type UpdateSupportedLocaleRequest = z.infer<typeof UpdateSupportedLocaleRequestSchema>;

export async function createSupportedLocale(
  input: CreateSupportedLocaleRequest,
): Promise<SupportedLocale> {
  const body = CreateSupportedLocaleRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/locales`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el locale soportado.',
    'No tienes permisos para crear locales soportados.',
  );
  return SupportedLocaleSchema.parse(payload);
}

export async function updateSupportedLocale(
  code: string,
  input: UpdateSupportedLocaleRequest,
): Promise<SupportedLocale> {
  const body = UpdateSupportedLocaleRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/locales/${encodeURIComponent(code)}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar el locale soportado.',
    'No tienes permisos para actualizar locales soportados.',
  );
  return SupportedLocaleSchema.parse(payload);
}

export async function disableSupportedLocale(code: string): Promise<SupportedLocale> {
  const response = await apiClient.put(`${GROUP}/locales/${encodeURIComponent(code)}/disable`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo desactivar el locale soportado.',
    'No tienes permisos para desactivar locales soportados.',
  );
  return SupportedLocaleSchema.parse(payload);
}
