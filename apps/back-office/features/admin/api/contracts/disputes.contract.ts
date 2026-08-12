// API contract: Admin disputes (R025.C04 EJ-08).
// Detalle: R025_BACKOFFICE_SPEC.md §4.4 + PRD §12.9.6 (mediación service_agreement).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · No existe endpoint de disputas en BackofficeApi real. → strict-match
//     al mock (filterDisputes/buildDisputeDetail). camelCase, prefix backoffice/*.

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const DisputeStatusSchema = z.enum([
  'open',
  'in_review',
  'pending_approval', // maker-checker pendiente segundo admin
  'resolved',
  'escalated',
]);
export type DisputeStatus = z.infer<typeof DisputeStatusSchema>;

export const DisputePartySchema = z
  .object({
    id: z.string().uuid(),
    email: z.string().email(),
    name: z.string(),
    role: z.enum(['client', 'professional']),
  })
  .strict();

export const DisputeTimelineEntrySchema = z
  .object({
    id: z.string(),
    /** ISO timestamp. */
    at: z.string().datetime(),
    /** 'client' | 'professional' | 'admin' | 'system'. */
    actor: z.enum(['client', 'professional', 'admin', 'system']),
    actorName: z.string().nullable(),
    /** 'message' | 'evidence_upload' | 'status_change' | 'admin_action'. */
    kind: z.enum(['message', 'evidence_upload', 'status_change', 'admin_action']),
    body: z.string(),
  })
  .strict();
export type DisputeTimelineEntry = z.infer<typeof DisputeTimelineEntrySchema>;

export const DisputeEvidenceSchema = z
  .object({
    id: z.string(),
    filename: z.string(),
    /** mime type. */
    mime: z.string(),
    sizeKb: z.number().int().nonnegative(),
    uploadedBy: z.enum(['client', 'professional', 'admin', 'system']),
    uploadedAt: z.string().datetime(),
  })
  .strict();

export const AdminDisputeListItemSchema = z
  .object({
    id: z.string(),
    agreementId: z.string(),
    status: DisputeStatusSchema,
    /** Monto disputed en EUR. */
    amountEur: z.number().nonnegative(),
    /** Días desde apertura · usado para filtro aging. */
    ageDays: z.number().int().nonnegative(),
    client: DisputePartySchema,
    professional: DisputePartySchema,
    reasonShort: z.string(),
    openedAt: z.string().datetime(),
    /** Mediador asignado (admin). */
    assignedAdminId: z.string().uuid().nullable(),
  })
  .strict();
export type AdminDisputeListItem = z.infer<typeof AdminDisputeListItemSchema>;

export const AdminDisputeDetailSchema = AdminDisputeListItemSchema.extend({
  reasonFull: z.string(),
  timeline: z.array(DisputeTimelineEntrySchema),
  evidence: z.array(DisputeEvidenceSchema),
  /** Datos resolución si status='resolved' o 'pending_approval'. */
  resolution: z
    .object({
      compensationPct: z.number().min(0).max(100),
      compensationAmountEur: z.number().nonnegative(),
      reason: z.string(),
      resolvedByAdminId: z.string().uuid().nullable(),
      checkerAdminId: z.string().uuid().nullable(),
      decidedAt: z.string().datetime().nullable(),
    })
    .strict()
    .nullable(),
}).strict();
export type AdminDisputeDetail = z.infer<typeof AdminDisputeDetailSchema>;

// ─── List ───────────────────────────────────────────────────────

export const DisputeListRequestSchema = z
  .object({
    status: DisputeStatusSchema.optional(),
    /** 'fresh' (<7d) | 'stale' (7-30d) | 'critical' (>30d). */
    aging: z.enum(['fresh', 'stale', 'critical']).optional(),
  })
  .strict();
export type DisputeListRequest = z.infer<typeof DisputeListRequestSchema>;

export const AdminDisputeListResponseSchema = z
  .object({
    items: z.array(AdminDisputeListItemSchema),
    totalCount: z.number().int().nonnegative(),
  })
  .strict();

export async function fetchAdminDisputeList(
  params: DisputeListRequest = {},
): Promise<z.infer<typeof AdminDisputeListResponseSchema>> {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  if (params.aging) search.set('aging', params.aging);
  const response = await apiClient
    .get(`backoffice/disputes?${search.toString()}`, { throwHttpErrors: false })
    .json();
  return AdminDisputeListResponseSchema.parse(response);
}

export async function fetchAdminDisputeDetail(id: string): Promise<AdminDisputeDetail> {
  const response = await apiClient
    .get(`backoffice/disputes/${id}`, { throwHttpErrors: false })
    .json();
  return AdminDisputeDetailSchema.parse(response);
}

// ─── Resolve ────────────────────────────────────────────────────

export const DisputeResolveRequestSchema = z
  .object({
    compensationPct: z.number().min(0).max(100),
    reason: z.string().min(20).max(1000),
  })
  .strict();
export type DisputeResolveRequest = z.infer<typeof DisputeResolveRequestSchema>;

const DisputeResolveSuccessSchema = z
  .object({
    ok: z.literal(true),
    /** True si la resolución supera el umbral maker-checker (compensación absoluta >500€) y queda pending_approval. */
    requiresApproval: z.boolean(),
    newStatus: DisputeStatusSchema,
  })
  .strict();

const DisputeResolveErrorSchema = z
  .object({
    ok: z.literal(false),
    code: z.enum(['reason_too_short', 'forbidden', 'already_resolved']),
    message: z.string(),
  })
  .strict();

export const DisputeResolveResponseSchema = z.discriminatedUnion('ok', [
  DisputeResolveSuccessSchema,
  DisputeResolveErrorSchema,
]);
export type DisputeResolveResponse = z.infer<typeof DisputeResolveResponseSchema>;

export async function disputeResolveRequest(
  id: string,
  body: DisputeResolveRequest,
): Promise<DisputeResolveResponse> {
  const parsed = DisputeResolveRequestSchema.parse(body);
  const response = await apiClient
    .post(`backoffice/disputes/${id}/resolve`, {
      json: parsed,
      throwHttpErrors: false,
    })
    .json();
  return DisputeResolveResponseSchema.parse(response);
}

export async function disputeApproveRequest(id: string, reason: string): Promise<void> {
  await apiClient.post(`backoffice/disputes/${id}/approve`, {
    json: { reason },
    throwHttpErrors: false,
  });
}

export async function disputeEscalateRequest(id: string, reason: string): Promise<void> {
  await apiClient.post(`backoffice/disputes/${id}/escalate`, {
    json: { reason },
    throwHttpErrors: false,
  });
}
