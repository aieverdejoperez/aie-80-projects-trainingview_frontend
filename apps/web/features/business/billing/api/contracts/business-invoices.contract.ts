// API contract — FACTURACIÓN del negocio del coach (listado, detalle y ciclo de vida).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; los mocks (business-invoices.handlers.ts
// + fixtures/) SON la spec y los response schemas hacen strict-match a ellos.
//
// RUTAS PREVISTAS (el prefijo /api/v1 lo añade apiClient):
//
//   GET    business/invoices?clientId={id}      → listado (fila lean para la tabla)
//                                                 200 · `clientId` OPCIONAL: filtra por
//                                                 cliente (ver `getBusinessInvoices`)
//   GET    business/invoices/{id}               → DETALLE: partes con datos fiscales,
//                                                 líneas y desglose de impuestos
//                                                 200 · 404 si no existe
//   GET    business/invoices/{id}/pdf           → PDF de la factura (application/pdf)
//                                                 200 · 404 · 409 si es un borrador
//                                                 (un borrador no tiene número: no se
//                                                 puede entregar como documento)
//   POST   business/invoices/{id}/send          → entregar al cliente (draft → sent)
//                                                 200 devuelve el detalle actualizado
//                                                 404 · 409 si el estado no lo permite
//   POST   business/invoices/{id}/payments      → registrar el cobro (sent|overdue → paid)
//                                                 body { method, paidAtUtc? }
//                                                 200 · 404 · 409 si ya está cobrada
//   POST   business/invoices/{id}/rectifications→ emitir una RECTIFICATIVA de ésta
//                                                 201 devuelve la NUEVA factura (kind =
//                                                 'rectification'); la original pasa a
//                                                 'rectified' · 404 · 409 si es borrador
//                                                 o si ya está rectificada
//   DELETE business/invoices/{id}               → 204 SÓLO si status = 'planned'
//                                                 409 en cualquier otro caso
//
// LO QUE NO EXISTE, Y NO ES UN OLVIDO
//
// No hay PUT/PATCH ni DELETE sobre una factura EMITIDA. Una factura con número asignado
// no se edita ni se borra: se corrige emitiendo una FACTURA RECTIFICATIVA que la
// referencia (Reglamento de facturación, RD 1619/2012, art. 15). Por eso el modelo lleva
// `rectifies` en la rectificativa y `rectifiedBy` en la original, y el único borrado
// legítimo es el de un borrador, que todavía no es una factura. Un botón de «borrar
// factura» en esta pantalla sería un error de contrato, no de UI.
//
// DINERO
// Todos los importes en CÉNTIMOS ENTEROS (nunca float) + currency ISO-4217. El desglose
// tiene que CUADRAR y el schema lo comprueba: suma de líneas = base imponible, y
// base + IVA − retención de IRPF = total. Las rectificativas llevan importes NEGATIVOS
// (por eso los importes no están acotados a >= 0).
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Fecha-hora ISO 8601 con offset (siempre UTC en las respuestas). */
const IsoDateTime = z.string().datetime({ offset: true });

/**
 * Estado de la factura.
 * `rectified` = anulada o corregida por una rectificativa posterior; sigue existiendo
 * (no se borra) pero ya no es exigible.
 */
export const InvoiceStatusSchema = z.enum(['planned', 'sent', 'paid', 'overdue', 'rectified']);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

/** Tipo de documento: factura ordinaria o rectificativa de otra. */
export const InvoiceKindSchema = z.enum(['standard', 'rectification']);
export type InvoiceKind = z.infer<typeof InvoiceKindSchema>;

/** Forma de cobro registrada. */
export const PaymentMethodSchema = z.enum(['transfer', 'card', 'direct_debit', 'cash', 'other']);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

/** Factura emitida a un cliente — FILA DE LISTADO (lean: sin líneas ni datos fiscales). */
export const BusinessInvoiceSchema = z
  .object({
    id: z.string().min(1),
    /** Referencia visible al cliente: serie + número («F-2026-0118»). */
    reference: z.string().min(1),
    kind: InvoiceKindSchema,
    /** Cliente facturado (referencia a business/clients). */
    clientId: z.string().min(1),
    /** Nombre del cliente desnormalizado para la tabla. */
    clientName: z.string().min(1),
    /** TOTAL de la factura en céntimos. Negativo en una rectificativa por anulación. */
    amountCents: z.number().int(),
    /** Moneda ISO-4217 (p.ej. "EUR"). */
    currency: z.string().length(3),
    status: InvoiceStatusSchema,
    /** Fecha de emisión, ISO 8601 en UTC. */
    issuedAtUtc: IsoDateTime,
    /** Fecha de vencimiento, ISO 8601 en UTC. */
    dueAtUtc: IsoDateTime,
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

// ─── Detalle ───────────────────────────────────────────────────────────────

/**
 * Una de las dos partes de la factura (emisor o destinatario) con sus datos fiscales.
 * Sin NIF y domicilio el documento no es una factura, es un recibo.
 */
export const InvoicePartySchema = z
  .object({
    /** Razón social o nombre y apellidos. */
    name: z.string().min(1),
    /** NIF/CIF/VAT. Se transporta como string: los ceros a la izquierda importan. */
    taxId: z.string().min(1),
    address: z.string().min(1),
    postalCode: z.string().min(1),
    city: z.string().min(1),
    /** País en ISO-3166-1 alpha-2 («ES»). */
    country: z.string().length(2),
    email: z.string().email().nullable(),
  })
  .strict();
export type InvoiceParty = z.infer<typeof InvoicePartySchema>;

/** Línea de factura. `subtotalCents` = cantidad × precio unitario, ya redondeado. */
export const InvoiceLineSchema = z
  .object({
    id: z.string().min(1),
    /** Concepto tal y como se imprime. */
    description: z.string().min(1),
    /** Cantidad (puede no ser entera: 1,5 h de sesión). */
    quantity: z.number(),
    /** Precio unitario SIN impuestos, en céntimos. */
    unitPriceCents: z.number().int(),
    /** Tipo de IVA aplicado, en porcentaje entero (21, 10, 4, 0). */
    vatRate: z.number().int().min(0).max(100),
    /** Base imponible de la línea, en céntimos. */
    subtotalCents: z.number().int(),
  })
  .strict();
export type InvoiceLine = z.infer<typeof InvoiceLineSchema>;

/** Desglose de impuestos. base + IVA − retención = total (lo verifica el schema). */
export const InvoiceTotalsSchema = z
  .object({
    /** Base imponible: suma de las bases de las líneas. */
    subtotalCents: z.number().int(),
    /** Cuota de IVA repercutido. */
    vatCents: z.number().int(),
    /** Tipo de retención de IRPF en porcentaje entero (0, 7, 15). */
    withholdingRate: z.number().int().min(0).max(100),
    /** Cuota retenida a cuenta del IRPF (se RESTA del total). */
    withholdingCents: z.number().int(),
    /** Total a pagar por el cliente. */
    totalCents: z.number().int(),
  })
  .strict();
export type InvoiceTotals = z.infer<typeof InvoiceTotalsSchema>;

/** Puntero a otra factura de la cadena de rectificación. */
export const InvoiceRefSchema = z
  .object({
    id: z.string().min(1),
    reference: z.string().min(1),
    issuedAtUtc: IsoDateTime,
  })
  .strict();
export type InvoiceRef = z.infer<typeof InvoiceRefSchema>;

/**
 * Detalle completo de una factura: lo que hace falta para IMPRIMIRLA.
 *
 * El `superRefine` no es decoración: si el backend manda un desglose que no cuadra, el
 * front lo rechaza en la frontera en vez de pintar una factura falsa. Una factura que no
 * suma es un problema legal, no un glitch visual.
 */
export const BusinessInvoiceDetailSchema = z
  .object({
    id: z.string().min(1),
    reference: z.string().min(1),
    /** Serie del documento («F» ordinaria, «R» rectificativa). */
    series: z.string().min(1),
    /** Número correlativo dentro de la serie. */
    number: z.number().int().min(1),
    kind: InvoiceKindSchema,
    status: InvoiceStatusSchema,
    currency: z.string().length(3),
    issuedAtUtc: IsoDateTime,
    dueAtUtc: IsoDateTime,
    /** Momento de entrega al cliente, o null si aún es borrador. */
    sentAtUtc: IsoDateTime.nullable(),
    /** Momento del cobro, o null si no está cobrada. */
    paidAtUtc: IsoDateTime.nullable(),
    /** Quién emite (el coach o su sociedad). */
    issuer: InvoicePartySchema,
    /** Quién recibe, con sus datos fiscales. */
    customer: InvoicePartySchema,
    /** Cliente de la cartera al que corresponde el destinatario. */
    clientId: z.string().min(1),
    clientName: z.string().min(1),
    /** Conceptos facturados. Una factura sin líneas no existe. */
    lines: z.array(InvoiceLineSchema).min(1),
    totals: InvoiceTotalsSchema,
    /** Forma de cobro pactada o registrada. */
    paymentMethod: PaymentMethodSchema.nullable(),
    /** Referencia de cobro visible (IBAN enmascarado, últimos 4 de la tarjeta…). */
    paymentReference: z.string().nullable(),
    /** Nota al pie (condiciones, exenciones, recargo de equivalencia…). */
    notes: z.string().nullable(),
    /** Factura que ésta rectifica. Sólo en kind = 'rectification'. */
    rectifies: InvoiceRefSchema.nullable(),
    /** Rectificativa que corrige a ésta. Sólo en documentos ya rectificados. */
    rectifiedBy: InvoiceRefSchema.nullable(),
  })
  .strict()
  .superRefine((invoice, ctx) => {
    const linesSum = invoice.lines.reduce((acc, line) => acc + line.subtotalCents, 0);
    if (linesSum !== invoice.totals.subtotalCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['totals', 'subtotalCents'],
        message: 'La base imponible no coincide con la suma de las líneas.',
      });
    }
    const expectedTotal =
      invoice.totals.subtotalCents + invoice.totals.vatCents - invoice.totals.withholdingCents;
    if (expectedTotal !== invoice.totals.totalCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['totals', 'totalCents'],
        message: 'El total no cuadra: base + IVA − retención ≠ total.',
      });
    }
    // Coherencia de la cadena de rectificación: una rectificativa SIEMPRE dice a qué
    // factura corrige, y una ordinaria nunca lo hace.
    if (invoice.kind === 'rectification' && invoice.rectifies === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rectifies'],
        message: 'Una rectificativa debe referenciar la factura que corrige.',
      });
    }
    if (invoice.kind === 'standard' && invoice.rectifies !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rectifies'],
        message: 'Una factura ordinaria no rectifica a ninguna otra.',
      });
    }
  });
export type BusinessInvoiceDetail = z.infer<typeof BusinessInvoiceDetailSchema>;

/** Body de POST business/invoices/{id}/payments. */
export const RegisterPaymentRequestSchema = z
  .object({
    method: PaymentMethodSchema,
    /** Fecha del cobro. Si se omite, el backend usa «ahora». */
    paidAtUtc: IsoDateTime.optional(),
  })
  .strict();
export type RegisterPaymentRequest = z.infer<typeof RegisterPaymentRequestSchema>;

// ─── Llamadas ──────────────────────────────────────────────────────────────

/** Filtros del listado. Hoy sólo por cliente; se ampliará con estado y rango de fechas. */
export interface BusinessInvoicesQuery {
  /** Cliente de la cartera. Ausente = todas las facturas del coach. */
  clientId?: string | null;
}

/**
 * GET business/invoices[?clientId=…] → listado de facturas del coach.
 *
 * POR QUÉ EL FILTRO ES DEL SERVIDOR Y NO DEL CLIENTE. Desde la ficha de un atleta se
 * llega aquí para ver LAS FACTURAS DE ESA PERSONA. Filtrar en el navegador obligaría a
 * traerse las facturas de toda la cartera —que crecen para siempre y se paginarán— para
 * enseñar tres, y en cuanto haya paginación el filtro mentiría: enseñaría "las de Ana
 * que están en la página 1", no "las de Ana".
 *
 * ⚠️ BACKEND: `clientId` es un query param OPCIONAL. Sin él, comportamiento actual
 * (todas). Con él, sólo las de ese cliente; si el cliente no existe o no es tuyo,
 * **200 con la lista vacía, no 404**: la pantalla tiene que poder decir "este cliente no
 * tiene facturas" sin tratarlo como un error. Y por supuesto acotado al coach
 * autenticado — el parámetro filtra, no autoriza (ver PERMISSIONS_BACKEND_ALIGNMENT.md).
 */
export async function getBusinessInvoices(
  query: BusinessInvoicesQuery = {},
): Promise<BusinessInvoicesResponse> {
  const response = await apiClient
    .get('business/invoices', {
      searchParams: query.clientId ? { clientId: query.clientId } : undefined,
    })
    .json();
  return BusinessInvoicesResponseSchema.parse(response);
}

/** GET business/invoices/{id} → detalle imprimible de una factura. */
export async function getBusinessInvoice(id: string): Promise<BusinessInvoiceDetail> {
  const response = await apiClient.get(`business/invoices/${id}`).json();
  return BusinessInvoiceDetailSchema.parse(response);
}

/** GET business/invoices/{id}/pdf → el documento. Devuelve el binario sin interpretarlo. */
export async function getBusinessInvoicePdf(id: string): Promise<Blob> {
  return apiClient.get(`business/invoices/${id}/pdf`).blob();
}

/** POST business/invoices/{id}/send → entregar la factura al cliente (draft → sent). */
export async function sendBusinessInvoice(id: string): Promise<BusinessInvoiceDetail> {
  const response = await apiClient.post(`business/invoices/${id}/send`).json();
  return BusinessInvoiceDetailSchema.parse(response);
}

/** POST business/invoices/{id}/payments → registrar el cobro (sent|overdue → paid). */
export async function registerBusinessInvoicePayment(
  id: string,
  body: RegisterPaymentRequest,
): Promise<BusinessInvoiceDetail> {
  const response = await apiClient
    .post(`business/invoices/${id}/payments`, {
      json: RegisterPaymentRequestSchema.parse(body),
    })
    .json();
  return BusinessInvoiceDetailSchema.parse(response);
}

/**
 * POST business/invoices/{id}/rectifications → emitir la rectificativa.
 * Devuelve la factura NUEVA (serie R), no la original: es un documento distinto.
 */
export async function rectifyBusinessInvoice(id: string): Promise<BusinessInvoiceDetail> {
  const response = await apiClient.post(`business/invoices/${id}/rectifications`).json();
  return BusinessInvoiceDetailSchema.parse(response);
}
