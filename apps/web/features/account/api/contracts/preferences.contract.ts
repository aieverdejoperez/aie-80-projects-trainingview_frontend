// API contract — Preferencias (R052). Tema, unidades, locale, accesibilidad.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Patrón de referencia: profile.contract.ts. `.strict()`, casing único, mock alineado.
//
// FE-first, transport-mock: GET/PATCH users/me/preferences NO existe en el backend
// (verificado read-only). El mock MSW + fixture SON la spec ejecutable. Casing snake_case.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const UserPreferencesSchema = z
  .object({
    theme: z.enum([
      'tv-default',
      'executive',
      'mountain',
      'studio',
      'midnight',
      'paper',
      'sport',
      'wellness',
    ]),
    units_distance: z.enum(['metric', 'imperial']),
    units_weight: z.enum(['kg', 'lbs']),
    units_temperature: z.enum(['celsius', 'fahrenheit']),
    week_starts_on: z.enum(['monday', 'sunday']),
    timezone: z.string().min(1),
    locale: z.string().min(2).max(8),
    use_simplified_vocabulary: z.boolean(),
    date_format: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
    reduce_motion: z.boolean(),
    high_contrast: z.boolean(),
  })
  .strict();
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const UserPreferencesUpdateSchema = UserPreferencesSchema.partial();
export type UserPreferencesUpdate = z.infer<typeof UserPreferencesUpdateSchema>;

export async function getUserPreferences(): Promise<UserPreferences> {
  const response = await apiClient.get('users/me/preferences').json();
  return UserPreferencesSchema.parse(response);
}

export async function updateUserPreferences(body: UserPreferencesUpdate): Promise<UserPreferences> {
  const parsed = UserPreferencesUpdateSchema.parse(body);
  const response = await apiClient.patch('users/me/preferences', { json: parsed }).json();
  return UserPreferencesSchema.parse(response);
}
