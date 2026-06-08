// API contract — PUT /users/me/profile (sincronización de perfil desde onboarding)
//
// El paso "Perfil" del wizard persiste el step de onboarding (save-step) Y sincroniza
// los datos al perfil real del usuario. El endpoint es el mismo que usa el feature
// `user-profile` (PUT /api/v1/users/me/profile, REAL-BE), pero por vertical slicing
// (regla B1 boundaries) cada feature declara su PROPIO contrato de transporte en vez
// de importar el de otro feature. Es transporte, no dominio: la "duplicación" del
// schema Zod es intencional y barata (ver CLAUDE.md §10 + handbook SSoT).
//
// Migrado de la llamada cross-feature `updateProfileRequest` de user-profile (TV-526).
// Schema alineado 1:1 con el record C# UpdateProfileRequest (snake_case, time_zone
// requerido). Gap §8 conocido (PATCH de account vs PUT aquí): ver CLAUDE.md §8.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const SyncProfileRequestSchema = z
  .object({
    first_name: z.string().trim().min(2).max(80),
    last_name: z.string().trim().min(2).max(80),
    birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    phone: z.string().trim().max(24).nullable().optional(),
    avatar_url: z.string().url().nullable().optional(),
    time_zone: z.string().min(2).max(80),
  })
  .strict();
export type SyncProfileRequest = z.infer<typeof SyncProfileRequestSchema>;

export async function syncProfileRequest(body: SyncProfileRequest): Promise<void> {
  const parsed = SyncProfileRequestSchema.parse(body);
  try {
    await apiClient.put('users/me/profile', { json: parsed }).json();
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
