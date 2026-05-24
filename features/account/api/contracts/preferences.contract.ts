// API contract — Preferencias (R052). Tema, unidades, locale, accesibilidad.
//
// Migrado de `lib/api/contracts/account.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const UserPreferencesSchema = z.object({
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
  timezone: z.string(),
  locale: z.string().min(2).max(8),
  date_format: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
  reduce_motion: z.boolean(),
  high_contrast: z.boolean(),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export async function getUserPreferences(): Promise<UserPreferences> {
  const response = await apiClient.get('users/me/preferences').json();
  return UserPreferencesSchema.parse(response);
}

export async function updateUserPreferences(
  body: Partial<UserPreferences>,
): Promise<UserPreferences> {
  const response = await apiClient.patch('users/me/preferences', { json: body }).json();
  return UserPreferencesSchema.parse(response);
}
