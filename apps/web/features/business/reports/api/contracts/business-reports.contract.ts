// API contract — INFORMES del negocio del coach.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-reports.handlers.ts)
// ES la spec y el response schema hace strict-match a él.
// Ruta prevista (el prefijo /api/v1 lo añade apiClient): GET business/reports.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTE CONTRATO SE REESCRIBIÓ ENTERO
// ─────────────────────────────────────────────────────────────────────────────
//
// La v1 tenía tres arrays sueltos —ingresos por mes, crecimiento de clientes y ranking de
// servicios— servidos desde un fixture propio escrito a mano. Dos problemas, y el segundo
// es el grave:
//
//  1. NO CONTESTABA NADA. Un informe existe para responder preguntas de gestión: cómo
//     evoluciona el ingreso, quién se va, qué servicio compensa, cuánto de lo que facturo
//     acaba entrando en el banco y qué va a pasar el mes que viene. Tres series sin
//     contexto no contestan ninguna.
//  2. MENTÍA. Al salir de un fixture propio, las cifras de Informes no tenían por qué
//     coincidir con las del Resumen, que se derivan de suscripciones y facturas. Dos
//     pantallas del mismo producto diciendo dos ingresos distintos no es un bug de
//     maquetación: es el producto mintiendo, y basta una vez para que el coach deje de
//     fiarse de las dos.
//
// De ahí la regla que ordena este shape: **INFORMES NO TIENE DATOS PROPIOS**. Todo lo que
// devuelve se DERIVA de las tres fuentes que ya existen —suscripciones, facturas y
// clientes— más la serie histórica que comparte con el Resumen. Si Informes y Resumen
// divergieran, sería porque el cálculo está mal, no porque un fixture se quedó viejo.
//
// Casing camelCase end-to-end. Importes monetarios en CÉNTIMOS ENTEROS + currency ISO-4217.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Mes ISO `YYYY-MM`. */
const MonthKey = z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM');
/** Fecha-hora ISO 8601 con offset (siempre UTC en las respuestas). */
const IsoDateTime = z.string().datetime({ offset: true });

/**
 * Un mes de la serie de ingresos, con el movimiento de cartera que lo explica.
 *
 * El ingreso y las altas/bajas viajan en el MISMO punto y no en dos series paralelas
 * porque siempre se leen juntos: un mes que baja se entiende mirando cuántos se fueron. En
 * arrays separados, alinearlos sería trabajo de la vista y bastaría un mes sin datos en uno
 * de los dos para descuadrar los índices.
 */
export const ReportsRevenuePointSchema = z
  .object({
    month: MonthKey,
    /** Facturación del mes en céntimos. */
    amountCents: z.number().int().min(0),
    /**
     * `true` si el mes NO ha cerrado todavía. La vista tiene que pintarlo distinto: un mes
     * a medias comparado con doce meses cerrados parece una caída y no lo es.
     */
    partial: z.boolean(),
    /** Altas del mes. */
    newClients: z.number().int().min(0),
    /** Bajas del mes. */
    churnedClients: z.number().int().min(0),
  })
  .strict();
export type ReportsRevenuePoint = z.infer<typeof ReportsRevenuePointSchema>;

/**
 * Previsión. NO es una extrapolación de la curva: es el ingreso recurrente ya contratado.
 *
 * Proyectar el mes que viene ajustando una recta a los doce anteriores da un número que
 * suena científico y no lo es —no sabe nada de quién tiene contratado qué—. El MRR sí: es
 * dinero que ya está pactado y que volverá salvo que alguien se dé de baja. Por eso la
 * previsión ES el MRR, y lo que se declara al lado es lo que puede tumbarla: el ingreso
 * cuyo medio de pago está roto y va a fallar el próximo cargo.
 */
export const ReportsForecastSchema = z
  .object({
    /** Ingreso recurrente mensual, normalizado a mes. La MISMA cifra que el Resumen. */
    mrrCents: z.number().int().min(0),
    /** Previsión para el mes siguiente, en céntimos. */
    nextMonthCents: z.number().int().min(0),
    /** Del recurrente, lo que está en riesgo por un medio de pago roto. */
    atRiskCents: z.number().int().min(0),
    /** Cuántas suscripciones vivas lo están. */
    atRiskSubscriptions: z.number().int().min(0),
  })
  .strict();
export type ReportsForecast = z.infer<typeof ReportsForecastSchema>;

/**
 * Facturado frente a cobrado. La pregunta que un autónomo hace y ningún panel contestaba:
 * emitir una factura no es cobrarla, y la diferencia entre las dos cifras es el dinero que
 * está fuera.
 *
 * `rectifiedCents` va aparte y NO cuenta como impago: una rectificativa es una factura
 * anulada, no una deuda. Meterla en el pendiente inflaría lo que parece que te deben.
 */
export const ReportsCollectionSchema = z
  .object({
    /** Emitido (sin borradores ni rectificadas): lo que se ha reclamado de verdad. */
    invoicedCents: z.number().int().min(0),
    /** De eso, lo cobrado. */
    collectedCents: z.number().int().min(0),
    /** Emitido y aún sin cobrar, dentro de plazo. */
    outstandingCents: z.number().int().min(0),
    /** Emitido, sin cobrar y fuera de plazo. */
    overdueCents: z.number().int().min(0),
    /** Importe rectificado (anulado). No es deuda. */
    rectifiedCents: z.number().int().min(0),
    /** Facturas vencidas (recuento). */
    overdueInvoices: z.number().int().min(0),
    /** Porcentaje entero de lo emitido que ya se ha cobrado. */
    collectedPct: z.number().int().min(0).max(100),
  })
  .strict()
  .superRefine((collection, ctx) => {
    // La identidad tiene que cerrar: lo emitido es lo cobrado + lo pendiente + lo vencido.
    // Sin esta comprobación, un backend podría servir cuatro cifras que no suman y la
    // pantalla las pintaría tan contenta.
    const sum = collection.collectedCents + collection.outstandingCents + collection.overdueCents;
    if (sum !== collection.invoicedCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['invoicedCents'],
        message: 'Lo emitido debe ser igual a cobrado + pendiente + vencido.',
      });
    }
  });
export type ReportsCollection = z.infer<typeof ReportsCollectionSchema>;

/**
 * Rentabilidad por servicio.
 *
 * El ranking de la v1 ordenaba por «ingresos atribuidos», un número que no se sabía de
 * dónde salía. Aquí la medida es el MRR que aporta cada servicio —normalizado a mes, la
 * misma definición de siempre— porque es lo único comparable entre un mensual de 90 € y un
 * anual de 960 €: sin normalizar, el anual parece diez veces mejor el mes que se cobra y
 * nulo los once restantes.
 */
export const ReportsServiceSchema = z
  .object({
    serviceId: z.string().min(1),
    name: z.string().min(1),
    /** Suscripciones vivas del servicio. */
    liveSubscriptions: z.number().int().min(0),
    /** Aportación al ingreso recurrente mensual, en céntimos. */
    mrrCents: z.number().int().min(0),
    /** Cuota sobre el MRR total, en porcentaje entero. */
    sharePct: z.number().int().min(0).max(100),
    /** Ingreso medio por cliente y mes en ese servicio, en céntimos. */
    avgTicketCents: z.number().int().min(0),
    /** `true` si el servicio ya no se vende (archivado) pero conserva clientes. */
    archived: z.boolean(),
  })
  .strict();
export type ReportsService = z.infer<typeof ReportsServiceSchema>;

/**
 * Retención mes a mes. `retentionPct` es el porcentaje de la cartera con la que se EMPEZÓ
 * el mes que seguía viva al acabarlo.
 *
 * Se prefiere esto a una tabla de cohortes porque una cohorte de este negocio son una o dos
 * personas: una rejilla de cohortes con celdas de «1 de 1» pinta un 100 % que no significa
 * nada. La retención mensual sobre la cartera entera sí tiene detrás gente suficiente para
 * que el número quiera decir algo.
 */
export const ReportsRetentionPointSchema = z
  .object({
    month: MonthKey,
    /** Clientes con los que empezó el mes. */
    startedWith: z.number().int().min(0),
    churned: z.number().int().min(0),
    /** Porcentaje entero retenido. 100 = no se fue nadie. */
    retentionPct: z.number().int().min(0).max(100),
  })
  .strict();
export type ReportsRetentionPoint = z.infer<typeof ReportsRetentionPointSchema>;

export const BusinessReportsSchema = z
  .object({
    currency: z.string().length(3),
    generatedAtUtc: IsoDateTime,
    /** Mes en curso (el `partial` de la serie). */
    month: MonthKey,
    /** Serie de ingreso + movimiento de cartera. La MISMA que la del Resumen. */
    revenue: z.array(ReportsRevenuePointSchema),
    /** Media mensual de los meses CERRADOS, en céntimos. */
    averageCents: z.number().int().min(0),
    /** Total facturado en el periodo, en céntimos. */
    totalCents: z.number().int().min(0),
    /** Variación del último mes cerrado frente al anterior, en % entero. null si no hay. */
    deltaPct: z.number().int().nullable(),
    forecast: ReportsForecastSchema,
    collection: ReportsCollectionSchema,
    services: z.array(ReportsServiceSchema),
    retention: z.array(ReportsRetentionPointSchema),
  })
  .strict();
export type BusinessReports = z.infer<typeof BusinessReportsSchema>;

/** GET business/reports → informe derivado de suscripciones + facturas + clientes. */
export async function getBusinessReports(): Promise<BusinessReports> {
  const response = await apiClient.get('business/reports').json();
  return BusinessReportsSchema.parse(response);
}
