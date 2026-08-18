// API contract — Sesiones activas + eventos de seguridad recientes.
// R24.C02 §3.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Patrón de referencia: profile.contract.ts. `.strict()`, casing único, mock alineado.
//
// ── Naturaleza de cada endpoint ────────────────────────────────────────────
//   · GET auth/sessions               → FE-first (shape rico). Ver F-SES1.
//   · DELETE auth/sessions/:id        → REAL-BE (existe en AuthEndpoints.cs:185).
//   · POST auth/sessions/revoke-others → FE-first (NO existe en backend). Ver F-SES2.
//   · GET auth/security-events        → FE-first (NO existe en backend). Ver F-SES3.
//
// ── Findings FE↔BE (para ticketear) ────────────────────────────────────────
//   F-SES1 · GET auth/sessions EXISTE en el backend pero con OTRO shape:
//            devuelve un ARRAY plano (no `{ sessions: [...] }`) de SessionView:
//              { sessionId, createdAt, expiresAt, isRevoked, userAgent?, ipAddress?,
//                isCurrentSession }
//            (backend/src/Modules/IdentityAccess/Application/Sessions/Shared/SessionView.cs)
//            El UI consume un shape RICO (device/os/browser/city/country/last_seen_at)
//            que el backend NO deriva hoy. Se mantiene el shape FE-first (el mock es la
//            spec) hasta que Pedro enriquezca SessionView con device-parsing + geo-IP.
//            Casing del shape FE-first: snake_case (coherente con el resto del feature).
//   F-SES2 · POST auth/sessions/revoke-others NO existe en el backend. FE-first.
//   F-SES3 · GET auth/security-events NO existe en el backend. FE-first (audit log).

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

// ═══════════════════════════════════════════════════════════════════════════
// Sessions activas — FE-first (shape rico, ver F-SES1). STRICT.
// ═══════════════════════════════════════════════════════════════════════════

export const SessionSchema = z
  .object({
    id: z.string().min(1),
    device: z.string(),
    os: z.string(),
    browser: z.string(),
    ip: z.string(),
    city: z.string().nullable(),
    country: z.string().nullable(),
    last_seen_at: z.string().datetime(),
    is_current: z.boolean(),
  })
  .strict();
export type Session = z.infer<typeof SessionSchema>;

export const SessionsListResponseSchema = z
  .object({
    sessions: z.array(SessionSchema),
  })
  .strict();
export type SessionsListResponse = z.infer<typeof SessionsListResponseSchema>;

export async function listSessions(): Promise<SessionsListResponse> {
  const response = await apiClient.get('auth/sessions').json();
  return SessionsListResponseSchema.parse(response);
}

const OkResponseSchema = z.object({ ok: z.literal(true) }).strict();
const RevokeOthersResponseSchema = z
  .object({ ok: z.literal(true), revoked: z.number().int().nonnegative() })
  .strict();

export async function revokeSession(id: string): Promise<z.infer<typeof OkResponseSchema>> {
  const response = await apiClient.delete(`auth/sessions/${id}`).json();
  return OkResponseSchema.parse(response);
}

export async function revokeOtherSessions(): Promise<z.infer<typeof RevokeOthersResponseSchema>> {
  const response = await apiClient.post('auth/sessions/revoke-others').json();
  return RevokeOthersResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// Eventos de seguridad recientes  (sub-sección Seguridad)
// ═══════════════════════════════════════════════════════════════════════════

export const SecurityEventSchema = z
  .object({
    id: z.string().min(1),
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
  })
  .strict();
export type SecurityEvent = z.infer<typeof SecurityEventSchema>;

export const SecurityEventsListResponseSchema = z
  .object({ events: z.array(SecurityEventSchema) })
  .strict();
export type SecurityEventsListResponse = z.infer<typeof SecurityEventsListResponseSchema>;

export async function listSecurityEvents(): Promise<SecurityEventsListResponse> {
  const response = await apiClient.get('auth/security-events').json();
  return SecurityEventsListResponseSchema.parse(response);
}
