// API contract: Admin moderation queue (R025.C03 EJ-07)
// Detalle: R025_BACKOFFICE_SPEC.md §4.3 + PRD §22.3.2 (moderación contenido reportado).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · No existe endpoint de moderación en BackofficeApi real. →
//     strict-match al mock (filterModerationQueue). camelCase salvo aiScore (cuyas
//     dimensiones usan snake_case: pii/offensive/spam/medical_third_party/copyright/
//     minor_safety/impersonation — alineadas al mock, se mantienen). prefix backoffice/*.

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ─── Severity, SLA, content types ────────────────────────────────

export const ModerationSeveritySchema = z.enum(['low', 'medium', 'high', 'critical']);
export type ModerationSeverity = z.infer<typeof ModerationSeveritySchema>;

export const ModerationStatusSchema = z.enum(['pending', 'under_review', 'resolved', 'escalated']);
export type ModerationStatus = z.infer<typeof ModerationStatusSchema>;

export const ModerationContentTypeSchema = z.enum([
  'review',
  'post',
  'chat_message',
  'profile',
  'exercise',
]);
export type ModerationContentType = z.infer<typeof ModerationContentTypeSchema>;

// ─── AI score (7 dimensiones · PRD §19.1.4 + §22.3.2) ────────────

export const ModerationAiScoreSchema = z
  .object({
    pii: z.number().min(0).max(1),
    offensive: z.number().min(0).max(1),
    spam: z.number().min(0).max(1),
    medical_third_party: z.number().min(0).max(1),
    copyright: z.number().min(0).max(1),
    minor_safety: z.number().min(0).max(1),
    impersonation: z.number().min(0).max(1),
    /** Explicación textual breve por dimensión que dispara flag (>0.5). */
    explanation: z.string(),
  })
  .strict();
export type ModerationAiScore = z.infer<typeof ModerationAiScoreSchema>;

// ─── Item discriminated por contentType ──────────────────────────

const ModerationBaseSchema = z.object({
  id: z.string(),
  status: ModerationStatusSchema,
  severity: ModerationSeveritySchema,
  reportCount: z.number().int().nonnegative(),
  reportedReasons: z.array(z.string()),
  createdAt: z.string().datetime(),
  /** Segundos hasta SLA breach. negativo = ya pasado. null = sin SLA. */
  slaSecondsRemaining: z.number().int().nullable(),
  aiScore: ModerationAiScoreSchema,
  reporterUserId: z.string().uuid().nullable(),
  authorUserId: z.string().uuid(),
  authorEmail: z.string().email(),
  authorName: z.string(),
});

export const ModerationReviewItemSchema = ModerationBaseSchema.extend({
  contentType: z.literal('review'),
  rating: z.number().int().min(1).max(5),
  title: z.string().nullable(),
  body: z.string(),
  serviceListingId: z.string(),
}).strict();

export const ModerationPostItemSchema = ModerationBaseSchema.extend({
  contentType: z.literal('post'),
  body: z.string(),
  attachments: z.array(z.string()),
}).strict();

export const ModerationChatMessageItemSchema = ModerationBaseSchema.extend({
  contentType: z.literal('chat_message'),
  body: z.string(),
  threadContextSnippet: z.string(),
}).strict();

export const ModerationProfileItemSchema = ModerationBaseSchema.extend({
  contentType: z.literal('profile'),
  bio: z.string(),
  displayName: z.string(),
  flaggedFields: z.array(z.enum(['bio', 'displayName', 'avatar'])),
}).strict();

export const ModerationExerciseItemSchema = ModerationBaseSchema.extend({
  contentType: z.literal('exercise'),
  exerciseName: z.string(),
  description: z.string(),
}).strict();

export const ModerationItemSchema = z.discriminatedUnion('contentType', [
  ModerationReviewItemSchema,
  ModerationPostItemSchema,
  ModerationChatMessageItemSchema,
  ModerationProfileItemSchema,
  ModerationExerciseItemSchema,
]);
export type ModerationItem = z.infer<typeof ModerationItemSchema>;

// ─── List request/response ───────────────────────────────────────

export const ModerationListRequestSchema = z
  .object({
    category: ModerationContentTypeSchema.optional(),
    severity: ModerationSeveritySchema.optional(),
    status: ModerationStatusSchema.optional(),
    /** 'breach' = SLA pasado · 'warning' = <24h · 'ok' = >24h. */
    slaFilter: z.enum(['breach', 'warning', 'ok']).optional(),
  })
  .strict();
export type ModerationListRequest = z.infer<typeof ModerationListRequestSchema>;

export const ModerationListResponseSchema = z
  .object({
    items: z.array(ModerationItemSchema),
    totalCount: z.number().int().nonnegative(),
  })
  .strict();
export type ModerationListResponse = z.infer<typeof ModerationListResponseSchema>;

export async function fetchModerationQueue(
  params: ModerationListRequest = {},
): Promise<ModerationListResponse> {
  const search = new URLSearchParams();
  if (params.category) search.set('category', params.category);
  if (params.severity) search.set('severity', params.severity);
  if (params.status) search.set('status', params.status);
  if (params.slaFilter) search.set('sla', params.slaFilter);
  const response = await apiClient
    .get(`backoffice/moderation/queue?${search.toString()}`, {
      throwHttpErrors: false,
    })
    .json();
  return ModerationListResponseSchema.parse(response);
}

// ─── Decide (acción sobre item) ──────────────────────────────────

export const ModerationDecisionSchema = z.enum([
  'approve',
  'remove',
  'edit',
  'sanction_warning',
  'sanction_timeout',
  'sanction_ban',
  'escalate',
  'false_report',
  'apply_to_similars',
]);
export type ModerationDecision = z.infer<typeof ModerationDecisionSchema>;

export const ModerationDecideRequestSchema = z
  .object({
    decision: ModerationDecisionSchema,
    reason: z.string().min(10).max(500).optional(),
    applyToVariants: z.boolean().optional(),
  })
  .strict();
export type ModerationDecideRequest = z.infer<typeof ModerationDecideRequestSchema>;

export async function moderationDecide(
  itemId: string,
  body: ModerationDecideRequest,
): Promise<void> {
  const parsed = ModerationDecideRequestSchema.parse(body);
  await apiClient.post(`backoffice/moderation/${itemId}/decide`, {
    json: parsed,
    throwHttpErrors: false,
  });
}
