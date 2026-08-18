// API contract — POST marketplace/checkout (R042)
//   Confirma la compra del carrito actual y devuelve el pedido resultante.
//
// ⚠️ FRONTEND-FIRST (shape preliminar, validar con diseño Laurent): el backend
// (AppApi) NO expone todavía el checkout. Este contrato + su mock MSW son la SPEC
// EJECUTABLE que el backend (Pedro) debe implementar contra
// `POST /api/v1/marketplace/checkout`. Hasta entonces MSW sirve desde el fixture
// local; al implementar la ruta real basta flip de NEXT_PUBLIC_MOCK_API=false.
//
// Casing: camelCase. Dinero: SIEMPRE en céntimos enteros (`totalCents`) +
// `currency` ISO-4217 (len 3).
//
// strict-by-default: request y response `.strict()`. El `paymentMethodId` es
// opcional (flujo de pago aún sin definir con diseño); el `status` distingue
// pedido confirmado vs pendiente de pago (p.ej. método que requiere 3DS).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Request ───────────────────────────────────────────────────────────────

/** Body de POST marketplace/checkout. */
export const CheckoutRequestSchema = z
  .object({
    paymentMethodId: z.string().min(1).optional(),
  })
  .strict();
export type CheckoutRequest = z.infer<typeof CheckoutRequestSchema>;

// ─── Respuesta ───────────────────────────────────────────────────────────────

/** Estado del pedido tras el checkout. */
export const CheckoutStatusSchema = z.enum(['scheduled', 'pending_payment']);
export type CheckoutStatus = z.infer<typeof CheckoutStatusSchema>;

export const CheckoutResponseSchema = z
  .object({
    orderId: z.string().min(1),
    status: CheckoutStatusSchema,
    totalCents: z.number().int().min(0),
    currency: z.string().length(3),
  })
  .strict();
export type CheckoutResponse = z.infer<typeof CheckoutResponseSchema>;

// ─── Fn de transporte ──────────────────────────────────────────────────────

/**
 * POST marketplace/checkout — confirma la compra del carrito actual.
 * Valida el body out-bound y parsea la respuesta strict.
 */
export async function postCheckout(body: CheckoutRequest = {}): Promise<CheckoutResponse> {
  const parsed = CheckoutRequestSchema.parse(body);
  const response = await apiClient.post('marketplace/checkout', { json: parsed }).json();
  return CheckoutResponseSchema.parse(response);
}
