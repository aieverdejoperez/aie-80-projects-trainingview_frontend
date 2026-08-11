// API contract — FACTURACIÓN del negocio del coach (listado de facturas).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-invoices.handlers.ts
// + fixtures/business-invoices.json) ES la spec y el response schema hace strict-match a él.
// Ruta prevista (prefijo /api/v1 lo añade apiClient): GET business/invoices.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end. Importe en céntimos (entero) + currency ISO-4217.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Método de pago de la factura. */
export const PaymentMethodSchema = z.enum(['card', 'direct_debit', 'cash', 'transfer', 'other']);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

/** Estado de la factura. */
export const InvoiceStatusSchema = z.enum(['draft', 'sent', 'paid', 'overdue']);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

/** Factura emitida a un cliente. */
export const BusinessInvoiceSchema = z
  .object({
    id: z.string().min(1),
    /** Cliente facturado (referencia a business/clients). */
    clientId: z.string().min(1),
    /** Nombre del cliente desnormalizado para la tabla. */
    clientName: z.string().min(1),
    /** Importe en céntimos (entero). */
    amountCents: z.number().int().min(0),
    /** Moneda ISO-4217 (p.ej. "EUR"). */
    currency: z.string().length(3),
    status: InvoiceStatusSchema,
    /** Fecha de emisión, ISO 8601 en UTC (offset Z). */
    issuedAtUtc: z.string().datetime({ offset: true }),
    /** Fecha de vencimiento, ISO 8601 en UTC (offset Z). */
    dueAtUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type BusinessInvoice = z.infer<typeof BusinessInvoiceSchema>;

/** Respuesta del listado: { invoices: [...] }. */
export const BusinessInvoicesResponseSchema = z
  .object({
    invoices: z.array(BusinessInvoiceSchema),
  })
  .strict();
export type BusinessInvoicesResponse = z.infer<typeof BusinessInvoicesResponseSchema>;

/** GET business/invoices → listado de facturas del coach. */
export async function getBusinessInvoices(): Promise<BusinessInvoicesResponse> {
  const response = await apiClient.get('business/invoices').json();
  return BusinessInvoicesResponseSchema.parse(response);
}
