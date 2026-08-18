// API contract: Admin security panel (R025.C06 · Bloque 18.14 PRD).
// Sub-tabs: Dashboard · Audit · Events · Breaches · DSR · Retention · Rate Limits · DPA · Data Processing · Config.
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · No existen estos sub-recursos de seguridad/RGPD en BackofficeApi real
//     (la auditoría real es `backoffice/audits` → AuditLogView, otro shape). →
//     strict-match a los mocks (MOCK_SECURITY_*). camelCase, prefix backoffice/*.

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ─── Security dashboard KPIs ─────────────────────────────────────

export const SecurityDashboardKpisSchema = z
  .object({
    dsrPendingCount: z.number().int().nonnegative(),
    dsrSlaCriticalCount: z.number().int().nonnegative(), // <7d
    breachesOpenCount: z.number().int().nonnegative(),
    breachesWithin72hCount: z.number().int().nonnegative(),
    dpaProvidersExpiringSoonCount: z.number().int().nonnegative(), // <60d
    alertsCriticalLast24hCount: z.number().int().nonnegative(),
    alertsHighLast24hCount: z.number().int().nonnegative(),
    retentionPurgePendingCategories: z.number().int().nonnegative(),
  })
  .strict();
export type SecurityDashboardKpis = z.infer<typeof SecurityDashboardKpisSchema>;

export async function fetchSecurityDashboard(): Promise<SecurityDashboardKpis> {
  const response = await apiClient
    .get('backoffice/security/dashboard', { throwHttpErrors: false })
    .json();
  return SecurityDashboardKpisSchema.parse(response);
}

// ─── Breaches (Art.33 RGPD · timeline 72h) ──────────────────────

export const BreachStatusSchema = z.enum([
  'detected',
  'assessing',
  'aepd_notified',
  'users_notified',
  'resolved',
]);
export type BreachStatus = z.infer<typeof BreachStatusSchema>;

export const BreachItemSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    detectedAt: z.string().datetime(),
    status: BreachStatusSchema,
    /** Segundos hasta plazo 72h AEPD · negativo = ya pasado. */
    hours72RemainingSeconds: z.number().int(),
    affectedUsersCount: z.number().int().nonnegative(),
    category: z.string(),
  })
  .strict();
export type BreachItem = z.infer<typeof BreachItemSchema>;

export async function fetchBreaches(): Promise<BreachItem[]> {
  const response = await apiClient
    .get('backoffice/security/breaches', { throwHttpErrors: false })
    .json();
  return z.array(BreachItemSchema).parse(response);
}

// ─── DSR requests (Art.15-22 RGPD) ──────────────────────────────

export const DsrTypeSchema = z.enum([
  'access', // Art.15
  'rectification', // Art.16
  'deletion', // Art.17
  'restriction', // Art.18
  'portability', // Art.20
  'objection', // Art.21
]);
export type DsrType = z.infer<typeof DsrTypeSchema>;

export const DsrStatusSchema = z.enum(['pending', 'in_progress', 'completed', 'rejected']);

export const DsrRequestSchema = z
  .object({
    id: z.string(),
    type: DsrTypeSchema,
    status: DsrStatusSchema,
    requesterEmail: z.string().email(),
    requesterUserId: z.string().uuid().nullable(),
    receivedAt: z.string().datetime(),
    /** Segundos hasta SLA 30 días. */
    slaSecondsRemaining: z.number().int(),
  })
  .strict();
export type DsrRequest = z.infer<typeof DsrRequestSchema>;

export async function fetchDsrRequests(): Promise<DsrRequest[]> {
  const response = await apiClient
    .get('backoffice/security/dsr', { throwHttpErrors: false })
    .json();
  return z.array(DsrRequestSchema).parse(response);
}

// ─── Retention ──────────────────────────────────────────────────

export const RetentionCategorySchema = z
  .object({
    category: z.string(),
    hotPeriodDays: z.number().int().nonnegative(),
    coldPeriodDays: z.number().int().nonnegative(),
    currentVolumeRecords: z.number().int().nonnegative(),
    currentVolumeMb: z.number().nonnegative(),
    pendingPurgeRecords: z.number().int().nonnegative(),
    lastPurgeAt: z.string().datetime().nullable(),
    nextScheduledPurgeAt: z.string().datetime().nullable(),
  })
  .strict();
export type RetentionCategory = z.infer<typeof RetentionCategorySchema>;

export async function fetchRetention(): Promise<RetentionCategory[]> {
  const response = await apiClient
    .get('backoffice/security/retention', { throwHttpErrors: false })
    .json();
  return z.array(RetentionCategorySchema).parse(response);
}

// ─── Rate limits ────────────────────────────────────────────────

export const RateLimitItemSchema = z
  .object({
    endpoint: z.string(),
    method: z.string(),
    limit: z.number().int().positive(),
    windowSeconds: z.number().int().positive(),
    violationsLast24h: z.number().int().nonnegative(),
  })
  .strict();
export type RateLimitItem = z.infer<typeof RateLimitItemSchema>;

export async function fetchRateLimits(): Promise<RateLimitItem[]> {
  const response = await apiClient
    .get('backoffice/security/rate-limits', { throwHttpErrors: false })
    .json();
  return z.array(RateLimitItemSchema).parse(response);
}

// ─── DPA Providers ──────────────────────────────────────────────

export const DpaProviderSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    category: z.string(),
    expiresAt: z.string().datetime(),
    daysUntilExpiry: z.number().int(),
  })
  .strict();
export type DpaProvider = z.infer<typeof DpaProviderSchema>;

export async function fetchDpaProviders(): Promise<DpaProvider[]> {
  const response = await apiClient
    .get('backoffice/security/dpa-providers', { throwHttpErrors: false })
    .json();
  return z.array(DpaProviderSchema).parse(response);
}

// ─── Data Processing (Art.30 RGPD) ──────────────────────────────

export const DataProcessingEntrySchema = z
  .object({
    id: z.string(),
    purpose: z.string(),
    legalBasis: z.string(),
    dataCategories: z.array(z.string()),
    retention: z.string(),
  })
  .strict();
export type DataProcessingEntry = z.infer<typeof DataProcessingEntrySchema>;

export async function fetchDataProcessing(): Promise<DataProcessingEntry[]> {
  const response = await apiClient
    .get('backoffice/security/data-processing', { throwHttpErrors: false })
    .json();
  return z.array(DataProcessingEntrySchema).parse(response);
}

// ─── Security events ────────────────────────────────────────────

export const SecurityEventSchema = z
  .object({
    id: z.string(),
    timestamp: z.string().datetime(),
    category: z.enum([
      'auth_anomaly',
      'permission_change',
      'pii_access',
      'config_change',
      'rate_limit_breach',
      'csp_violation',
    ]),
    severity: z.enum(['INFO', 'WARN', 'ERROR', 'CRITICAL']),
    description: z.string(),
    actorEmail: z.string().email().nullable(),
    ipAddress: z.string().nullable(),
  })
  .strict();
export type SecurityEvent = z.infer<typeof SecurityEventSchema>;

export async function fetchSecurityEvents(): Promise<SecurityEvent[]> {
  const response = await apiClient
    .get('backoffice/security/events', { throwHttpErrors: false })
    .json();
  return z.array(SecurityEventSchema).parse(response);
}

export const TwoFactorStatusSchema = z
  .object({
    status: z.enum(['disabled', 'pending', 'enabled']),
    isEnabled: z.boolean(),
    enabledAt: z.string().datetime().nullable(),
    enrollmentExpiresAt: z.string().datetime().nullable(),
  })
  .strict();
export type TwoFactorStatus = z.infer<typeof TwoFactorStatusSchema>;

export const TwoFactorEnrollmentSchema = z
  .object({
    enrollment_id: z.string().min(1),
    qr_code_data_url: z.string().startsWith('data:image/png;base64,'),
    secret: z.string().min(1),
    uri: z.string().startsWith('otpauth://totp/'),
  })
  .strict();
export type TwoFactorEnrollment = z.infer<typeof TwoFactorEnrollmentSchema>;

export const TwoFactorEnrollmentResultSchema = z
  .object({
    enrolled: z.literal(true),
    recovery_codes: z.array(z.string().min(1)).length(10),
  })
  .strict();
export type TwoFactorEnrollmentResult = z.infer<typeof TwoFactorEnrollmentResultSchema>;

export const TwoFactorActionResultSchema = z.object({ ok: z.literal(true) }).strict();

async function readTwoFactor<T>(request: Promise<unknown>, schema: z.ZodType<T>): Promise<T> {
  const body = await request;
  return schema.parse(body);
}

export async function fetchTwoFactorStatus(): Promise<TwoFactorStatus> {
  return readTwoFactor(apiClient.get('backoffice/auth/2fa/status').json(), TwoFactorStatusSchema);
}

export async function startTwoFactorEnrollment(): Promise<TwoFactorEnrollment> {
  return readTwoFactor(
    apiClient.post('backoffice/auth/2fa/enroll/start').json(),
    TwoFactorEnrollmentSchema,
  );
}

export async function verifyTwoFactorEnrollment(
  enrollment_id: string,
  code: string,
): Promise<TwoFactorEnrollmentResult> {
  return readTwoFactor(
    apiClient
      .post('backoffice/auth/2fa/enroll/verify', {
        json: { enrollment_id, code },
      })
      .json(),
    TwoFactorEnrollmentResultSchema,
  );
}

export async function disableTwoFactor(current_password: string, totp_code: string): Promise<void> {
  await readTwoFactor(
    apiClient
      .post('backoffice/auth/2fa/disable', {
        json: { current_password, totp_code },
      })
      .json(),
    TwoFactorActionResultSchema,
  );
}

export async function regenerateTwoFactorRecoveryCodes(): Promise<TwoFactorEnrollmentResult> {
  return readTwoFactor(
    apiClient.post('backoffice/auth/2fa/regenerate-recovery').json(),
    TwoFactorEnrollmentResultSchema,
  );
}
