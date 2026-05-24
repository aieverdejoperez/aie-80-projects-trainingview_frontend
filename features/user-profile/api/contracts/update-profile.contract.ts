// API contract — PUT /users/me/profile
// Actualiza los datos del perfil del usuario autenticado. Único endpoint del
// feature user-profile (de momento). Schema con `transform` para reconciliar
// `time_zone` / `timezone` que la API legacy aceptaba en ambas formas.
//
// Migrado de `lib/api/contracts/user-profile.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const UpdateProfileRequestSchema = z
  .object({
    first_name: z.string().trim().min(2).max(80),
    last_name: z.string().trim().min(2).max(80),
    birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    phone: z.string().trim().max(24).optional().nullable(),
    avatar_url: z.string().url().optional().nullable(),
    time_zone: z.string().min(2).max(80).optional(),
    timezone: z.string().min(2).max(80).optional(),
  })
  .transform((response) => {
    const timeZone = response.time_zone ?? response.timezone;
    if (!timeZone) {
      throw new Error('Invalid profile update payload');
    }

    return {
      first_name: response.first_name,
      last_name: response.last_name,
      birthdate: response.birthdate,
      phone: response.phone ?? null,
      avatar_url: response.avatar_url ?? null,
      time_zone: timeZone,
    };
  });
export type UpdateProfileRequest = z.input<typeof UpdateProfileRequestSchema>;
export type UpdateProfileRequestPayload = z.output<typeof UpdateProfileRequestSchema>;

export async function updateProfileRequest(body: UpdateProfileRequest): Promise<void> {
  const parsed = UpdateProfileRequestSchema.parse(body);
  try {
    await apiClient.put('users/me/profile', { json: parsed }).json();
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
