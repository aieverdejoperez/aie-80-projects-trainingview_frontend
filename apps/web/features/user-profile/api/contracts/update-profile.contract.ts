// API contract — PUT /users/me/profile
// Actualiza los datos del perfil del usuario autenticado. Único endpoint del
// feature user-profile (de momento).
//
// Migrado de `lib/api/contracts/user-profile.contract.ts` en TV-527.
//
// ── ENDURECIDO strict-by-default (CONTRACT_AUDIT §5/§6, patrón profile.contract.ts) ──
//   REAL-BE (NO frontend-first): la ruta existe en el backend (read-only review):
//     PUT /api/v1/users/me/profile  (RequireAuthorization)
//     backend/src/apps/webApi/Endpoints/UserProfile/UserProfileEndpoints.cs (record
//     UpdateProfileRequest). Campos REALES (snake_case vía [JsonPropertyName]):
//       first_name (req, ≤80) · last_name (req, ≤80) · birthdate (DateOnly) ·
//       phone? (Phone) · avatar_url? (Url) · time_zone (req, ≤80).
//   El request Zod = la VERDAD del backend: casing ÚNICO snake_case, `time_zone`
//   REQUERIDO, sin el alias `timezone` ni el `.transform` de reconciliación (era la
//   laxitud: aceptaba dos casings y resolvía a mano). `.strict()` → un campo extra falla.
//   Findings al pie.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const UpdateProfileRequestSchema = z
  .object({
    first_name: z.string().trim().min(2).max(80),
    last_name: z.string().trim().min(2).max(80),
    birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    phone: z.string().trim().max(24).nullable().optional(),
    avatar_url: z.string().url().nullable().optional(),
    time_zone: z.string().min(2).max(80),
  })
  .strict();
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export async function updateProfileRequest(body: UpdateProfileRequest): Promise<void> {
  const parsed = UpdateProfileRequestSchema.parse(body);
  try {
    await apiClient.put('users/me/profile', { json: parsed }).json();
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ── Findings (endurecimiento strict, 2026-06-05) ───────────────────────────────
//  U1 · REAL-BE: alineado 1:1 con el record C# UpdateProfileRequest. El backend exige
//       `time_zone` (snake_case) requerido → el contrato también. Si el FE manda
//       `timezone`, el parse falla ruidoso (antes lo toleraba con .transform).
//  U2 · Eliminado el alias `timezone` + el `.transform`/throw manual (laxitud de doble
//       casing). Consumidores que pasaban `timezone` actualizados a `time_zone`
//       (components/settings/profile-form.tsx · components/onboarding/step-perfil.tsx).
//  U3 · `phone`/`avatar_url` quedan nullable+optional: el backend los marca opcionales
//       (sin [Required]). `.strict()` rechaza cualquier campo no contemplado.
