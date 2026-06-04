// API contract — Suscripción (R051). Detalle del plan + facturas + acciones
// (pause / cancel). 12 SKUs canónicos.
//
// Migrado de `lib/api/contracts/account.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const SubscriptionSchema = z.object({
  plan: z.enum([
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
  ]),
  status: z.enum(['active', 'trialing', 'past_due', 'canceled', 'paused']),
  current_period_start: z.string().datetime().nullable(),
  current_period_end: z.string().datetime().nullable(),
  cancel_at_period_end: z.boolean(),
  amount_cents: z.number().int().nonnegative(),
  currency: z.string().length(3),
  payment_method_last4: z.string().length(4).nullable(),
  payment_method_brand: z.string().nullable(),
});
export type Subscription = z.infer<typeof SubscriptionSchema>;

export const InvoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  amount_cents: z.number().int(),
  currency: z.string().length(3),
  status: z.enum(['paid', 'pending', 'failed', 'refunded']),
  issued_at: z.string().datetime(),
  pdf_url: z.string().url(),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

export const SubscriptionDetailSchema = z.object({
  subscription: SubscriptionSchema,
  invoices: z.array(InvoiceSchema),
});
export type SubscriptionDetail = z.infer<typeof SubscriptionDetailSchema>;

export async function getSubscription(): Promise<SubscriptionDetail> {
  const response = await apiClient.get('users/me/subscription').json();
  return SubscriptionDetailSchema.parse(response);
}

export async function pauseSubscription(): Promise<Subscription> {
  const response = await apiClient.post('users/me/subscription/pause').json();
  return SubscriptionSchema.parse(response);
}

export async function cancelSubscription(): Promise<Subscription> {
  const response = await apiClient.post('users/me/subscription/cancel').json();
  return SubscriptionSchema.parse(response);
}
