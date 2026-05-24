// API contract — Sesiones activas + eventos de seguridad recientes.
// R24.C02 §3.
//
// Migrado de `lib/api/contracts/account.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

// ═══════════════════════════════════════════════════════════════════════════
// Sessions activas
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
// Eventos de seguridad recientes  (sub-sección Seguridad)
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
