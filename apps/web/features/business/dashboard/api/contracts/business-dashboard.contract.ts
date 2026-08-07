// API contract — RESUMEN del negocio del coach (a quién cobro, cuánto, cuándo y cómo).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-dashboard.handlers.ts)
// ES la spec y el response schema hace strict-match a él.
//
// Rutas previstas (el prefijo /api/v1 lo añade apiClient):
//   GET  business/dashboard                     → pulso del negocio (este contrato) · 200
//   POST business/payments/{paymentId}/reminder → reclamar un cobro vencido
//                                                 200 · 404 si ese cobro no está vencido
//
// POR QUÉ CAMBIÓ EL SHAPE (v2 → v3)
//
// La v2 contestaba «¿cómo va el mes?» con agregados (facturado, pendiente, renovaciones) y
// se quedaba corta en la única pregunta que un autónomo se hace de verdad: «¿A QUIÉN tengo
// que cobrar, CUÁNTO, CUÁNDO y POR QUÉ MÉTODO?». No era un problema de cajas en la pantalla:
// faltaba el MODELO. Nadie guardaba el vínculo cliente ↔ servicio ↔ ciclo de cobro, así que
// no había forma de responderlo. Ese vínculo existe ahora
// (features/business/subscriptions) y este contrato es su lectura agregada:
//
//   · `collections`   → la CAJA del mes: previsto, cobrado, lo que queda por entrar, lo
//                       vencido, los cargos que vienen CON NOMBRE Y MÉTODO, y lo que ha
//                       fallado en el medio de pago (domiciliación devuelta, tarjeta
//                       caducada). Es la pantalla entera en un objeto.
//   · `recurringRevenue` → el MRR, que YA NO es un número que el backend teclea: es la suma
//                       de las suscripciones vivas normalizada a mes. Si no coincide, el
//                       producto miente y se nota a la primera.
//
// Y DESAPARECIERON tres campos de la v2 —`monthlyRevenueCents`, `pendingInvoices`,
// `pendingAmountCents`— porque decían lo mismo que `collections.expectedCents`,
// `collections.outstandingInvoices` y `collections.outstandingCents` desde otro sitio. Un
// dato, un único lugar: dos campos para la misma cifra es como acaban dos pantallas
// enseñando números distintos. Por lo mismo se fue `upcomingRenewals`: una renovación ES un
// cargo próximo, y estaba duplicando `collections.upcoming` con menos información.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end. Importes monetarios en *Cents (entero) + currency ISO-4217.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import {
  PaymentMethodBreakdownSchema,
  PaymentMethodHealthSchema,
  SubscriptionPaymentMethodSchema,
} from '../../../subscriptions/api/contracts/business-subscriptions.contract';

/** Fecha-hora ISO 8601 con offset (siempre UTC en las respuestas). */
const IsoDateTime = z.string().datetime({ offset: true });

/**
 * Punto de la serie mensual. Lleva altas y bajas del mes ADEMÁS del importe: la serie de
 * ingresos sin el movimiento de cartera no explica por qué sube o baja.
 */
export const RevenueTrendPointSchema = z
  .object({
    /** Mes en formato ISO YYYY-MM. */
    month: z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM'),
    /** Importe del mes en céntimos (entero). */
    amountCents: z.number().int().min(0),
    /**
     * El mes AÚN NO HA CERRADO: la cifra es una previsión, no un hecho.
     * Sin esta bandera el gráfico pinta el mes en curso como una barra más y el lector
     * compara medio mes contra doce meses completos — una caída que no existe.
     */
    partial: z.boolean(),
    /** Clientes que se dieron de alta ese mes. */
    newClients: z.number().int().min(0),
    /** Clientes que se dieron de baja ese mes. */
    churnedClients: z.number().int().min(0),
  })
  .strict();
export type RevenueTrendPoint = z.infer<typeof RevenueTrendPointSchema>;

/**
 * Ingreso RECURRENTE (MRR): lo que entra todos los meses por suscripciones vivas, sin pagos
 * únicos. NO es un dato independiente — es `sum(monthlyValue(suscripción viva))`. Viene con
 * el mes anterior para que la pantalla no tenga que adivinar la comparación.
 */
export const RecurringRevenueSchema = z
  .object({
    /** MRR del mes en curso, en céntimos. */
    currentCents: z.number().int().min(0),
    /** MRR del mes anterior, en céntimos (base de la comparación). */
    previousCents: z.number().int().min(0),
    /** Suscripciones vivas que lo componen (activas + impagadas). */
    activeSubscriptions: z.number().int().min(0),
  })
  .strict();
export type RecurringRevenue = z.infer<typeof RecurringRevenueSchema>;

/** Movimiento de cartera del mes en curso: lo que entra y lo que sale. */
export const ClientFlowSchema = z
  .object({
    /** Altas del mes en curso. */
    newThisMonth: z.number().int().min(0),
    /** Bajas del mes en curso. */
    churnedThisMonth: z.number().int().min(0),
    /** Pruebas abiertas ahora mismo (aún no son alta ni baja). */
    trialsOpen: z.number().int().min(0),
  })
  .strict();
export type ClientFlow = z.infer<typeof ClientFlowSchema>;

/**
 * Un cargo que viene. Es la fila que contesta la pregunta entera de una vez: a quién
 * (`clientName`), cuánto (`amountCents`), cuándo (`chargeOnUtc` + `daysUntil`) y cómo
 * (`method` + `automatic`).
 *
 * `willFail` no es un adorno: separa «esto entra solo» de «esto va a rebotar y todavía no lo
 * sabes». Es la diferencia entre una previsión y una tarea.
 */
export const UpcomingChargeSchema = z
  .object({
    subscriptionId: z.string().min(1),
    clientId: z.string().min(1),
    clientName: z.string().min(1),
    /** Servicio que se cobra. */
    serviceName: z.string().min(1),
    /** Importe pactado del cargo, en céntimos. */
    amountCents: z.number().int().min(0),
    chargeOnUtc: IsoDateTime,
    /** Días que faltan, calculados por el backend con su reloj (0 = hoy). */
    daysUntil: z.number().int(),
    method: SubscriptionPaymentMethodSchema,
    /** Si el dinero entra solo o hay que ir a buscarlo. */
    automatic: z.boolean(),
    paymentHealth: PaymentMethodHealthSchema,
    /** El medio de pago está roto: este cargo NO va a entrar. */
    willFail: z.boolean(),
    /** Además, ese cliente ya arrastra un impago del ciclo anterior. */
    pastDue: z.boolean(),
  })
  .strict();
export type UpcomingCharge = z.infer<typeof UpcomingChargeSchema>;

/**
 * Qué ha fallado en el CÓMO se cobra. Distinto de un cobro vencido: la factura vencida es
 * dinero que el cliente no ha pagado; esto es el canal de cobro roto por el que ni siquiera
 * se va a intentar. Uno se reclama, el otro se arregla.
 */
export const PaymentIssueKindSchema = z.enum([
  'returned_debit', // domiciliación devuelta por el banco
  'card_expired', // tarjeta caducada: el próximo cargo automático falla seguro
  'card_expiring', // caduca antes del cargo siguiente: avisa ANTES de que falle
  'missing_method', // cobro automático pactado sin mandato ni tarjeta registrados
]);
export type PaymentIssueKind = z.infer<typeof PaymentIssueKindSchema>;

export const PaymentIssueSchema = z
  .object({
    id: z.string().min(1),
    subscriptionId: z.string().min(1),
    clientId: z.string().min(1),
    clientName: z.string().min(1),
    kind: PaymentIssueKindSchema,
    /** Importe del cargo en juego, en céntimos. */
    amountCents: z.number().int().min(0),
    /**
     * La fecha de la incidencia. No se llama `sinceUtc` a propósito: para una devolución es
     * «desde cuándo está roto» (pasado), pero para una tarjeta que caduca es «cuándo lo
     * estará» (futuro). Un nombre que sólo vale para la mitad de los casos es el origen de
     * un «hace −25 días» en pantalla.
     */
    atUtc: IsoDateTime,
    /** Referencia enmascarada del medio (IBAN, últimos 4), o null si no hay. */
    detail: z.string().min(1).nullable(),
  })
  .strict();
export type PaymentIssue = z.infer<typeof PaymentIssueSchema>;

/**
 * LA CAJA DEL MES. El bloque que sostiene la pantalla.
 *
 * La identidad que el backend debe respetar —y que el mock cumple y el test fija— es
 * `expectedCents = collectedCents + scheduledCents`: lo previsto es lo que ya entró más lo
 * que queda por entrar. Sin esa identidad las tres cifras son tres opiniones.
 */
export const CollectionsSchema = z
  .object({
    /** Previsión del mes en curso: todos los cargos con fecha dentro del mes, en céntimos. */
    expectedCents: z.number().int().min(0),
    /** De la previsión, lo que ya ha entrado. */
    collectedCents: z.number().int().min(0),
    /** De la previsión, lo que queda por cobrar en lo que resta de mes. */
    scheduledCents: z.number().int().min(0),
    /** Facturas emitidas y sin cobrar, de cualquier mes (incluye las vencidas). */
    outstandingCents: z.number().int().min(0),
    outstandingInvoices: z.number().int().min(0),
    /** De lo pendiente, lo que ya venció. */
    overdueCents: z.number().int().min(0),
    /** Cargos que vienen, del más próximo al más lejano. */
    upcoming: z.array(UpcomingChargeSchema),
    /** Medios de pago rotos, del más grave al menos. */
    issues: z.array(PaymentIssueSchema),
    /** Cómo se cobra el MRR: desglose por método (misma definición que en suscripciones). */
    byMethod: z.array(PaymentMethodBreakdownSchema),
    /** Del MRR, lo que entra solo. */
    automaticMrrCents: z.number().int().min(0),
    /** Del MRR, lo que hay que perseguir a mano. */
    manualMrrCents: z.number().int().min(0),
  })
  .strict()
  .superRefine((collections, ctx) => {
    if (collections.collectedCents + collections.scheduledCents !== collections.expectedCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expectedCents'],
        message: 'La previsión del mes no cuadra: cobrado + programado ≠ previsto.',
      });
    }
    if (collections.overdueCents > collections.outstandingCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['overdueCents'],
        message: 'Lo vencido no puede superar lo pendiente: lo vencido es un subconjunto.',
      });
    }
  });
export type Collections = z.infer<typeof CollectionsSchema>;

/**
 * Un cobro VENCIDO, con nombre y apellidos. No es un contador: es una fila sobre la que se
 * actúa (POST business/payments/{id}/reminder).
 */
export const OverduePaymentSchema = z
  .object({
    /** Id del cobro/factura (el que consume el endpoint de reclamación). */
    id: z.string().min(1),
    /** Id del cliente deudor (para enlazar con su ficha). */
    clientId: z.string().min(1),
    /** Nombre completo del cliente deudor. */
    clientName: z.string().min(1),
    /** Referencia visible de la factura (p.ej. "F-2026-0118"). */
    invoiceRef: z.string().min(1),
    /** Importe adeudado en céntimos. */
    amountCents: z.number().int().min(0),
    /** Fecha de vencimiento (ISO UTC). */
    dueDateUtc: IsoDateTime,
    /** Días transcurridos desde el vencimiento (el backend los calcula con su reloj). */
    daysOverdue: z.number().int().min(0),
    /** Última reclamación enviada, o null si no se ha reclamado nunca. */
    remindedAtUtc: IsoDateTime.nullable(),
  })
  .strict();
export type OverduePayment = z.infer<typeof OverduePaymentSchema>;

/**
 * Tipo de evento del registro de actividad. Es un ENUM CERRADO a propósito: el copy de cada
 * línea sale del diccionario i18n del front, no de un `summary` en español que el backend
 * tendría que traducir a siete idiomas.
 */
export const ActivityKindSchema = z.enum([
  'signup', // alta de cliente
  'payment', // cobro recibido
  'churn', // baja de cliente
  'plan_change', // cambio de plan
  'invoice_sent', // factura emitida
  'trial_started', // arranca un periodo de prueba
]);
export type ActivityKind = z.infer<typeof ActivityKindSchema>;

/** Una línea del registro de actividad. */
export const ActivityItemSchema = z
  .object({
    id: z.string().min(1),
    kind: ActivityKindSchema,
    /** Cliente implicado (toda actividad de negocio tiene una persona detrás). */
    clientName: z.string().min(1),
    clientId: z.string().min(1),
    /** Dato de contexto: nombre del plan, referencia de factura… o null. */
    detail: z.string().nullable(),
    /** Importe implicado en céntimos, o null si el evento no mueve dinero. */
    amountCents: z.number().int().nullable(),
    /** Cuándo ocurrió (ISO UTC). */
    atUtc: IsoDateTime,
  })
  .strict();
export type ActivityItem = z.infer<typeof ActivityItemSchema>;

export const BusinessDashboardSchema = z
  .object({
    /** Moneda ISO-4217 (p.ej. "EUR"). Aplica a todos los *Cents de la respuesta. */
    currency: z.string().length(3),
    /** Mes que se está mirando (YYYY-MM). Lo fija el servidor, no el navegador. */
    month: z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM'),
    /** El «ahora» del servidor: contra este instante van todos los `daysUntil`/`daysOverdue`. */
    generatedAtUtc: IsoDateTime,
    /** Clientes con al menos una suscripción viva. */
    activeClients: z.number().int().min(0),
    /** Sesiones programadas en la semana en curso. */
    sessionsThisWeek: z.number().int().min(0),
    /** Ingreso recurrente y su comparación con el mes anterior. */
    recurringRevenue: RecurringRevenueSchema,
    /** Altas y bajas del mes en curso. */
    clientFlow: ClientFlowSchema,
    /** La caja del mes: previsto, cobrado, lo que viene y lo que ha fallado. */
    collections: CollectionsSchema,
    /** Cobros vencidos, del más antiguo al más reciente. */
    overduePayments: z.array(OverduePaymentSchema),
    /** Registro de actividad, del evento más reciente al más antiguo. */
    recentActivity: z.array(ActivityItemSchema),
    /** Tendencia mensual (orden cronológico ascendente). */
    revenueTrend: z.array(RevenueTrendPointSchema),
  })
  .strict()
  .superRefine((dashboard, ctx) => {
    // Lo vencido del bloque de caja tiene que ser la suma de los cobros vencidos que se
    // listan debajo. Si no cuadra, la pantalla enseña un total y un detalle que se
    // contradicen a tres centímetros de distancia.
    const listed = dashboard.overduePayments.reduce((acc, payment) => acc + payment.amountCents, 0);
    if (listed !== dashboard.collections.overdueCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['collections', 'overdueCents'],
        message: 'El total vencido no coincide con la suma de los cobros vencidos listados.',
      });
    }
  });
export type BusinessDashboard = z.infer<typeof BusinessDashboardSchema>;

/** Respuesta de la reclamación de un cobro vencido. */
export const RemindPaymentResponseSchema = z
  .object({
    paymentId: z.string().min(1),
    /** Momento en que quedó registrada la reclamación (ISO UTC). */
    remindedAtUtc: IsoDateTime,
  })
  .strict();
export type RemindPaymentResponse = z.infer<typeof RemindPaymentResponseSchema>;

/** GET business/dashboard — pulso del negocio del coach. */
export async function getBusinessDashboard(): Promise<BusinessDashboard> {
  const response = await apiClient.get('business/dashboard').json();
  return BusinessDashboardSchema.parse(response);
}

/** POST business/payments/{paymentId}/reminder — reclamar un cobro vencido. */
export async function remindOverduePayment(paymentId: string): Promise<RemindPaymentResponse> {
  const response = await apiClient.post(`business/payments/${paymentId}/reminder`).json();
  return RemindPaymentResponseSchema.parse(response);
}
