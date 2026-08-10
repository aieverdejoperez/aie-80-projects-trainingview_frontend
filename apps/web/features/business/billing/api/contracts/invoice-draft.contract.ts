// @ts-nocheck
// API contract — EMISIÓN de una factura nueva (borrador o emitida en el acto).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// Ruta prevista (el prefijo /api/v1 lo pone apiClient):
//   POST business/invoices → 201 con la factura creada
//
// Vive en su PROPIO archivo, separado de `business-invoices.contract.ts`, porque ese lo
// están tocando en paralelo: un contrato nuevo en un fichero nuevo no genera conflicto.
//
// POR QUÉ ESTE CUERPO Y NO OTRO
//
// El botón "Nueva factura" existía sin flujo detrás: no se podía elegir cliente, ni
// asociar un servicio del catálogo, ni decir si el cobro es único o recurrente. Emitir
// una factura necesita exactamente cuatro decisiones, y son éstas:
//
//   1. A QUIÉN         `clientId` — sale de la cartera (business/clients).
//   2. POR QUÉ         una o varias LÍNEAS. Cuando la línea viene de un servicio del
//                      catálogo se guarda `serviceId`, para poder cruzar después qué
//                      factura el catálogo y qué se factura a mano.
//   3. CADA CUÁNTO     `recurrence`. Un plan mensual no es una factura suelta: es la
//                      primera de una serie, y el backend tiene que saberlo para emitir
//                      las siguientes. `one_off` es el cobro puntual.
//   4. CUÁNDO VENCE    `dueInDays` sobre la fecha de emisión.
//
// `issue: false` deja la factura en BORRADOR (sin número asignado, editable y borrable).
// `issue: true` la emite: le pone número de serie y la vuelve entregable. Es la única
// decisión de este formulario que no tiene vuelta atrás, porque una factura numerada ya
// no se edita — se rectifica (ver la cabecera de business-invoices.contract.ts).
//
// DINERO en CÉNTIMOS ENTEROS. Los porcentajes de IVA y retención viajan como enteros
// (21, 15), no como 0.21: los tipos impositivos son números legales, no fracciones.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import { BusinessInvoiceDetailSchema } from './business-invoices.contract';

/**
 * Cada cuánto se cobra. Coincide con `BillingPeriod` del catálogo de servicios para que
 * elegir un servicio pueda rellenar esto sin traducir nada por el camino.
 */
export const InvoiceRecurrenceSchema = z.enum(['one_off', 'monthly', 'quarterly', 'yearly']);
export type InvoiceRecurrence = z.infer<typeof InvoiceRecurrenceSchema>;

/** Una línea del borrador. `serviceId` sólo cuando sale del catálogo. */
export const InvoiceDraftLineSchema = z
  .object({
    /** Servicio del catálogo del que sale la línea, si sale de uno. */
    serviceId: z.string().min(1).nullable(),
    description: z.string().min(1),
    quantity: z.number().positive(),
    unitPriceCents: z.number().int().min(0),
    /** Tipo de IVA en enteros (21, 10, 4, 0). */
    vatRate: z.number().int().min(0).max(100),
  })
  .strict();
export type InvoiceDraftLine = z.infer<typeof InvoiceDraftLineSchema>;

export const CreateInvoiceRequestSchema = z
  .object({
    clientId: z.string().min(1),
    lines: z.array(InvoiceDraftLineSchema).min(1),
    recurrence: InvoiceRecurrenceSchema,
    /** Retención de IRPF en enteros (15, 7, 0). Un autónomo español factura con ella. */
    withholdingRate: z.number().int().min(0).max(100),
    /** Días desde la emisión hasta el vencimiento. */
    dueInDays: z.number().int().min(0).max(180),
    notes: z.string().nullable(),
    /** `false` = guardar como borrador. `true` = emitir con número. */
    issue: z.boolean(),
  })
  .strict();
export type CreateInvoiceRequest = z.infer<typeof CreateInvoiceRequestSchema>;

/**
 * Desglose de un borrador, calculado en el cliente para poder enseñarlo MIENTRAS se
 * rellena el formulario. No sustituye al del servidor: la factura emitida trae su propio
 * `totals` y es el que vale. Está aquí y no en el view para que el modal y cualquier
 * futura previsualización cuenten igual.
 *
 * El redondeo se hace por LÍNEA y no sobre el total: es como lo hace una factura de
 * verdad, y sumar primero y redondear después descuadra un céntimo en cuanto hay dos
 * líneas con tipos distintos.
 */
export function draftTotals(
  lines: InvoiceDraftLine[],
  withholdingRate: number,
): { subtotalCents: number; vatCents: number; withholdingCents: number; totalCents: number } {
  let subtotalCents = 0;
  let vatCents = 0;
  for (const line of lines) {
    const base = Math.round(line.quantity * line.unitPriceCents);
    subtotalCents += base;
    vatCents += Math.round((base * line.vatRate) / 100);
  }
  const withholdingCents = Math.round((subtotalCents * withholdingRate) / 100);
  return {
    subtotalCents,
    vatCents,
    withholdingCents,
    totalCents: subtotalCents + vatCents - withholdingCents,
  };
}

/** POST business/invoices → la factura recién creada (borrador o emitida). */
export async function createInvoice(body: CreateInvoiceRequest) {
  const response = await apiClient
    .post('business/invoices', { json: CreateInvoiceRequestSchema.parse(body) })
    .json();
  return BusinessInvoiceDetailSchema.parse(response);
}
