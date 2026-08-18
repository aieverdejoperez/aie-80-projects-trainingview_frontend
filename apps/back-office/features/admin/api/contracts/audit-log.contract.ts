// API contract: Admin audit_log VIEWER (R025.C05 EJ-09).
// Distinto de audit.contract.ts (emitter) — éste consulta los eventos persistidos.
// Detalle: PRD §18.1 + R025_BACKOFFICE_SPEC.md §4.5.
//
// ── Verdad FE↔BE (cableado al backend REAL) ──────────────────────────────────
//   El backoffice real expone `GET /api/v1/backoffice/audits` (auth Bearer) y
//   devuelve un ARRAY directo (sin wrapper de paginación, sin query params) de
//   AuditLogView. Verificado con curl contra BackofficeApi:
//     { auditId, actorUserId?, eventType, category, message, createdAt,
//       ipAddress?, userAgent? } — camelCase.
//   Este contrato es strict-match a ese shape: se eliminó el shape rico anterior
//   (severity/entity/diff/paginación cursor) que el backend NO tiene. El visor
//   R025.C05 filtra/busca en cliente sobre el array completo.
//   FLIP A REAL: añadir `audits` al CSV `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES`.
//     `isRealApiPath` casa por el segmento `backoffice/audits` → el path del
//     contrato es exactamente ese (sin sufijos que rompan el match).
//
//   ── actorName / actorEmail (FE-first, 2026-06-22) ──────────────────────────
//   El DTO real solo trae `actorUserId` (UUID) → el visor mostraba el UUID crudo.
//   Para mostrar una IDENTIDAD legible añadimos `actorName`/`actorEmail` como
//   `.nullish()` (opcionales): el backend real, que aún NO los envía, parsea OK
//   (quedan undefined) y el mock los rellena. PENDIENTE backend: incluir el
//   nombre/email del actor en el DTO de auditoría (resolución del user_id).

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const AuditLogViewSchema = z
  .object({
    auditId: z.string().uuid(),
    actorUserId: z.string().uuid().nullable(),
    /** Identidad legible del actor (FE-first; backend pendiente). */
    actorName: z.string().nullish(),
    actorEmail: z.string().nullish(),
    eventType: z.string(),
    category: z.string(),
    message: z.string(),
    createdAt: z.string().datetime(),
    ipAddress: z.string().nullable(),
    userAgent: z.string().nullable(),
  })
  .strict();
export type AuditLogView = z.infer<typeof AuditLogViewSchema>;

export const AuditLogListResponseSchema = z.array(AuditLogViewSchema);
export type AuditLogListResponse = z.infer<typeof AuditLogListResponseSchema>;

/**
 * GET backoffice/audits — lista completa de eventos de auditoría (array directo).
 * Sin query params: el backend real no los soporta; el filtrado vive en cliente.
 */
export async function fetchAuditLog(): Promise<AuditLogListResponse> {
  const response = await apiClient
    .get('backoffice/audits', {
      throwHttpErrors: false,
    })
    .json();
  return AuditLogListResponseSchema.parse(response);
}
