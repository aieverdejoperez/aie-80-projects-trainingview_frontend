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
//   F2 · RESUELTO. El update real es PUT /api/v1/users/me/profile con el DTO
//        snake_case UpdateProfileRequest (first_name/last_name/birthdate/phone/
//        avatar_url/time_zone). `updateUserProfile` compone el recurso ENTERO a
//        partir del perfil cargado (read-modify-write); ya no se manda PATCH.
//
// ── Nulabilidad: qué permite REALMENTE el DTO (leído en el C#, no en el OpenAPI) ──
//   backend/src/Modules/UserProfile/Application/Profile/GetProfile/UserProfileView.cs
//   + Persistence/Migrations/20260506142006_Init.cs (nullability de columnas):
//     · first_name, last_name, timezone → NOT NULL en BD y no-nullable en C#, pero
//       una cuenta recién registrada los tiene VACÍOS ('' — ProvisionInitialProfile).
//       Por eso el schema NO los relaja a nullable (sería inventar nulabilidad) pero
//       la UI trata '' como "falta por completar" y enseña el fallback.
//     · birth_date → NOT NULL; el provisioning escribe el centinela 1900-01-01.
//     · phone, avatar_url → nullable en C# y en BD → `.nullish()` (null o clave
//       ausente si el host activa DefaultIgnoreCondition) normalizado a null.
//     · sports → lista vacía en una cuenta sin deportes; `.nullish()` → [].
//   `.strict()` se mantiene en el CONJUNTO de claves: es lo que detecta el drift.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import {
  type ProfileExtras,
  ProfileExtrasSchema,
  defaultProfileExtras,
} from './profile-extras.contract';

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

/**
 * Campo que el DTO C# declara nullable (`string?`, `int?`). Acepta null y también la
 * clave ausente — el host serializa nulls hoy, pero un `DefaultIgnoreCondition` en el
 * backend es un cambio de una línea y no debe tumbar el perfil. Normaliza a null para
 * que el tipo que ve el UI siga siendo `T | null` (no `| undefined`).
 */
function dtoNullable<T extends z.ZodTypeAny>(schema: T) {
  return schema.nullish().transform((value) => (value ?? null) as z.infer<T> | null);
}

export const UserSportProfileViewSchema = z
  .object({
    sportProfileId: z.string().uuid(),
    sportId: z.number().int(),
    sportCode: z.string().min(1),
    isPrimary: z.boolean(),
    level: dtoNullable(z.string()),
    weeklySessionsTarget: dtoNullable(z.number().int()),
    preferredSessionDurationMin: dtoNullable(z.number().int()),
    primaryGoal: dtoNullable(z.string()),
    experienceYears: dtoNullable(z.number().int()),
  })
  .strict();
export type UserSportProfileView = z.infer<typeof UserSportProfileViewSchema>;

/**
 * Centinela que escribe el backend al provisionar el perfil cuando aún no conoce la
 * fecha de nacimiento (`UserProfileRepository.UnknownBirthDate`). NO es un dato del
 * usuario: la UI lo muestra como "sin rellenar", no como un cumpleaños de 1900.
 */
export const UNKNOWN_BIRTHDATE = '1900-01-01';

export const UserProfileViewSchema = z
  .object({
    userId: z.string(),
    /** NOT NULL en BD, pero '' en una cuenta recién registrada. */
    firstName: z.string(),
    lastName: z.string(),
    /** DateOnly del backend, serializado como "YYYY-MM-DD" (centinela: 1900-01-01). */
    birthDate: z.string(),
    phone: dtoNullable(z.string()),
    avatarUrl: dtoNullable(z.string()),
    timeZone: z.string(),
    sports: dtoNullable(z.array(UserSportProfileViewSchema)).transform((value) => value ?? []),
    bio: dtoNullable(z.string()),
    city: dtoNullable(z.string()),
    country: dtoNullable(z.string()),
    locale: dtoNullable(z.string()),
    useSimplifiedVocabulary: z.boolean(),
    pwaInstallPromptCount: z.number().default(0),
    lastPwaInstallPromptAt: dtoNullable(z.string()),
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
  use_simplified_vocabulary: boolean;
  oauth_provider: 'google' | 'apple' | 'microsoft' | null;
  is_minor: boolean;
  two_factor_enabled: boolean;
  created_at: string;
  pwa_install_prompt_count: number;
  last_pwa_install_prompt_at: string | null;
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
    bio: view.bio ?? '',
    phone: view.phone,
    // El centinela de provisioning NO es una fecha del usuario → null (sin rellenar).
    date_of_birth: view.birthDate === UNKNOWN_BIRTHDATE ? null : view.birthDate,
    city: view.city ?? '',
    country: view.country,
    timezone: view.timeZone,
    locale: view.locale ?? 'es-ES',
    use_simplified_vocabulary: view.useSimplifiedVocabulary ?? false,
    oauth_provider: extras.oauth_provider,
    is_minor: extras.is_minor,
    two_factor_enabled: extras.two_factor_enabled,
    created_at: extras.created_at,
    pwa_install_prompt_count: view.pwaInstallPromptCount,
    last_pwa_install_prompt_at: view.lastPwaInstallPromptAt,
    sports: view.sports,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// Perfil incompleto — una cuenta recién registrada existe con los campos VACÍOS.
// El backend los exige en el PUT, así que "incompleto" no es un matiz estético:
// hasta que se rellenen, cualquier guardado devuelve 400.
// ═══════════════════════════════════════════════════════════════════════════

/** Campos que el PUT del backend exige y que una cuenta recién registrada no trae. */
export type MissingProfileField = 'first_name' | 'last_name' | 'birthdate' | 'timezone';

/** Qué le falta al perfil para poder guardarse contra el backend real. */
export function getMissingProfileFields(
  profile: UserProfile | UserProfileView | null | undefined,
): MissingProfileField[] {
  if (!profile) return [];
  const isView = 'firstName' in profile;
  const firstName = isView ? profile.firstName : profile.first_name;
  const lastName = isView ? profile.lastName : profile.last_name;
  const timeZone = isView ? profile.timeZone : profile.timezone;
  const birthDate = isView ? profile.birthDate : (profile.date_of_birth ?? '');

  const missing: MissingProfileField[] = [];
  if (!firstName?.trim()) missing.push('first_name');
  if (!lastName?.trim()) missing.push('last_name');
  if (!birthDate || birthDate === UNKNOWN_BIRTHDATE) missing.push('birthdate');
  if (!timeZone?.trim()) missing.push('timezone');
  return missing;
}

export function isProfileIncomplete(
  profile: UserProfile | UserProfileView | null | undefined,
): boolean {
  return getMissingProfileFields(profile).length > 0;
}

// ═══════════════════════════════════════════════════════════════════════════
// PUT /users/me/profile — DTO snake_case UpdateProfileRequest. El shape de entrada
// es el superset FE (el form escribe también handle/bio/city/country/locale, hoy
// disabled y pendientes de BE → TV-705); al backend solo viajan sus seis campos.
//
// Validaciones alineadas con el C# (RequestValidationFilter + UpdateProfile):
//   · first_name / last_name → [Required] + PersonName.Create rechaza blancos → min(1)
//   · time_zone              → [Required] + TimeZoneValidator.IsValid            → min(1)
//   · avatar_url             → [Url]: solo http/https (una dataURL da 400)
// Validarlo aquí convierte un 400 opaco del servidor en un error de campo legible.
// ═══════════════════════════════════════════════════════════════════════════

const HTTP_URL = /^https?:\/\//i;

export const UserProfileUpdateSchema = z.object({
  first_name: z.string().trim().min(1, 'El nombre es obligatorio.').max(40).optional(),
  last_name: z.string().trim().min(1, 'Los apellidos son obligatorios.').max(40).optional(),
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
  timezone: z.string().trim().min(1, 'La zona horaria es obligatoria.').optional(),
  locale: z.string().min(2).max(8).optional(),
  use_simplified_vocabulary: z.boolean().optional(),
  avatar_url: z
    .string()
    .url()
    .regex(HTTP_URL, 'La foto debe ser una URL http(s); el backend rechaza dataURLs.')
    .nullable()
    .optional(),
});
export type UserProfileUpdate = z.infer<typeof UserProfileUpdateSchema>;

// ─── Errores de guardado con detalle por campo ─────────────────────────────

/** Errores por campo del formulario de perfil (mismas claves que UserProfileUpdate). */
export type ProfileSaveFieldErrors = Partial<
  Record<
    | 'first_name'
    | 'last_name'
    | 'birthdate'
    | 'phone'
    | 'timezone'
    | 'avatar_url'
    | 'handle'
    | 'bio'
    | 'city'
    | 'country'
    | 'locale',
    string
  >
>;

/** Fallo de guardado con el motivo real del backend, no un "algo ha ido mal". */
export class ProfileSaveError extends Error {
  readonly fieldErrors: ProfileSaveFieldErrors;

  constructor(message: string, fieldErrors: ProfileSaveFieldErrors = {}) {
    super(message);
    this.name = 'ProfileSaveError';
    this.fieldErrors = fieldErrors;
  }
}

/** Nombres de propiedad C# (los que devuelve ValidationProblem) → campos del form. */
const CSHARP_MEMBER_TO_FIELD: Record<string, keyof ProfileSaveFieldErrors> = {
  FirstName: 'first_name',
  LastName: 'last_name',
  BirthDate: 'birthdate',
  Phone: 'phone',
  AvatarUrl: 'avatar_url',
  TimeZone: 'timezone',
};

/** errorCode de OperationResult (UpdateProfile) → campos que lo provocan. */
const ERROR_CODE_TO_FIELDS: Record<string, Array<keyof ProfileSaveFieldErrors>> = {
  name_required: ['first_name', 'last_name'],
  timezone_invalid: ['timezone'],
};

interface BackendErrorBody {
  errorCode?: string;
  errorMessage?: string;
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

/**
 * Traduce el 400 del backend a un ProfileSaveError con detalle por campo. El AppApi
 * devuelve dos formas distintas: ValidationProblem (`errors` por propiedad C#, del
 * RequestValidationFilter) y OperationResult (`errorCode` + `errorMessage`).
 */
async function toProfileSaveError(error: unknown): Promise<ProfileSaveError> {
  const response = (error as { response?: Response })?.response;
  if (!response) {
    return new ProfileSaveError('No hemos podido guardar los cambios. Inténtalo de nuevo.');
  }

  let body: BackendErrorBody = {};
  try {
    body = (await response.clone().json()) as BackendErrorBody;
  } catch {
    // Respuesta sin cuerpo JSON → nos quedamos con el mensaje genérico.
  }

  const fieldErrors: ProfileSaveFieldErrors = {};
  for (const [member, messages] of Object.entries(body.errors ?? {})) {
    const field = CSHARP_MEMBER_TO_FIELD[member];
    if (field && messages?.[0]) fieldErrors[field] = messages[0];
  }
  for (const field of ERROR_CODE_TO_FIELDS[body.errorCode ?? ''] ?? []) {
    fieldErrors[field] ??= body.errorMessage ?? 'Valor no válido.';
  }

  const message =
    body.errorMessage ??
    body.detail ??
    (Object.keys(fieldErrors).length > 0
      ? 'Revisa los campos marcados: el servidor los ha rechazado.'
      : 'No hemos podido guardar los cambios. Inténtalo de nuevo.');

  return new ProfileSaveError(message, fieldErrors);
}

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
  const extrasResponse = await apiClient.get('users/me/profile-extras').json();
  const currentExtras = ProfileExtrasSchema.parse(extrasResponse);

  const putPayload = {
    first_name: parsed.first_name ?? current.firstName,
    last_name: parsed.last_name ?? current.lastName,
    birthdate: parsed.birthdate ?? current.birthDate,
    phone: parsed.phone !== undefined ? parsed.phone : current.phone,
    avatar_url: parsed.avatar_url !== undefined ? parsed.avatar_url : current.avatarUrl,
    time_zone: parsed.timezone ?? current.timeZone,
    handle: parsed.handle ?? currentExtras.handle,
    bio: parsed.bio !== undefined ? parsed.bio : current.bio,
    city: parsed.city !== undefined ? parsed.city : current.city,
    country: parsed.country !== undefined ? parsed.country : current.country,
    locale: parsed.locale ?? current.locale ?? 'es-ES',
    use_simplified_vocabulary:
      parsed.use_simplified_vocabulary ?? current.useSimplifiedVocabulary ?? false,
  };

  // Cuenta recién registrada: el perfil actual viene con los campos VACÍOS y el PUT
  // los exige. Sin este guard el payload heredaría '' del GET y el backend
  // contestaría un 400 que el usuario ve como "algo ha ido mal" sin saber qué falta.
  const missing: ProfileSaveFieldErrors = {};
  if (!putPayload.first_name.trim()) missing.first_name = 'El nombre es obligatorio.';
  if (!putPayload.last_name.trim()) missing.last_name = 'Los apellidos son obligatorios.';
  if (!putPayload.time_zone.trim()) missing.timezone = 'La zona horaria es obligatoria.';
  if (!putPayload.handle.trim()) missing.handle = 'El nombre de usuario es obligatorio.';
  if (Object.keys(missing).length > 0) {
    throw new ProfileSaveError(
      'Completa los campos obligatorios de tu perfil antes de guardar.',
      missing,
    );
  }

  let response: unknown;
  try {
    response = await apiClient.put('users/me/profile', { json: putPayload }).json();
  } catch (error) {
    throw await toProfileSaveError(error);
  }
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

export async function markPwaInstallPrompt(): Promise<void> {
  await apiClient.patch('users/me/pwa-prompt');
}
