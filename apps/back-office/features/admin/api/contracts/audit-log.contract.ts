// API contract: Admin audit_log VIEWER (R025.C05 EJ-09).
// Distinto de audit.contract.ts (emitter) — éste consulta los eventos persistidos.
// Detalle: PRD §18.1 + R025_BACKOFFICE_SPEC.md §4.5.
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/app/features/account/api/contracts/profile.contract.ts · CONTRACT_AUDIT §5).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · El backoffice real expone `GET /api/v1/backoffice/audits`
//     (ListAuditLogs → AuditLogView: auditId, actorUserId?, eventType, category,
//      message, createdAt, ipAddress?, userAgent?). Este contrato usa OTRO endpoint
//     (`backoffice/audit-log/query`) con shape más rico (severity, entity, diff,
//     paginación cursor) que el viewer R025.C05 necesita. → strict-match al mock.
//   GAP-PREFIX: ya alineado a `backoffice/*` (canónico §8). No usa `/admin/*`.
//   GAP-SHAPE: AuditLogView real (skip/take/category/actorUserId) ≠ este query.
//     Cuando se cablee el viewer real, reconciliar con Pedro (campos severity/diff).

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const AuditLogSeveritySchema = z.enum(['DEBUG', 'INFO', 'WARN', 'ERROR', 'CRITICAL']);
export type AuditLogSeverity = z.infer<typeof AuditLogSeveritySchema>;

export const AuditLogEntrySchema = z
  .object({
    id: z.string().uuid(),
    timestamp: z.string().datetime(),
    actorUserId: z.string().uuid().nullable(),
    actorEmail: z.string().email().nullable(),
    actorRole: z.string().nullable(),
    action: z.string(),
    entity: z
      .object({
        type: z.string(),
        id: z.string(),
      })
      .strict(),
    severity: AuditLogSeveritySchema,
    ipAddress: z.string().nullable(),
    userAgent: z.string().nullable(),
    /** Diff JSONB · cliente lo muestra collapsible. */
    diff: z
      .object({
        before: z.unknown().optional(),
        after: z.unknown().optional(),
      })
      .strict()
      .nullable(),
  })
  .strict();
export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;

export const AuditLogQueryRequestSchema = z
  .object({
    cursor: z.string().nullish(),
    limit: z.number().int().min(1).max(200).default(100),
    dateFrom: z.string().datetime().nullish(),
    dateTo: z.string().datetime().nullish(),
    actorEmail: z.string().nullish(),
    action: z.string().nullish(),
    entityType: z.string().nullish(),
    severity: AuditLogSeveritySchema.nullish(),
    ipAddress: z.string().nullish(),
  })
  .strict();
export type AuditLogQueryRequest = z.infer<typeof AuditLogQueryRequestSchema>;

export const AuditLogQueryResponseSchema = z
  .object({
    items: z.array(AuditLogEntrySchema),
    nextCursor: z.string().nullable(),
    totalCount: z.number().int().nonnegative(),
  })
  .strict();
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
