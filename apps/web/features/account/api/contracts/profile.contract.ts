// API contract — Perfil del usuario logueado (R047 / R24.C01).
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.1).
// Patrón de referencia: response = la VERDAD del backend, casing único (camelCase),
// `.strict()`, mock alineado. El contrato Zod ES la spec ejecutable.
//
// ── Verdad del backend (read-only review) ──────────────────────────────────
//   GET  /api/v1/users/me/profile  → UserProfileView   (RequireAuthorization)
//     backend/src/Modules/UserProfile/Application/Profile/GetProfile/UserProfileView.cs
//     Campos REALES: userId, firstName, lastName, birthDate (DateOnly), phone?,
//     avatarUrl?, timeZone, sports[] (sportProfileId, sportId, sportCode, isPrimary,
//     level?, weeklySessionsTarget?, preferredSessionDurationMin?, primaryGoal?,
//     experienceYears?). camelCase (el host .NET serializa camelCase por defecto).
//
// ── Findings de la reconciliación FE↔BE (decisión "honesto + merge", CS) ────
//   F1 · El backend NO devuelve email/handle/bio/city/country/locale/oauthProvider/
//        isMinor/twoFactorEnabled/createdAt en este endpoint. El UI los necesita, así:
//          · email + displayName  → se mergean de GET auth/me (useAuthMeQuery).
//          · el resto             → contrato FE-first `profile-extras.contract.ts`
//            (con su mock) hasta que Pedro los añada a UserProfileView. Ver TV-705.
//   F2 · El update real es PUT (no PATCH) y con OTROS campos
//        (first_name/last_name/birthdate/phone/avatar_url/time_zone). El FE manda hoy
//        PATCH con handle/bio/city/country/locale → el backend NO puede satisfacerlo.
//        No se cambia el verbo unilateralmente: gap §8, requiere Pedro. Ver TV-705.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { type ProfileExtras, defaultProfileExtras } from './profile-extras.contract';

/**
 * Identidad mínima que aporta auth/me al merge (email + display name). Tipo estructural
 * local: account NO importa de @/features/auth (regla B1 cross-feature). El query lee el
 * dato del cache de TanStack por su key ['auth','me'].
 */
export interface ProfileIdentity {
  email?: string | null;
  display_name?: string | null;
}

// ═══════════════════════════════════════════════════════════════════════════
// GET /users/me/profile — STRICT, = backend UserProfileView (camelCase)
// ═══════════════════════════════════════════════════════════════════════════

export const UserSportProfileViewSchema = z
  .object({
    sportProfileId: z.string().uuid(),
    sportId: z.number().int(),
    sportCode: z.string().min(1),
    isPrimary: z.boolean(),
    level: z.string().nullable(),
    weeklySessionsTarget: z.number().int().nullable(),
    preferredSessionDurationMin: z.number().int().nullable(),
    primaryGoal: z.string().nullable(),
    experienceYears: z.number().int().nullable(),
  })
  .strict();
export type UserSportProfileView = z.infer<typeof UserSportProfileViewSchema>;

export const UserProfileViewSchema = z
  .object({
    userId: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    /** DateOnly del backend, serializado como "YYYY-MM-DD". */
    birthDate: z.string(),
    phone: z.string().nullable(),
    avatarUrl: z.string().nullable(),
    timeZone: z.string(),
    sports: z.array(UserSportProfileViewSchema),
  })
  .strict();
export type UserProfileView = z.infer<typeof UserProfileViewSchema>;

/** Respuesta cruda y honesta del endpoint (solo lo que el backend garantiza). */
export async function getUserProfile(): Promise<UserProfileView> {
  const response = await apiClient.get('users/me/profile').json();
  return UserProfileViewSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// UserProfile — tipo RICO que consume el UI (nav + settings). COMPUESTO de:
//   UserProfileView (backend) + auth/me (email, displayName) + ProfileExtras (FE-first).
// El shape (snake_case) se mantiene estable para no romper consumidores.
// ═══════════════════════════════════════════════════════════════════════════

export interface UserProfile {
  id: string;
  email: string;
  email_verified: boolean;
  first_name: string;
  last_name: string;
  display_name: string;
  handle: string;
  avatar_url: string | null;
  bio: string;
  phone: string | null;
  date_of_birth: string | null;
  city: string;
  country: string | null;
  timezone: string;
  locale: string;
  oauth_provider: 'google' | 'apple' | 'microsoft' | null;
  is_minor: boolean;
  two_factor_enabled: boolean;
  created_at: string;
  sports: UserSportProfileView[];
}

/**
 * Compone el perfil rico que el UI consume a partir de sus tres fuentes honestas.
 * @param view    GET /users/me/profile (backend)
 * @param auth    identidad de auth/me (email + displayName); puede faltar (loading)
 * @param extras  GET /users/me/profile-extras (FE-first, pendiente de BE → TV-705)
 */
export function composeUserProfile(
  view: UserProfileView,
  auth?: ProfileIdentity | null,
  extras: ProfileExtras = defaultProfileExtras,
): UserProfile {
  const firstName = view.firstName.trim();
  const lastName = view.lastName.trim();
  const fullName = `${firstName} ${lastName}`.trim();
  const email = auth?.email ?? '';
  return {
    id: view.userId,
    email,
    email_verified: extras.email_verified,
    first_name: firstName,
    last_name: lastName,
    display_name: auth?.display_name?.trim() || fullName || email,
    handle: extras.handle,
    avatar_url: view.avatarUrl,
    bio: extras.bio,
    phone: view.phone,
    date_of_birth: view.birthDate,
    city: extras.city,
    country: extras.country,
    timezone: view.timeZone,
    locale: extras.locale,
    oauth_provider: extras.oauth_provider,
    is_minor: extras.is_minor,
    two_factor_enabled: extras.two_factor_enabled,
    created_at: extras.created_at,
    sports: view.sports,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// PATCH /users/me/profile — ⚠️ Finding F2: el backend real expone PUT con OTROS
// campos (first_name/last_name/birthdate/phone/avatar_url/time_zone). Mantener el
// shape FE actual hasta resolver el gap §8 con Pedro (TV-705). El mock lo acepta.
// ═══════════════════════════════════════════════════════════════════════════

export const UserProfileUpdateSchema = z.object({
  first_name: z.string().trim().min(0).max(40).optional(),
  last_name: z.string().trim().min(0).max(40).optional(),
  // FE-first: el FE decide que birthdate/phone forman parte de la escritura de perfil.
  // El backend YA los soporta en PUT /users/me/profile (birthdate DateOnly, phone?);
  // el alineamiento del verbo (PATCH vs PUT) + extras queda para Pedro (gap §8).
  birthdate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  phone: z.string().trim().max(24).nullable().optional(),
  handle: z
    .string()
    .regex(/^[a-z0-9_-]{3,30}$/)
    .optional(),
  bio: z.string().max(500).optional(),
  city: z.string().max(80).optional(),
  country: z.string().length(2).nullable().optional(),
  timezone: z.string().optional(),
  locale: z.string().min(2).max(8).optional(),
  avatar_url: z.string().url().nullable().optional(),
});
export type UserProfileUpdate = z.infer<typeof UserProfileUpdateSchema>;

/** Devuelve el perfil rico recompuesto (backend view + extras; auth/me lo refresca el query). */
export async function updateUserProfile(body: UserProfileUpdate): Promise<UserProfile> {
  const parsed = UserProfileUpdateSchema.parse(body);

  // Read-modify-write: PUT reemplaza el recurso completo en el backend, así que la
  // base del payload es el perfil ACTUAL (mismo GET del contrato). El payload solo
  // pisa lo que el caller envió explícitamente — nunca defaults inventados (un
  // birthdate ausente NO puede convertirse en una fecha fabricada en la BD).
  const currentResponse = await apiClient.get('users/me/profile').json();
  const current = UserProfileViewSchema.parse(currentResponse);

  // Mapear al DTO exacto de C# (UpdateProfileRequest) en PUT /api/v1/users/me/profile.
  // phone/avatar_url distinguen "no enviado" (undefined → conservar actual) de
  // "borrado explícito" (null → escribir null).
  const putPayload = {
    first_name: parsed.first_name ?? current.firstName,
    last_name: parsed.last_name ?? current.lastName,
    birthdate: parsed.birthdate ?? current.birthDate,
    phone: parsed.phone !== undefined ? parsed.phone : current.phone,
    avatar_url: parsed.avatar_url !== undefined ? parsed.avatar_url : current.avatarUrl,
    time_zone: parsed.timezone ?? current.timeZone,
  };

  const response = await apiClient.put('users/me/profile', { json: putPayload }).json();
  return composeUserProfile(UserProfileViewSchema.parse(response));
}

// ═══════════════════════════════════════════════════════════════════════════
// API-GET-users-handle-availability  (R047 + R002.C051 SSO convergence)
// ═══════════════════════════════════════════════════════════════════════════

export const HandleAvailabilitySchema = z
  .object({
    handle: z.string(),
    available: z.boolean(),
    suggestions: z.array(z.string()).max(3),
  })
  .strict();
export type HandleAvailability = z.infer<typeof HandleAvailabilitySchema>;

export async function checkHandleAvailability(handle: string): Promise<HandleAvailability> {
  const response = await apiClient
    .get(`users/handle-availability?handle=${encodeURIComponent(handle)}`)
    .json();
  return HandleAvailabilitySchema.parse(response);
}
