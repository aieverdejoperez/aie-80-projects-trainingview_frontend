// API contract — GET train-link/payments
// Marketplace de coaching: pagos derivados de los contratos coach↔atleta.
//
// FRONTEND-FIRST: el backend (AppApi) NO expone esta ruta. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable (doctrina API-ready §6).
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de wirear UI real.
// Campos derivados de la pantalla R039 (pagos). Dinero SIEMPRE en *Cents (int)
// + currency ISO-4217 length(3); fechas en ISO-8601 UTC (offset Z). Cada pago
// referencia el contrato (contractId) del que nace.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const PaymentStatusSchema = z.enum(['pending', 'paid', 'failed', 'refunded']);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const PaymentSchema = z
  .object({
    id: z.string().min(1),
    /** Contrato (train-link/contracts) del que nace este pago. */
    contractId: z.string().min(1),
    /** Importe bruto en céntimos de la divisa (int). */
    amountCents: z.number().int().min(0),
    /** ISO-4217, p.ej. "EUR". */
    currency: z.string().length(3),
    status: PaymentStatusSchema,
    /** Comisión de plataforma en céntimos (int). */
    feeCents: z.number().int().min(0),
    /** Instante de cobro; ausente mientras no esté `paid`. */
    paidAtUtc: z.string().datetime({ offset: true }).optional(),
  })
  .strict();
export type Payment = z.infer<typeof PaymentSchema>;

export const PaymentsResponseSchema = z
  .object({
    payments: z.array(PaymentSchema),
    /** Saldo neto disponible del coach en céntimos (int). */
    balanceCents: z.number().int(),
  })
  .strict();
export type PaymentsResponse = z.infer<typeof PaymentsResponseSchema>;

/** GET train-link/payments — pagos + saldo del usuario. */
export async function getPayments(): Promise<PaymentsResponse> {
  const response = await apiClient.get('train-link/payments').json();
  return PaymentsResponseSchema.parse(response);
}
