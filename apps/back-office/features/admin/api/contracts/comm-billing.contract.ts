// API contract: Notifications + Billing admin (R025.C12 + R025.C13 EJ-12).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ─── Notifications ──────────────────────────────────────────────

export const NotificationChannelSchema = z.enum(['push', 'email', 'in_app', 'sms']);
export type NotificationChannel = z.infer<typeof NotificationChannelSchema>;

export const NotificationTemplateSchema = z
  .object({
    channel: NotificationChannelSchema,
    /** Locale = 'es' | 'en' | etc. */
    locale: z.string(),
    subject: z.string().nullable(),
    body: z.string(),
    /** A/B variant ID si aplica. */
    abVariantId: z.string().nullable(),
  })
  .strict();
export type NotificationTemplate = z.infer<typeof NotificationTemplateSchema>;

export const NotificationEventTypeSchema = z
  .object({
    eventCode: z.string(),
    description: z.string(),
    channels: z.array(NotificationChannelSchema),
    /** Vars disponibles en template (ej. {{user.first_name}}). */
    vars: z.array(z.string()),
    templates: z.array(NotificationTemplateSchema),
    /** Sent count últimas 24h. */
    sentCount24h: z.number().int().nonnegative(),
    /** Open rate global (0-1). */
    openRate: z.number().min(0).max(1),
    abTestActive: z.boolean(),
  })
  .strict();
export type NotificationEventType = z.infer<typeof NotificationEventTypeSchema>;

export const BroadcastDraftSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    channel: NotificationChannelSchema,
    body: z.string(),
    /** Segmento target ej. 'plan=athlete_premium' */
    segment: z.string(),
    /** Estimado destinatarios. */
    estimatedRecipients: z.number().int().nonnegative(),
    status: z.enum(['draft', 'pending_approval', 'approved', 'sent', 'cancelled']),
    createdAt: z.string().datetime(),
    createdBy: z.string(),
    /** Approvals vacío si no requiere maker-checker. */
    approvals: z.array(
      z
        .object({
          actor: z.string(),
          decidedAt: z.string().datetime(),
          decision: z.enum(['approve', 'reject']),
        })
        .strict(),
    ),
  })
  .strict();
export type BroadcastDraft = z.infer<typeof BroadcastDraftSchema>;

export const NotificationsAdminSchema = z
  .object({
    eventTypes: z.array(NotificationEventTypeSchema),
    broadcasts: z.array(BroadcastDraftSchema),
    /** Métricas globales 24h. */
    metrics24h: z
      .object({
        sent: z.number().int().nonnegative(),
        delivered: z.number().int().nonnegative(),
        opened: z.number().int().nonnegative(),
        failed: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict();
export type NotificationsAdmin = z.infer<typeof NotificationsAdminSchema>;

export async function fetchNotificationsAdmin(): Promise<NotificationsAdmin> {
  const response = await apiClient
    .get('backoffice/notifications', { throwHttpErrors: false })
    .json();
  return NotificationsAdminSchema.parse(response);
}

export async function patchNotificationTemplate(
  eventCode: string,
  body: {
    channel: NotificationChannel;
    locale: string;
    subject?: string | null;
    templateBody: string;
  },
): Promise<void> {
  await apiClient.patch(`backoffice/notifications/${encodeURIComponent(eventCode)}/template`, {
    json: body,
    throwHttpErrors: false,
  });
}

export async function postBroadcastSend(id: string, reason: string): Promise<void> {
  await apiClient.post(`backoffice/notifications/broadcast/${id}/send`, {
    json: { reason },
    throwHttpErrors: false,
  });
}

// ─── Billing ────────────────────────────────────────────────────

export const ALL_BILLING_PLANS = [
  'free',
  'athlete_basic',
  'athlete_premium',
  'coach_basic',
  'coach_pro',
  'coach_elite',
  'health_pro',
  'club_basic',
  'club_premium',
  'club_elite',
  'center_basic',
  'center_premium',
] as const;

export const BillingPlanSchema = z.enum(ALL_BILLING_PLANS);
export type BillingPlan = z.infer<typeof BillingPlanSchema>;

export const SubscriptionStatusSchema = z.enum([
  'active',
  'trial',
  'past_due',
  'cancelled',
  'incomplete',
  'paused',
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const SubscriptionRowSchema = z
  .object({
    id: z.string(),
    userId: z.string().uuid(),
    userEmail: z.string().email(),
    plan: BillingPlanSchema,
    status: SubscriptionStatusSchema,
    mrrEur: z.number().nonnegative(),
    startedAt: z.string().datetime(),
    renewsAt: z.string().datetime().nullable(),
    cancelledAt: z.string().datetime().nullable(),
  })
  .strict();
export type SubscriptionRow = z.infer<typeof SubscriptionRowSchema>;

export const RefundRequestSchema = z
  .object({
    id: z.string(),
    userId: z.string().uuid(),
    userEmail: z.string().email(),
    invoiceId: z.string(),
    amountEur: z.number().positive(),
    reason: z.string(),
    requestedAt: z.string().datetime(),
    status: z.enum(['pending', 'approved', 'rejected']),
    /** Si >100€ requiere maker-checker. */
    requiresMakerChecker: z.boolean(),
  })
  .strict();
export type RefundRequest = z.infer<typeof RefundRequestSchema>;

export const StripeConnectStatusSchema = z
  .object({
    orgId: z.string(),
    orgName: z.string(),
    stripeAccountId: z.string(),
    chargesEnabled: z.boolean(),
    payoutsEnabled: z.boolean(),
    /** Pendiente de KYB Stripe. */
    detailsSubmitted: z.boolean(),
    payoutHoldbackEur: z.number().nonnegative(),
  })
  .strict();
export type StripeConnectStatus = z.infer<typeof StripeConnectStatusSchema>;

export const BillingMrrPointSchema = z
  .object({
    date: z.string(),
    mrrEur: z.number().nonnegative(),
  })
  .strict();
export type BillingMrrPoint = z.infer<typeof BillingMrrPointSchema>;

export const BillingAdminSchema = z
  .object({
    subscriptions: z.array(SubscriptionRowSchema),
    refunds: z.array(RefundRequestSchema),
    connect: z.array(StripeConnectStatusSchema),
    /** 30 días MRR sparkline. */
    mrrSeries30d: z.array(BillingMrrPointSchema),
    /** Métricas globales actuales. */
    metrics: z
      .object({
        mrrEur: z.number().nonnegative(),
        arrEur: z.number().nonnegative(),
        activeSubscriptions: z.number().int().nonnegative(),
        trialSubscriptions: z.number().int().nonnegative(),
        cancelledLast30d: z.number().int().nonnegative(),
        refundsPendingEur: z.number().nonnegative(),
      })
      .strict(),
  })
  .strict();
export type BillingAdmin = z.infer<typeof BillingAdminSchema>;

export async function fetchBillingAdmin(): Promise<BillingAdmin> {
  const response = await apiClient.get('backoffice/billing', { throwHttpErrors: false }).json();
  return BillingAdminSchema.parse(response);
}

export async function postRefundDecide(
  id: string,
  decision: 'approve' | 'reject',
  reason: string,
): Promise<void> {
  await apiClient.post(`backoffice/billing/refunds/${id}/decide`, {
    json: { decision, reason },
    throwHttpErrors: false,
  });
}

export async function postSubscriptionOverride(
  id: string,
  body: { newPlan: BillingPlan; reason: string; couponCode?: string },
): Promise<void> {
  await apiClient.post(`backoffice/billing/subscriptions/${id}/override`, {
    json: body,
    throwHttpErrors: false,
  });
}

export async function postSubscriptionGrant(
  userId: string,
  body: { plan: BillingPlan; reason: string },
): Promise<void> {
  await apiClient.post(`backoffice/billing/users/${userId}/subscriptions/grant`, {
    json: body,
    throwHttpErrors: false,
  });
}

// ─── Plan Catalog Management ────────────────────────────────────

export const SubscriptionPlanCategorySchema = z.enum([
  'athlete',
  'coach',
  'health',
  'club',
  'center',
]);
export type SubscriptionPlanCategory = z.infer<typeof SubscriptionPlanCategorySchema>;

export const SubscriptionPlanCatalogItemSchema = z
  .object({
    id: z.string(),
    code: BillingPlanSchema,
    name: z.string(),
    description: z.string(),
    category: SubscriptionPlanCategorySchema,
    monthlyPriceEur: z.number().nonnegative(),
    yearlyPriceEur: z.number().nonnegative(),
    currency: z.string(),
    isActive: z.boolean(),
    stripePriceIdMonthly: z.string().nullable(),
    stripePriceIdYearly: z.string().nullable(),
    activeSubscribersCount: z.number().int().nonnegative(),
    maxClients: z.number().int().nullable(),
    features: z.array(z.string()),
  })
  .strict();

export type SubscriptionPlanCatalogItem = z.infer<typeof SubscriptionPlanCatalogItemSchema>;

export async function fetchSubscriptionPlans(): Promise<SubscriptionPlanCatalogItem[]> {
  const response = await apiClient
    .get('backoffice/billing/plans', { throwHttpErrors: false })
    .json();
  return z.array(SubscriptionPlanCatalogItemSchema).parse(response);
}

export async function updateSubscriptionPlan(
  id: string,
  body: Partial<Omit<SubscriptionPlanCatalogItem, 'id'>>,
): Promise<SubscriptionPlanCatalogItem> {
  const response = await apiClient
    .put(`backoffice/billing/plans/${id}`, {
      json: body,
      throwHttpErrors: false,
    })
    .json();
  return SubscriptionPlanCatalogItemSchema.parse(response);
}

export async function createSubscriptionPlan(
  body: Omit<SubscriptionPlanCatalogItem, 'id' | 'activeSubscribersCount'>,
): Promise<SubscriptionPlanCatalogItem> {
  const response = await apiClient
    .post('backoffice/billing/plans', {
      json: body,
      throwHttpErrors: false,
    })
    .json();
  return SubscriptionPlanCatalogItemSchema.parse(response);
}
