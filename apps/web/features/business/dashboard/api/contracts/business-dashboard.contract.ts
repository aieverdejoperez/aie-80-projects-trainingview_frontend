// API contract — RESUMEN del negocio del coach (pulso + trabajo pendiente).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-dashboard.handlers.ts
// + fixtures/business-dashboard.json) ES la spec y el response schema hace strict-match a él.
//
// Rutas previstas (el prefijo /api/v1 lo añade apiClient):
//   GET  business/dashboard                      → pulso del negocio (este contrato)
//   POST business/payments/{paymentId}/reminder   → reclamar un cobro vencido
//
// POR QUÉ CRECIÓ EL SHAPE (v1 → v2):
// La v1 devolvía cuatro contadores y una serie de ingresos. Con eso la pantalla sólo podía
// contestar «¿cuánto llevo?», y ni siquiera bien: un número suelto no dice si el mes va bien.
// El Resumen tiene que contestar además «¿QUÉ TENGO QUE HACER HOY?», y eso exige datos con
// NOMBRE Y APELLIDOS, no agregados:
//   · recurringRevenue → el ingreso que se repite mes a mes, con su mes anterior al lado.
//   · clientFlow       → altas y bajas del mes (el neto explica el movimiento del MRR).
//   · overduePayments  → quién debe dinero, cuánto y desde cuándo. Accionable (reminder).
//   · upcomingRenewals → qué se renueva y cuándo, para llegar antes que la baja.
//   · recentActivity   → el registro de lo que ha pasado, ya estructurado (kind + datos)
//                        para que el copy salga del diccionario i18n y no del backend.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end. Importes monetarios en *Cents (entero) + currency ISO-4217.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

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
    /** Importe facturado del mes en céntimos (entero). */
    amountCents: z.number().int().min(0),
    /** Clientes que se dieron de alta ese mes. */
    newClients: z.number().int().min(0),
    /** Clientes que se dieron de baja ese mes. */
    churnedClients: z.number().int().min(0),
  })
  .strict();
export type RevenueTrendPoint = z.infer<typeof RevenueTrendPointSchema>;

/**
 * Ingreso RECURRENTE (MRR): lo que entra todos los meses por suscripciones vivas, sin
 * pagos únicos. Es la cifra que mide la salud del negocio, y viene con el mes anterior
 * para que la pantalla no tenga que adivinar la comparación.
 */
export const RecurringRevenueSchema = z
  .object({
    /** MRR del mes en curso, en céntimos. */
    currentCents: z.number().int().min(0),
    /** MRR del mes anterior, en céntimos (base de la comparación). */
    previousCents: z.number().int().min(0),
    /** Suscripciones vivas que componen el MRR. */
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
 * Un cobro VENCIDO, con nombre y apellidos. No es un contador: es una fila sobre la que
 * se actúa (POST business/payments/{id}/reminder).
 */
export const OverduePaymentSchema = z
  .object({
    /** Id del cobro/factura (el que consume el endpoint de reclamación). */
    id: z.string().min(1),
    /** Id del cliente deudor (para enlazar con su ficha). */
    clientId: z.string().min(1),
    /** Nombre completo del cliente deudor. */
    clientName: z.string().min(1),
    /** Referencia visible de la factura (p.ej. "F-2026-041"). */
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
 * Renovación próxima. `atRisk` lo marca el backend (baja actividad, impagos previos…):
 * es la señal que convierte una lista de fechas en una lista de llamadas que hacer.
 */
export const UpcomingRenewalSchema = z
  .object({
    id: z.string().min(1),
    clientId: z.string().min(1),
    clientName: z.string().min(1),
    /** Plan que se renueva (texto libre del catálogo de servicios). */
    plan: z.string().min(1),
    /** Importe de la renovación en céntimos. */
    amountCents: z.number().int().min(0),
    /** Fecha de renovación (ISO UTC). */
    renewsOnUtc: IsoDateTime,
    /** Días que faltan (calculados por el backend). */
    daysUntil: z.number().int(),
    /** Si se renueva sola o hay que confirmarla a mano. */
    autoRenew: z.boolean(),
    /** El backend cree que esta renovación puede caerse. */
    atRisk: z.boolean(),
  })
  .strict();
export type UpcomingRenewal = z.infer<typeof UpcomingRenewalSchema>;

/**
 * Tipo de evento del registro de actividad. Es un ENUM CERRADO a propósito: el copy de
 * cada línea sale del diccionario i18n del front, no de un `summary` en español que el
 * backend tendría que traducir a siete idiomas.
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
    /** Clientes con estado activo. */
    activeClients: z.number().int().min(0),
    /** Total facturado en el mes en curso (recurrente + pagos únicos), en céntimos. */
    monthlyRevenueCents: z.number().int().min(0),
    /** Facturas emitidas pendientes de cobro (incluye las vencidas). */
    pendingInvoices: z.number().int().min(0),
    /** Importe total pendiente de cobro en céntimos. */
    pendingAmountCents: z.number().int().min(0),
    /** Sesiones programadas en la semana en curso. */
    sessionsThisWeek: z.number().int().min(0),
    /** Ingreso recurrente y su comparación con el mes anterior. */
    recurringRevenue: RecurringRevenueSchema,
    /** Altas y bajas del mes en curso. */
    clientFlow: ClientFlowSchema,
    /** Cobros vencidos, del más antiguo al más reciente. */
    overduePayments: z.array(OverduePaymentSchema),
    /** Renovaciones próximas, ordenadas por fecha ascendente. */
    upcomingRenewals: z.array(UpcomingRenewalSchema),
    /** Registro de actividad, del evento más reciente al más antiguo. */
    recentActivity: z.array(ActivityItemSchema),
    /** Tendencia mensual (orden cronológico ascendente). */
    revenueTrend: z.array(RevenueTrendPointSchema),
  })
  .strict();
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
