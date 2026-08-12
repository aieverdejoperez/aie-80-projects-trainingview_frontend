// API contract — SUSCRIPCIONES del negocio del coach.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de business/*. Este contrato es la SPEC
// EJECUTABLE que el FE espera; el mock (business-subscriptions.handlers.ts +
// fixtures/business-subscriptions.json) ES la spec y los response schemas hacen
// strict-match a él.
//
// POR QUÉ EXISTE ESTE MODELO (el agujero que tapa)
//
// Hasta ahora el gestor de negocio tenía dos mitades sin puente:
//   · `business/services` sabía QUÉ vende el coach y a qué precio (priceCents + billingPeriod);
//   · `business/invoices` sabía QUÉ se ha cobrado ya, y con qué forma de pago —pero sólo a
//     toro pasado: `PaymentMethodSchema` se usaba únicamente para REGISTRAR un cobro hecho.
// Nadie guardaba el VÍNCULO: «esta persona tiene contratado este servicio, cada X, por este
// método, y el próximo cargo es el día Y». Sin ese vínculo la pantalla de Resumen no puede
// contestar las cuatro preguntas que un autónomo se hace cada mañana —A QUIÉN cobro, CUÁNTO,
// CUÁNDO y CÓMO— y se queda en contadores. La suscripción es ese vínculo.
//
// Y es además la ÚNICA fuente honesta del MRR: el ingreso recurrente no es un número que
// el backend teclea, es la SUMA de las suscripciones vivas normalizada a mes. Si el panel
// dice un MRR distinto de esa suma, el producto miente. El mock lo deriva y el test lo fija.
//
// RUTAS PREVISTAS (el prefijo /api/v1 lo añade apiClient):
//
//   GET   business/subscriptions              → listado + resumen agregado
//                                               200
//   GET   business/subscriptions/{id}         → una suscripción
//                                               200 · 404 si no existe
//   POST  business/subscriptions              → contratar un servicio a un cliente
//                                               201 devuelve la creada
//                                               404 si el cliente o el servicio no existen
//                                               409 si ese cliente YA tiene una suscripción
//                                                   viva a ese mismo servicio (contratar dos
//                                                   veces lo mismo es un doble cobro, no un
//                                                   alta)
//   PATCH business/subscriptions/{id}         → cambiar precio pactado, método de cobro,
//                                               periodo o auto-renovación
//                                               200 · 404
//                                               409 si la suscripción está cancelada (un
//                                                   contrato terminado no se edita: se
//                                                   contrata uno nuevo)
//   POST  business/subscriptions/{id}/pause   → pausar (deja de generar cargos y sale del MRR)
//                                               200 · 404 · 409 si no estaba viva
//   POST  business/subscriptions/{id}/resume  → reanudar (vuelve a generar cargos)
//                                               200 · 404 · 409 si no estaba en pausa
//   POST  business/subscriptions/{id}/cancel  → dar de baja
//                                               200 · 404 · 409 si ya estaba cancelada
//
// LO QUE NO EXISTE, Y NO ES UN OLVIDO
//
// No hay DELETE. Una suscripción cancelada NO se borra: es el historial de facturación de
// un cliente y las facturas emitidas la referencian. Se cancela (evento con fecha), igual
// que una factura emitida no se borra sino que se rectifica. Por eso `cancel` es un POST
// que devuelve el recurso en estado `canceled`, no un 204.
//
// DINERO
// Todos los importes en CÉNTIMOS ENTEROS (nunca float) + currency ISO-4217. El precio
// PACTADO puede diferir del de catálogo (descuento comercial, tarifa heredada); el schema
// obliga a que `agreedPriceCents` cuadre con `listPriceCents` menos el descuento declarado,
// para que no exista un precio rebajado «porque sí» que nadie sepa explicar al cliente.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { PaymentMethodSchema } from '../../../billing/api/contracts/business-invoices.contract';
import { BillingPeriodSchema } from '../../../services/api/contracts/business-services.contract';

/** Fecha-hora ISO 8601 con offset (siempre UTC en las respuestas). */
const IsoDateTime = z.string().datetime({ offset: true });

/**
 * Cómo se cobra la suscripción.
 *
 * Se DERIVA del enum de facturación (`PaymentMethodSchema`) en vez de declararse otra vez:
 * el método con el que se pacta el cobro y el que acaba registrado en la factura tienen que
 * ser el mismo vocabulario, o «domiciliación» significaría una cosa en la suscripción y otra
 * en la factura. Se excluye `other`: es un cajón de sastre válido al REGISTRAR un cobro ya
 * ocurrido, pero no se puede pactar un cobro futuro «de otra forma» —eso no es un acuerdo.
 */
export const SubscriptionPaymentMethodSchema = PaymentMethodSchema.exclude(['other']);
export type SubscriptionPaymentMethod = z.infer<typeof SubscriptionPaymentMethodSchema>;

/**
 * Estado del medio de pago. Es lo que distingue «este cargo se va a cobrar solo» de «este
 * cargo va a fallar el día 8 y me voy a enterar el día 9».
 *
 *   ok        → el medio funciona; el cargo automático saldrá.
 *   expiring  → tarjeta que caduca antes del cargo siguiente (avisa ANTES de que falle).
 *   expired   → tarjeta ya caducada: el próximo cargo automático fallará seguro.
 *   returned  → última domiciliación devuelta por el banco.
 *   missing   → cobro automático pactado pero sin mandato/tarjeta registrados.
 */
export const PaymentMethodHealthSchema = z.enum([
  'ok',
  'expiring',
  'expired',
  'returned',
  'missing',
]);
export type PaymentMethodHealth = z.infer<typeof PaymentMethodHealthSchema>;

/**
 * Estado de la suscripción.
 *
 *   active    → viva y al corriente.
 *   past_due  → viva pero con un cargo sin cobrar. SIGUE contando en el MRR: el servicio se
 *               está prestando, lo que falta es el dinero. Sacarla del MRR maquillaría el
 *               problema justo cuando hay que verlo.
 *   paused    → suspendida de mutuo acuerdo. No genera cargos y NO cuenta en el MRR.
 *   canceled  → terminada. No genera cargos y no cuenta en el MRR.
 */
export const SubscriptionStatusSchema = z.enum(['active', 'past_due', 'paused', 'canceled']);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

/** Estados que cuentan como suscripción VIVA (las que componen el MRR). */
export const LIVE_SUBSCRIPTION_STATUSES: readonly SubscriptionStatus[] = ['active', 'past_due'];

/**
 * Descuento pactado sobre el precio de catálogo. Existe como objeto —y no como un simple
 * `agreedPriceCents` más bajo— porque un precio rebajado sin motivo ni fecha de fin es una
 * fuga de ingresos que nadie recuerda: `reason` es lo que el coach le dice al cliente y
 * `untilUtc` es lo que le recuerda al coach que la promoción termina.
 */
export const SubscriptionDiscountSchema = z
  .object({
    /** `percent` descuenta un % del precio de catálogo; `amount` descuenta un fijo por ciclo. */
    kind: z.enum(['percent', 'amount']),
    /** Porcentaje entero 1–100. Sólo en kind = 'percent'. */
    percent: z.number().int().min(1).max(100).nullable(),
    /** Céntimos descontados por ciclo. Sólo en kind = 'amount'. */
    amountCents: z.number().int().min(1).nullable(),
    /** Por qué se aplica. Texto libre: es lo que se le explica al cliente. */
    reason: z.string().min(1),
    /** Último ciclo con descuento, o null si es indefinido. */
    untilUtc: IsoDateTime.nullable(),
  })
  .strict()
  .superRefine((discount, ctx) => {
    // Un descuento porcentual sin porcentaje (o con importe) no es un descuento, es un
    // agujero: el backend no podría recalcularlo cuando cambie el precio de catálogo.
    if (discount.kind === 'percent' && discount.percent === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['percent'],
        message: 'Un descuento porcentual debe declarar su porcentaje.',
      });
    }
    if (discount.kind === 'percent' && discount.amountCents !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['amountCents'],
        message: 'Un descuento porcentual no lleva importe fijo.',
      });
    }
    if (discount.kind === 'amount' && discount.amountCents === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['amountCents'],
        message: 'Un descuento de importe fijo debe declarar sus céntimos.',
      });
    }
    if (discount.kind === 'amount' && discount.percent !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['percent'],
        message: 'Un descuento de importe fijo no lleva porcentaje.',
      });
    }
  });
export type SubscriptionDiscount = z.infer<typeof SubscriptionDiscountSchema>;

/**
 * CÓMO se cobra. Va como sub-objeto y no como campos sueltos porque método, automatismo,
 * referencia y salud son UNA sola decisión: cambiar de tarjeta a transferencia invalida la
 * referencia y el automatismo a la vez.
 */
export const SubscriptionPaymentSchema = z
  .object({
    method: SubscriptionPaymentMethodSchema,
    /**
     * `true` = el dinero entra solo (domiciliación o tarjeta guardada).
     * `false` = hay que perseguirlo (transferencia o efectivo). La diferencia no es
     * cosmética: es la que decide si el cargo del día 12 es una previsión o una tarea.
     */
    automatic: z.boolean(),
    /** IBAN enmascarado o últimos 4 de la tarjeta. null cuando el método no tiene soporte. */
    reference: z.string().min(1).nullable(),
    health: PaymentMethodHealthSchema,
    /** Caducidad de la tarjeta (YYYY-MM). null cuando el método no caduca. */
    expiresOn: z
      .string()
      .regex(/^\d{4}-\d{2}$/, 'YYYY-MM')
      .nullable(),
  })
  .strict()
  .superRefine((payment, ctx) => {
    // Efectivo y transferencia NO pueden ser automáticos: no hay mandato que ejecutar.
    // Si el backend los marca como automáticos, el panel prometería cobros que nadie va a
    // hacer y el coach descubriría el descuadre a fin de mes.
    const canBeAutomatic = payment.method === 'direct_debit' || payment.method === 'card';
    if (payment.automatic && !canBeAutomatic) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['automatic'],
        message: 'Sólo la domiciliación y la tarjeta se cobran solas.',
      });
    }
    // `expiring`/`expired` son estados de una TARJETA. Una domiciliación no caduca.
    if (
      (payment.health === 'expiring' || payment.health === 'expired') &&
      payment.method !== 'card'
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['health'],
        message: 'Sólo una tarjeta caduca.',
      });
    }
    // Y una devolución es un evento del banco: sólo aplica a la domiciliación.
    if (payment.health === 'returned' && payment.method !== 'direct_debit') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['health'],
        message: 'Sólo una domiciliación se devuelve.',
      });
    }
    if (payment.method === 'card' && payment.health !== 'missing' && payment.expiresOn === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expiresOn'],
        message: 'Una tarjeta registrada declara su caducidad.',
      });
    }
  });
export type SubscriptionPayment = z.infer<typeof SubscriptionPaymentSchema>;

/**
 * El vínculo cliente ↔ servicio con su ciclo de cobro. Contesta, por sí solo:
 * a quién, cuánto, cada cuánto, cómo, cuándo el próximo, desde cuándo y en qué estado.
 */
export const SubscriptionSchema = z
  .object({
    id: z.string().min(1),

    // — A QUIÉN —
    clientId: z.string().min(1),
    /** Nombre desnormalizado: la tabla de cobros no puede pedir 11 fichas para pintar 11 filas. */
    clientName: z.string().min(1),

    // — QUÉ —
    serviceId: z.string().min(1),
    serviceName: z.string().min(1),

    // — CUÁNTO y CADA CUÁNTO —
    /** Precio de catálogo del servicio, en céntimos. La referencia contra la que se compara. */
    listPriceCents: z.number().int().min(0),
    /** Precio realmente pactado con este cliente, en céntimos. Es lo que se cobra. */
    agreedPriceCents: z.number().int().min(0),
    discount: SubscriptionDiscountSchema.nullable(),
    currency: z.string().length(3),
    billingPeriod: BillingPeriodSchema,

    // — CÓMO —
    payment: SubscriptionPaymentSchema,

    // — CUÁNDO —
    /** Alta del contrato. */
    startedAtUtc: IsoDateTime,
    /** Último cargo emitido, o null si aún no se ha cobrado ninguno. */
    lastChargeAtUtc: IsoDateTime.nullable(),
    /** Factura del último cargo (enlaza con business/invoices), o null. */
    lastInvoiceId: z.string().min(1).nullable(),
    /** Próximo cargo. null cuando no habrá otro (pausada, cancelada o pago único ya cobrado). */
    nextChargeAtUtc: IsoDateTime.nullable(),
    /** Si el ciclo se renueva solo o hay que confirmarlo a mano cada vez. */
    autoRenew: z.boolean(),

    // — EN QUÉ ESTADO —
    status: SubscriptionStatusSchema,
    /** Desde cuándo está en ese estado (pausada desde…, impagada desde…, de baja desde…). */
    statusSinceUtc: IsoDateTime,
  })
  .strict()
  .superRefine((sub, ctx) => {
    // 1. El precio pactado tiene que ser explicable: catálogo − descuento declarado.
    const expected =
      sub.discount === null
        ? sub.listPriceCents
        : sub.discount.kind === 'percent'
          ? Math.round(sub.listPriceCents * (1 - (sub.discount.percent ?? 0) / 100))
          : sub.listPriceCents - (sub.discount.amountCents ?? 0);
    if (expected !== sub.agreedPriceCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['agreedPriceCents'],
        message: 'El precio pactado no cuadra con el de catálogo menos el descuento.',
      });
    }
    // 2. Sin descuento, el precio pactado no puede ser MENOR que el de catálogo: sería una
    //    rebaja fantasma. Mayor sí puede (recargo, servicio a medida sobre una base).
    if (sub.discount === null && sub.agreedPriceCents < sub.listPriceCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discount'],
        message: 'Un precio por debajo del catálogo exige declarar el descuento que lo explica.',
      });
    }
    // 3. Una suscripción que no está viva no puede tener un próximo cargo pendiente: sería
    //    dinero prometido por un contrato que ya no está en vigor.
    const live = LIVE_SUBSCRIPTION_STATUSES.includes(sub.status);
    if (!live && sub.nextChargeAtUtc !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['nextChargeAtUtc'],
        message: 'Una suscripción pausada o cancelada no tiene próximo cargo.',
      });
    }
    // 4. Y una viva recurrente SÍ tiene que tenerlo: si no, no se sabe cuándo se cobra.
    if (live && sub.billingPeriod !== 'one_time' && sub.nextChargeAtUtc === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['nextChargeAtUtc'],
        message: 'Una suscripción viva recurrente debe declarar su próximo cargo.',
      });
    }
  });
export type Subscription = z.infer<typeof SubscriptionSchema>;

/** Desglose del ingreso recurrente por forma de cobro: el «¿cómo cobro?» agregado. */
export const PaymentMethodBreakdownSchema = z
  .object({
    method: SubscriptionPaymentMethodSchema,
    /** Suscripciones vivas que se cobran así. */
    subscriptions: z.number().int().min(0),
    /** Aportación al MRR de ese método, en céntimos (normalizada a mes). */
    monthlyCents: z.number().int().min(0),
    /** Cuántas de ellas se cobran solas. */
    automatic: z.number().int().min(0),
  })
  .strict();
export type PaymentMethodBreakdown = z.infer<typeof PaymentMethodBreakdownSchema>;

/**
 * Agregado que el servidor calcula UNA vez para que no lo calcule cada pantalla a su manera
 * (que es como dos pantallas acaban enseñando dos MRR distintos).
 */
export const SubscriptionsSummarySchema = z
  .object({
    currency: z.string().length(3),
    /** MRR: suma de las suscripciones VIVAS normalizada a mes, en céntimos. */
    mrrCents: z.number().int().min(0),
    /** Del MRR, lo que entra solo (domiciliación + tarjeta sanas). */
    automaticMrrCents: z.number().int().min(0),
    /** Del MRR, lo que hay que perseguir a mano (transferencia + efectivo). */
    manualMrrCents: z.number().int().min(0),
    active: z.number().int().min(0),
    pastDue: z.number().int().min(0),
    paused: z.number().int().min(0),
    canceled: z.number().int().min(0),
    /** Suscripciones vivas cuyo medio de pago NO está sano (el cargo va a fallar). */
    atRiskOfFailure: z.number().int().min(0),
    byMethod: z.array(PaymentMethodBreakdownSchema),
  })
  .strict();
export type SubscriptionsSummary = z.infer<typeof SubscriptionsSummarySchema>;

/** Respuesta del listado. */
export const SubscriptionsResponseSchema = z
  .object({
    subscriptions: z.array(SubscriptionSchema),
    summary: SubscriptionsSummarySchema,
  })
  .strict();
export type SubscriptionsResponse = z.infer<typeof SubscriptionsResponseSchema>;

/** Body de POST business/subscriptions — contratar. */
export const CreateSubscriptionRequestSchema = z
  .object({
    clientId: z.string().min(1),
    serviceId: z.string().min(1),
    /** Precio pactado. Si se omite, el backend usa el de catálogo. */
    agreedPriceCents: z.number().int().min(0).optional(),
    discount: SubscriptionDiscountSchema.nullable().optional(),
    /** Si se omite, el backend usa el periodo del servicio. */
    billingPeriod: BillingPeriodSchema.optional(),
    payment: SubscriptionPaymentSchema,
    /** Primer cargo. Si se omite, el backend cobra hoy. */
    firstChargeAtUtc: IsoDateTime.optional(),
    autoRenew: z.boolean().default(true),
  })
  .strict();
/**
 * `z.input` y no `z.infer`: quien LLAMA no tiene por qué escribir `autoRenew` —tiene un
 * `.default(true)`—, mientras que `z.infer` describe la salida del parseo, donde el default
 * ya está aplicado y el campo es obligatorio. Usar el tipo de salida para el body obligaría
 * al llamante a rellenar a mano justo lo que el schema le está dando gratis.
 */
export type CreateSubscriptionRequest = z.input<typeof CreateSubscriptionRequestSchema>;

/**
 * Body de PATCH business/subscriptions/{id}.
 * No incluye `status`: los cambios de estado son eventos con endpoint propio
 * (pause/resume/cancel), no una edición de campo — un PATCH de estado no podría llevar la
 * fecha del evento ni disparar los efectos (parar los cargos, recalcular el MRR).
 */
export const UpdateSubscriptionRequestSchema = z
  .object({
    agreedPriceCents: z.number().int().min(0).optional(),
    discount: SubscriptionDiscountSchema.nullable().optional(),
    billingPeriod: BillingPeriodSchema.optional(),
    payment: SubscriptionPaymentSchema.optional(),
    nextChargeAtUtc: IsoDateTime.optional(),
    autoRenew: z.boolean().optional(),
  })
  .strict();
export type UpdateSubscriptionRequest = z.infer<typeof UpdateSubscriptionRequestSchema>;

// ─── Llamadas ──────────────────────────────────────────────────────────────

/** GET business/subscriptions → cartera de suscripciones + agregado. */
export async function getBusinessSubscriptions(): Promise<SubscriptionsResponse> {
  const response = await apiClient.get('business/subscriptions').json();
  return SubscriptionsResponseSchema.parse(response);
}

/** GET business/subscriptions/{id} → una suscripción. */
export async function getBusinessSubscription(id: string): Promise<Subscription> {
  const response = await apiClient.get(`business/subscriptions/${id}`).json();
  return SubscriptionSchema.parse(response);
}

/** POST business/subscriptions → contratar un servicio a un cliente. */
export async function createBusinessSubscription(
  body: CreateSubscriptionRequest,
): Promise<Subscription> {
  const response = await apiClient
    .post('business/subscriptions', {
      json: CreateSubscriptionRequestSchema.parse(body),
    })
    .json();
  return SubscriptionSchema.parse(response);
}

/** PATCH business/subscriptions/{id} → cambiar precio, método, periodo o renovación. */
export async function updateBusinessSubscription(
  id: string,
  body: UpdateSubscriptionRequest,
): Promise<Subscription> {
  const response = await apiClient
    .patch(`business/subscriptions/${id}`, {
      json: UpdateSubscriptionRequestSchema.parse(body),
    })
    .json();
  return SubscriptionSchema.parse(response);
}

/** POST business/subscriptions/{id}/pause → pausar (sale del MRR, deja de generar cargos). */
export async function pauseBusinessSubscription(id: string): Promise<Subscription> {
  const response = await apiClient.post(`business/subscriptions/${id}/pause`).json();
  return SubscriptionSchema.parse(response);
}

/** POST business/subscriptions/{id}/resume → reanudar. */
export async function resumeBusinessSubscription(id: string): Promise<Subscription> {
  const response = await apiClient.post(`business/subscriptions/${id}/resume`).json();
  return SubscriptionSchema.parse(response);
}

/** POST business/subscriptions/{id}/cancel → dar de baja (no borra: es historial). */
export async function cancelBusinessSubscription(id: string): Promise<Subscription> {
  const response = await apiClient.post(`business/subscriptions/${id}/cancel`).json();
  return SubscriptionSchema.parse(response);
}
