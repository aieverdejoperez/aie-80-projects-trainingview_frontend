// API contract: Account — Perfil + Seguridad + Privacidad + Preferencias del usuario logueado.
// Doctrina API-ready (CLAUDE.md §7): contratos Zod definidos en frontend; backend (.NET 10)
// los lee y suministra cumpliéndolos cuando le toque (regla §2.13 SÍNTESIS).
//
// Cubre:
//   /settings/perfil          → R047 (R24.C01) Account Profile
//   /settings/seguridad       → R24.C02 Security: cambio contraseña + 2FA enroll/manage + sesiones
//   /settings/privacidad      → R048 + R24.C03 Visibility + Danger Zone
//   /settings/notificaciones  → R049
//   /settings/integraciones   → R050
//   /settings/suscripcion     → R051
//   /settings/preferencias    → R052

import { z } from 'zod';
import { apiClient } from '../client';
import { AuthCurrentUserResponseSchema } from './auth.contract';

// ═══════════════════════════════════════════════════════════════════════════
// API-GET-users-me  · API-PATCH-users-me   (R047 — Perfil)
// ═══════════════════════════════════════════════════════════════════════════

const UserProfileRawSchema = z
  .object({
    id: z.string().uuid().optional(),
    userId: z.string().uuid().optional(),
    email: z.string().email().optional(),
    emailVerified: z.boolean().optional(),
    email_verified: z.boolean().optional(),
    firstName: z.string().min(0).max(40).optional(),
    first_name: z.string().min(0).max(40).optional(),
    lastName: z.string().min(0).max(40).optional(),
    last_name: z.string().min(0).max(40).optional(),
    displayName: z.string().optional(),
    display_name: z.string().optional(),
    handle: z.string().optional(),
    avatarUrl: z.string().url().nullable().optional(),
    avatar_url: z.string().url().nullable().optional(),
    bio: z.string().max(500).optional(),
    phone: z.string().max(24).nullable().optional(),
    birthDate: z.string().nullable().optional(),
    birth_date: z.string().nullable().optional(),
    dateOfBirth: z.string().nullable().optional(),
    date_of_birth: z.string().nullable().optional(),
    city: z.string().max(80).optional(),
    country: z.string().length(2).nullable().optional(),
    timeZone: z.string().optional(),
    timezone: z.string().optional(),
    locale: z.string().min(2).max(8).optional(),
    oauthProvider: z.enum(['google', 'apple', 'microsoft']).nullable().optional(),
    oauth_provider: z.enum(['google', 'apple', 'microsoft']).nullable().optional(),
    isMinor: z.boolean().optional(),
    is_minor: z.boolean().optional(),
    twoFactorEnabled: z.boolean().optional(),
    two_factor_enabled: z.boolean().optional(),
    createdAt: z.string().datetime().optional(),
    created_at: z.string().datetime().optional(),
    sports: z.array(z.unknown()).optional(),
  })
  .passthrough();

export const UserProfileSchema = UserProfileRawSchema.transform((response) => {
  const id = response.id ?? response.userId;
  if (!id) {
    throw new Error('Invalid profile response');
  }

  const firstName = response.firstName ?? response.first_name ?? '';
  const lastName = response.lastName ?? response.last_name ?? '';
  const displayName = response.displayName ?? response.display_name ?? `${firstName} ${lastName}`.trim();
  const email = response.email ?? '';
  const timeZone = response.timeZone ?? response.timezone ?? 'Europe/Madrid';

  return {
    id,
    email,
    email_verified: response.emailVerified ?? response.email_verified ?? false,
    first_name: firstName,
    last_name: lastName,
    display_name: displayName || email,
    handle: response.handle ?? '',
    avatar_url: response.avatarUrl ?? response.avatar_url ?? null,
    bio: response.bio ?? '',
    phone: response.phone ?? null,
    date_of_birth:
      response.birthDate ?? response.birth_date ?? response.dateOfBirth ?? response.date_of_birth ?? null,
    city: response.city ?? '',
    country: response.country ?? null,
    timezone: timeZone,
    locale: response.locale ?? 'es-ES',
    oauth_provider: response.oauthProvider ?? response.oauth_provider ?? null,
    is_minor: response.isMinor ?? response.is_minor ?? false,
    two_factor_enabled: response.twoFactorEnabled ?? response.two_factor_enabled ?? false,
    created_at: response.createdAt ?? response.created_at ?? new Date(0).toISOString(),
    sports: response.sports ?? [],
  };
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export async function getUserProfile(): Promise<UserProfile> {
  const response = await apiClient.get('users/me/profile').json();
  return UserProfileSchema.parse(response);
}

export const UserProfileUpdateSchema = z.object({
  first_name: z.string().trim().min(0).max(40).optional(),
  last_name: z.string().trim().min(0).max(40).optional(),
  handle: z.string().regex(/^[a-z0-9_-]{3,30}$/).optional(),
  bio: z.string().max(500).optional(),
  city: z.string().max(80).optional(),
  country: z.string().length(2).nullable().optional(),
  timezone: z.string().optional(),
  locale: z.string().min(2).max(8).optional(),
  avatar_url: z.string().url().nullable().optional(),
});
export type UserProfileUpdate = z.infer<typeof UserProfileUpdateSchema>;

export async function updateUserProfile(body: UserProfileUpdate): Promise<UserProfile> {
  const parsed = UserProfileUpdateSchema.parse(body);
  const response = await apiClient.patch('users/me/profile', { json: parsed }).json();
  return UserProfileSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-GET-auth-email-status  (R002.C006 register — onBlur 3 estados §2.2 SÍNTESIS)
// Verde libre · Amarillo existe-no-validado · Rojo existe-validado.
// ═══════════════════════════════════════════════════════════════════════════

export const EmailStatusSchema = z.object({
  email: z.string().email(),
  status: z.enum(['available', 'pending_verification', 'registered']),
});
export type EmailStatus = z.infer<typeof EmailStatusSchema>;

export async function checkEmailStatus(email: string): Promise<EmailStatus> {
  const response = await apiClient
    .get(`auth/email-status?email=${encodeURIComponent(email)}`)
    .json();
  return EmailStatusSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-GET-users-handle-availability  (R047 + R002.C051 SSO convergence)
// ═══════════════════════════════════════════════════════════════════════════

export const HandleAvailabilitySchema = z.object({
  handle: z.string(),
  available: z.boolean(),
  suggestions: z.array(z.string()).max(3),
});
export type HandleAvailability = z.infer<typeof HandleAvailabilitySchema>;

export async function checkHandleAvailability(handle: string): Promise<HandleAvailability> {
  const response = await apiClient
    .get(`users/handle-availability?handle=${encodeURIComponent(handle)}`)
    .json();
  return HandleAvailabilitySchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-change-password  (R24.C02 §1 — compromiso Pedro+Martí 2026-05-06)
// Validación local (front compara antigua + 2× nueva sin llamar back · §5.3 SÍNTESIS).
// Endpoint solo recibe { current, new } y devuelve sessions_invalidated.
// ═══════════════════════════════════════════════════════════════════════════

export const ChangePasswordRequestSchema = z
  .object({
    current_password: z.string().min(1),
    new_password: z.string().min(8).max(128),
    new_password_confirm: z.string().min(8).max(128),
  })
  .refine((d) => d.new_password === d.new_password_confirm, {
    message: 'mismatch',
    path: ['new_password_confirm'],
  })
  .refine((d) => d.current_password !== d.new_password, {
    message: 'must_be_different',
    path: ['new_password'],
  });
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const ChangePasswordResponseSchema = z.object({
  ok: z.literal(true),
  sessions_invalidated: z.number().int().nonnegative(),
});
export type ChangePasswordResponse = z.infer<typeof ChangePasswordResponseSchema>;

export async function changePasswordRequest(
  body: ChangePasswordRequest,
): Promise<ChangePasswordResponse> {
  const parsed = ChangePasswordRequestSchema.parse(body);
  const response = await apiClient.post('auth/change-password', {
    json: {
      currentPassword: parsed.current_password,
      newPassword: parsed.new_password,
    },
  }).json();
  return ChangePasswordResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API · 2FA Enrollment + Management  (R24.C02 §2 + R003.C010-C031)
// ═══════════════════════════════════════════════════════════════════════════

export const TwoFaEnrollStartResponseSchema = z.object({
  enrollment_id: z.string(),
  qr_code_data_url: z.string(),
  secret: z.string().min(16),
  uri: z.string().startsWith('otpauth://'),
});
export type TwoFaEnrollStartResponse = z.infer<typeof TwoFaEnrollStartResponseSchema>;

export async function twoFaEnrollStart(): Promise<TwoFaEnrollStartResponse> {
  const response = await apiClient.post('auth/2fa/enroll/start').json();
  return TwoFaEnrollStartResponseSchema.parse(response);
}

export const TwoFaEnrollVerifyRequestSchema = z.object({
  enrollment_id: z.string(),
  code: z.string().regex(/^\d{6}$/),
});
export type TwoFaEnrollVerifyRequest = z.infer<typeof TwoFaEnrollVerifyRequestSchema>;

export const TwoFaEnrollVerifyResponseSchema = z.object({
  enrolled: z.literal(true),
  recovery_codes: z.array(z.string().length(10)).length(10),
});
export type TwoFaEnrollVerifyResponse = z.infer<typeof TwoFaEnrollVerifyResponseSchema>;

export async function twoFaEnrollVerify(
  body: TwoFaEnrollVerifyRequest,
): Promise<TwoFaEnrollVerifyResponse> {
  const parsed = TwoFaEnrollVerifyRequestSchema.parse(body);
  const response = await apiClient.post('auth/2fa/enroll/verify', { json: parsed }).json();
  return TwoFaEnrollVerifyResponseSchema.parse(response);
}

export const TwoFaDisableRequestSchema = z.object({
  current_password: z.string().min(1),
  totp_code: z.string().regex(/^\d{6}$/),
});
export type TwoFaDisableRequest = z.infer<typeof TwoFaDisableRequestSchema>;

export async function twoFaDisable(body: TwoFaDisableRequest): Promise<{ ok: true }> {
  const parsed = TwoFaDisableRequestSchema.parse(body);
  const response = (await apiClient.post('auth/2fa/disable', { json: parsed }).json()) as {
    ok: true;
  };
  return response;
}

export async function twoFaRegenerateRecoveryCodes(): Promise<TwoFaEnrollVerifyResponse> {
  const response = await apiClient.post('auth/2fa/regenerate-recovery').json();
  return TwoFaEnrollVerifyResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API · Sessions Activas  (R24.C02 §3 — Carles+Pedro §2.21 SÍNTESIS)
// ═══════════════════════════════════════════════════════════════════════════

export const SessionSchema = z.object({
  id: z.string(),
  device: z.string(),
  os: z.string(),
  browser: z.string(),
  ip: z.string(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  last_seen_at: z.string().datetime(),
  is_current: z.boolean(),
});
export type Session = z.infer<typeof SessionSchema>;

export const SessionsListResponseSchema = z.object({
  sessions: z.array(SessionSchema),
});
export type SessionsListResponse = z.infer<typeof SessionsListResponseSchema>;

export async function listSessions(): Promise<SessionsListResponse> {
  const response = await apiClient.get('auth/sessions').json();
  return SessionsListResponseSchema.parse(response);
}

export async function revokeSession(id: string): Promise<{ ok: true }> {
  return (await apiClient.delete(`auth/sessions/${id}`).json()) as { ok: true };
}

export async function revokeOtherSessions(): Promise<{ ok: true; revoked: number }> {
  return (await apiClient.post('auth/sessions/revoke-others').json()) as {
    ok: true;
    revoked: number;
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// API · Eventos de seguridad recientes  (sub-sección Seguridad)
// ═══════════════════════════════════════════════════════════════════════════

export const SecurityEventSchema = z.object({
  id: z.string(),
  event_type: z.enum([
    'login_success',
    'login_failed',
    'password_changed',
    '2fa_activated',
    '2fa_deactivated',
    '2fa_recovery_used',
    'session_revoked',
    'all_sessions_revoked',
    'email_changed',
  ]),
  ip: z.string(),
  device: z.string().nullable(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  created_at: z.string().datetime(),
  severity: z.enum(['info', 'warning', 'critical']),
});
export type SecurityEvent = z.infer<typeof SecurityEventSchema>;

export async function listSecurityEvents(): Promise<{ events: SecurityEvent[] }> {
  const response = (await apiClient.get('auth/security-events').json()) as {
    events: unknown[];
  };
  return { events: z.array(SecurityEventSchema).parse(response.events) };
}

// ═══════════════════════════════════════════════════════════════════════════
// API · Privacidad + Danger Zone  (R048 + R24.C03)
// ═══════════════════════════════════════════════════════════════════════════

export const PrivacySettingsSchema = z.object({
  profile_visibility: z.enum(['public', 'followers', 'private']),
  activity_visibility: z.enum(['public', 'followers', 'private']),
  searchable_by_email: z.boolean(),
  show_real_name: z.boolean(),
  allow_coach_requests: z.boolean(),
  allow_dm_from: z.enum(['everyone', 'followers', 'none']),
});
export type PrivacySettings = z.infer<typeof PrivacySettingsSchema>;

export async function getPrivacySettings(): Promise<PrivacySettings> {
  const response = await apiClient.get('users/me/privacy').json();
  return PrivacySettingsSchema.parse(response);
}

export async function updatePrivacySettings(
  body: Partial<PrivacySettings>,
): Promise<PrivacySettings> {
  const response = await apiClient.patch('users/me/privacy', { json: body }).json();
  return PrivacySettingsSchema.parse(response);
}

export const DataExportRequestSchema = z.object({
  status: z.enum(['idle', 'pending', 'ready', 'expired']),
  requested_at: z.string().datetime().nullable(),
  ready_at: z.string().datetime().nullable(),
  expires_at: z.string().datetime().nullable(),
  download_url: z.string().url().nullable(),
});
export type DataExportRequest = z.infer<typeof DataExportRequestSchema>;

export async function getDataExport(): Promise<DataExportRequest> {
  const response = await apiClient.get('users/me/data-export').json();
  return DataExportRequestSchema.parse(response);
}

export async function requestDataExport(): Promise<DataExportRequest> {
  const response = await apiClient.post('users/me/data-export').json();
  return DataExportRequestSchema.parse(response);
}

export const DeleteAccountRequestSchema = z.object({
  current_password: z.string().min(1),
  confirmation: z.literal('ELIMINAR'),
  reason: z.string().max(500).optional(),
});
export type DeleteAccountRequest = z.infer<typeof DeleteAccountRequestSchema>;

export async function requestDeleteAccount(
  body: DeleteAccountRequest,
): Promise<{ ok: true; effective_at: string }> {
  const parsed = DeleteAccountRequestSchema.parse(body);
  return (await apiClient.post('users/me/delete', { json: parsed }).json()) as {
    ok: true;
    effective_at: string;
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// API · Notificaciones (R049)
// ═══════════════════════════════════════════════════════════════════════════

export const NotifChannelSchema = z.object({
  push: z.boolean(),
  email: z.boolean(),
  sms: z.boolean(),
});
export type NotifChannel = z.infer<typeof NotifChannelSchema>;

export const NotifPreferencesSchema = z.object({
  workout_reminders: NotifChannelSchema,
  social_interactions: NotifChannelSchema,
  coach_messages: NotifChannelSchema,
  marketing: NotifChannelSchema,
  security_alerts: NotifChannelSchema,
  product_updates: NotifChannelSchema,
});
export type NotifPreferences = z.infer<typeof NotifPreferencesSchema>;

export async function getNotifPreferences(): Promise<NotifPreferences> {
  const response = await apiClient.get('users/me/notifications').json();
  return NotifPreferencesSchema.parse(response);
}

export async function updateNotifPreferences(
  body: Partial<NotifPreferences>,
): Promise<NotifPreferences> {
  const response = await apiClient.patch('users/me/notifications', { json: body }).json();
  return NotifPreferencesSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API · Integraciones (R050)
// ═══════════════════════════════════════════════════════════════════════════

export const IntegrationSchema = z.object({
  provider: z.enum(['garmin', 'strava', 'apple_health', 'google_fit', 'polar', 'wahoo']),
  connected: z.boolean(),
  connected_at: z.string().datetime().nullable(),
  last_sync_at: z.string().datetime().nullable(),
  scopes: z.array(z.string()),
});
export type Integration = z.infer<typeof IntegrationSchema>;

export const IntegrationsListSchema = z.object({
  integrations: z.array(IntegrationSchema),
});
export type IntegrationsList = z.infer<typeof IntegrationsListSchema>;

export async function listIntegrations(): Promise<IntegrationsList> {
  const response = await apiClient.get('users/me/integrations').json();
  return IntegrationsListSchema.parse(response);
}

export async function disconnectIntegration(provider: string): Promise<{ ok: true }> {
  return (await apiClient.delete(`users/me/integrations/${provider}`).json()) as { ok: true };
}

export async function startIntegrationOAuth(
  provider: string,
): Promise<{ redirect_url: string; state: string }> {
  return (await apiClient
    .post('users/me/integrations/oauth-start', { json: { provider } })
    .json()) as { redirect_url: string; state: string };
}

// ═══════════════════════════════════════════════════════════════════════════
// API · Suscripción (R051)
// ═══════════════════════════════════════════════════════════════════════════

export const SubscriptionSchema = z.object({
  plan: z.enum([
    'free',
    'athlete_basic',
    'athlete_premium',
    'coach_basic',
    'coach_pro',
    'coach_elite',
    'health_pro',
    'club_basic',
    'club_premium',
    'club_elite',
    'center_basic',
    'center_premium',
  ]),
  status: z.enum(['active', 'trialing', 'past_due', 'canceled', 'paused']),
  current_period_start: z.string().datetime().nullable(),
  current_period_end: z.string().datetime().nullable(),
  cancel_at_period_end: z.boolean(),
  amount_cents: z.number().int().nonnegative(),
  currency: z.string().length(3),
  payment_method_last4: z.string().length(4).nullable(),
  payment_method_brand: z.string().nullable(),
});
export type Subscription = z.infer<typeof SubscriptionSchema>;

export const InvoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  amount_cents: z.number().int(),
  currency: z.string().length(3),
  status: z.enum(['paid', 'pending', 'failed', 'refunded']),
  issued_at: z.string().datetime(),
  pdf_url: z.string().url(),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

export const SubscriptionDetailSchema = z.object({
  subscription: SubscriptionSchema,
  invoices: z.array(InvoiceSchema),
});
export type SubscriptionDetail = z.infer<typeof SubscriptionDetailSchema>;

export async function getSubscription(): Promise<SubscriptionDetail> {
  const response = await apiClient.get('users/me/subscription').json();
  return SubscriptionDetailSchema.parse(response);
}

export async function pauseSubscription(): Promise<Subscription> {
  const response = await apiClient.post('users/me/subscription/pause').json();
  return SubscriptionSchema.parse(response);
}

export async function cancelSubscription(): Promise<Subscription> {
  const response = await apiClient.post('users/me/subscription/cancel').json();
  return SubscriptionSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API · Preferencias (R052)
// ═══════════════════════════════════════════════════════════════════════════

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

// ═══════════════════════════════════════════════════════════════════════════
// API · Perfil público social  (R17 — /perfil/[handle])
// ═══════════════════════════════════════════════════════════════════════════

export const PublicProfileSchema = z.object({
  handle: z.string(),
  display_name: z.string(),
  avatar_url: z.string().url().nullable(),
  bio: z.string(),
  city: z.string().nullable(),
  country: z.string().length(2).nullable(),
  followers_count: z.number().int().nonnegative(),
  following_count: z.number().int().nonnegative(),
  workouts_count: z.number().int().nonnegative(),
  is_following: z.boolean(),
  is_self: z.boolean(),
  badges: z.array(
    z.object({ code: z.string(), label: z.string(), icon: z.string() }),
  ),
  primary_sports: z.array(z.string()),
  joined_at: z.string().datetime(),
  visibility: z.enum(['public', 'followers', 'private']),
});
export type PublicProfile = z.infer<typeof PublicProfileSchema>;

export async function getPublicProfile(handle: string): Promise<PublicProfile> {
  const response = await apiClient.get(`users/by-handle/${handle}`).json();
  return PublicProfileSchema.parse(response);
}

export async function followUser(handle: string): Promise<{ ok: true; following: boolean }> {
  return (await apiClient.post(`users/by-handle/${handle}/follow`).json()) as {
    ok: true;
    following: boolean;
  };
}

export async function unfollowUser(handle: string): Promise<{ ok: true; following: boolean }> {
  return (await apiClient.post(`users/by-handle/${handle}/unfollow`).json()) as {
    ok: true;
    following: boolean;
  };
}

// Re-export tipo de auth para conveniencia
export type { AuthCurrentUser } from './auth.contract';
export { AuthCurrentUserResponseSchema };
