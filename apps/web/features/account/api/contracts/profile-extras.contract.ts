// API contract FE-FIRST — campos de perfil que el backend AÚN no expone.
//
// Razón (CONTRACT_AUDIT §5, decisión "honesto + merge"): al endurecer
// profile.contract.ts a la verdad del backend (UserProfileView), estos campos
// quedaron huérfanos: el UI los necesita (settings + nav) pero el backend no los
// devuelve en GET /users/me/profile. Este contrato les da una casa honesta y un mock,
// hasta que Pedro los pliegue en UserProfileView. Cuando exista en BE → se borra este
// archivo y composeUserProfile los toma del view. Ticket: TV-705.
//
// GET /api/v1/users/me/profile-extras  (FE-first, transport-mock).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const ProfileExtrasSchema = z
  .object({
    email_verified: z.boolean(),
    handle: z.string(),
    bio: z.string(),
    city: z.string(),
    country: z.string().nullable(),
    locale: z.string().min(2).max(8),
    oauth_provider: z.enum(['google', 'apple', 'microsoft']).nullable(),
    is_minor: z.boolean(),
    two_factor_enabled: z.boolean(),
    created_at: z.string().datetime(),
  })
  .strict();
export type ProfileExtras = z.infer<typeof ProfileExtrasSchema>;

/** Fallback cuando el endpoint aún no respondió (loading) o no hay datos. */
export const defaultProfileExtras: ProfileExtras = {
  email_verified: false,
  handle: '',
  bio: '',
  city: '',
  country: null,
  locale: 'es-ES',
  oauth_provider: null,
  is_minor: false,
  two_factor_enabled: false,
  created_at: new Date(0).toISOString(),
};

export async function getProfileExtras(): Promise<ProfileExtras> {
  const response = await apiClient.get('users/me/profile-extras').json();
  return ProfileExtrasSchema.parse(response);
}
