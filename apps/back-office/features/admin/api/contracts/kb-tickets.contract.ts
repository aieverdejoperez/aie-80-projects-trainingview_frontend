// API contract: Knowledge Base + Tickets admin (R025.C16 + R025.C17 EJ-14).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · No existen endpoints de KB/tickets en BackofficeApi real. →
//     strict-match a los mocks (MOCK_KB_ADMIN, MOCK_TICKETS_ADMIN). camelCase,
//     prefix backoffice/*. Nota: categoryCounts/statusCounts usan z.record (no .strict).

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ─── Knowledge Base ─────────────────────────────────────────────

export const KbCategorySchema = z.enum([
  'getting_started',
  'planning',
  'siku_ai',
  'billing',
  'integrations',
  'social',
  'troubleshooting',
  'admin_partner',
]);
export type KbCategory = z.infer<typeof KbCategorySchema>;

export const KbArticleSchema = z
  .object({
    id: z.string(),
    slug: z.string(),
    title: z.string(),
    category: KbCategorySchema,
    status: z.enum(['draft', 'published', 'archived']),
    /** Body MDX. */
    body: z.string(),
    /** Locale (es/en/etc). */
    locale: z.string(),
    /** Versión semántica major.minor.patch. */
    version: z.string(),
    /** Meta SEO. */
    metaDescription: z.string(),
    canonicalUrl: z.string().nullable(),
    /** Métricas. */
    reads: z.number().int().nonnegative(),
    helpfulVotes: z.number().int().nonnegative(),
    notHelpfulVotes: z.number().int().nonnegative(),
    /** % tickets evitados (deflection rate, 0-1). */
    ticketDeflectionRate: z.number().min(0).max(1),
    updatedAt: z.string().datetime(),
    updatedBy: z.string(),
  })
  .strict();
export type KbArticle = z.infer<typeof KbArticleSchema>;

export const KbAdminSchema = z
  .object({
    articles: z.array(KbArticleSchema),
    /** Counts por categoría. */
    categoryCounts: z.record(KbCategorySchema, z.number().int().nonnegative()),
    metrics: z
      .object({
        totalArticles: z.number().int().nonnegative(),
        publishedCount: z.number().int().nonnegative(),
        draftCount: z.number().int().nonnegative(),
        totalReads30d: z.number().int().nonnegative(),
        avgDeflectionRate: z.number().min(0).max(1),
      })
      .strict(),
  })
  .strict();
export type KbAdmin = z.infer<typeof KbAdminSchema>;

export async function fetchKbAdmin(): Promise<KbAdmin> {
  const response = await apiClient.get('backoffice/kb', { throwHttpErrors: false }).json();
  return KbAdminSchema.parse(response);
}

export async function patchKbArticle(
  id: string,
  body: Partial<{
    title: string;
    body: string;
    metaDescription: string;
    status: 'draft' | 'published' | 'archived';
  }>,
): Promise<void> {
  await apiClient.patch(`backoffice/kb/${id}`, {
    json: body,
    throwHttpErrors: false,
  });
}

// ─── Tickets ────────────────────────────────────────────────────

export const TicketPrioritySchema = z.enum(['p1_critical', 'p2_high', 'p3_normal', 'p4_low']);
export type TicketPriority = z.infer<typeof TicketPrioritySchema>;

export const TicketStatusSchema = z.enum([
  'new',
  'open',
  'pending_user',
  'pending_internal',
  'resolved',
  'closed',
]);
export type TicketStatus = z.infer<typeof TicketStatusSchema>;

export const TicketCategorySchema = z.enum([
  'billing',
  'siku_ai',
  'integrations',
  'data_loss',
  'feature_request',
  'bug_report',
  'account_access',
  'other',
]);

export const TicketMessageSchema = z
  .object({
    id: z.string(),
    authorType: z.enum(['user', 'admin', 'system']),
    authorEmail: z.string(),
    body: z.string(),
    createdAt: z.string().datetime(),
  })
  .strict();

export const TicketSchema = z
  .object({
    id: z.string(),
    subject: z.string(),
    userId: z.string().uuid(),
    userEmail: z.string().email(),
    category: TicketCategorySchema,
    priority: TicketPrioritySchema,
    status: TicketStatusSchema,
    assignedTo: z.string().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    /** SLA target. ms restantes (negativo = breached). */
    slaRemainingMs: z.number().int(),
    messages: z.array(TicketMessageSchema),
    /** Linked KB articles slugs. */
    linkedKbSlugs: z.array(z.string()),
    /** Linked Linear/Jira issue. */
    linkedDevIssue: z.string().nullable(),
  })
  .strict();
export type Ticket = z.infer<typeof TicketSchema>;

export const TicketTemplateSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    body: z.string(),
  })
  .strict();

export const TicketsAdminSchema = z
  .object({
    tickets: z.array(TicketSchema),
    templates: z.array(TicketTemplateSchema),
    /** Counts por status. */
    statusCounts: z.record(TicketStatusSchema, z.number().int().nonnegative()),
    metrics: z
      .object({
        totalOpen: z.number().int().nonnegative(),
        slaBreaches: z.number().int().nonnegative(),
        avgResolutionH: z.number().nonnegative(),
        pendingP1: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict();
export type TicketsAdmin = z.infer<typeof TicketsAdminSchema>;

export async function fetchTicketsAdmin(): Promise<TicketsAdmin> {
  const response = await apiClient.get('backoffice/tickets', { throwHttpErrors: false }).json();
  return TicketsAdminSchema.parse(response);
}

export async function postTicketReply(
  id: string,
  body: { body: string; templateId?: string | null },
): Promise<void> {
  await apiClient.post(`backoffice/tickets/${id}/reply`, {
    json: body,
    throwHttpErrors: false,
  });
}

export async function patchTicketStatus(
  id: string,
  body: { status: TicketStatus; assignedTo?: string | null },
): Promise<void> {
  await apiClient.patch(`backoffice/tickets/${id}`, {
    json: body,
    throwHttpErrors: false,
  });
}
