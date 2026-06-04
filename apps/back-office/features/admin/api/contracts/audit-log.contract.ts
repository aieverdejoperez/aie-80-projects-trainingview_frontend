// API contract: Admin audit_log VIEWER (R025.C05 EJ-09).
// Distinto de admin-audit.contract.ts (emitter) — éste consulta los eventos persistidos.
// Detalle: PRD §18.1 + R025_BACKOFFICE_SPEC.md §4.5.

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const AuditLogSeveritySchema = z.enum(['DEBUG', 'INFO', 'WARN', 'ERROR', 'CRITICAL']);
export type AuditLogSeverity = z.infer<typeof AuditLogSeveritySchema>;

export const AuditLogEntrySchema = z.object({
  id: z.string().uuid(),
  timestamp: z.string().datetime(),
  actorUserId: z.string().uuid().nullable(),
  actorEmail: z.string().email().nullable(),
  actorRole: z.string().nullable(),
  action: z.string(),
  entity: z.object({
    type: z.string(),
    id: z.string(),
  }),
  severity: AuditLogSeveritySchema,
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
  /** Diff JSONB · cliente lo muestra collapsible. */
  diff: z
    .object({
      before: z.unknown().optional(),
      after: z.unknown().optional(),
    })
    .nullable(),
});
export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;

export const AuditLogQueryRequestSchema = z.object({
  cursor: z.string().nullish(),
  limit: z.number().int().min(1).max(200).default(100),
  dateFrom: z.string().datetime().nullish(),
  dateTo: z.string().datetime().nullish(),
  actorEmail: z.string().nullish(),
  action: z.string().nullish(),
  entityType: z.string().nullish(),
  severity: AuditLogSeveritySchema.nullish(),
  ipAddress: z.string().nullish(),
});
export type AuditLogQueryRequest = z.infer<typeof AuditLogQueryRequestSchema>;

export const AuditLogQueryResponseSchema = z.object({
  items: z.array(AuditLogEntrySchema),
  nextCursor: z.string().nullable(),
  totalCount: z.number().int().nonnegative(),
});
export type AuditLogQueryResponse = z.infer<typeof AuditLogQueryResponseSchema>;

export async function fetchAuditLog(
  params: Partial<AuditLogQueryRequest> = {},
): Promise<AuditLogQueryResponse> {
  const search = new URLSearchParams();
  if (params.cursor) search.set('cursor', params.cursor);
  search.set('limit', String(params.limit ?? 100));
  if (params.actorEmail) search.set('actorEmail', params.actorEmail);
  if (params.action) search.set('action', params.action);
  if (params.entityType) search.set('entityType', params.entityType);
  if (params.severity) search.set('severity', params.severity);
  if (params.ipAddress) search.set('ipAddress', params.ipAddress);
  if (params.dateFrom) search.set('dateFrom', params.dateFrom);
  if (params.dateTo) search.set('dateTo', params.dateTo);
  const response = await apiClient
    .get(`backoffice/audit-log/query?${search.toString()}`, {
      throwHttpErrors: false,
    })
    .json();
  return AuditLogQueryResponseSchema.parse(response);
}
