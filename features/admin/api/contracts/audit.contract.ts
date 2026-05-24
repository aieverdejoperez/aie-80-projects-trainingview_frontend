// API contract: Admin audit log (R025 §5.2 + §6.2)
// Doctrine: TODA mutation admin emite audit. Server-side replica obligatoriamente
// (cliente solo trace UX). Detalle: ADR admin-003 + SECURITY_PROTOCOL.md.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const AdminAuditSeveritySchema = z.enum(['DEBUG', 'INFO', 'WARN', 'ERROR', 'CRITICAL']);
export type AdminAuditSeverity = z.infer<typeof AdminAuditSeveritySchema>;

export const AdminAuditEmitRequestSchema = z.object({
  /** Action canónica: 'admin.users.suspend', 'admin.impersonate.start', 'admin.refunds.approve', etc. */
  action: z.string().min(3).max(80),
  entity: z.object({
    type: z.string().min(1).max(40),
    id: z.string().min(1).max(64),
  }),
  severity: AdminAuditSeveritySchema.default('INFO'),
  /** Snapshot pre-mutation (opcional · útil para diff visual en /admin/audit). */
  before: z.unknown().optional(),
  /** Snapshot post-mutation. */
  after: z.unknown().optional(),
  /** Motivo libre. Obligatorio para CRITICAL/ERROR. */
  reason: z.string().max(500).optional(),
});
export type AdminAuditEmitRequest = z.infer<typeof AdminAuditEmitRequestSchema>;

export const AdminAuditEmitResponseSchema = z.object({
  ok: z.literal(true),
  /** ID generado server-side (UUID) para referencia futura en /admin/audit. */
  audit_id: z.string().uuid(),
  recorded_at: z.string().datetime(),
});
export type AdminAuditEmitResponse = z.infer<typeof AdminAuditEmitResponseSchema>;

export async function adminAuditEmitRequest(
  body: AdminAuditEmitRequest,
): Promise<AdminAuditEmitResponse> {
  const parsed = AdminAuditEmitRequestSchema.parse(body);
  const response = await apiClient
    .post('backoffice/audit-log', { json: parsed, throwHttpErrors: false })
    .json();
  return AdminAuditEmitResponseSchema.parse(response);
}
