// API contract — INFORMES del negocio del coach (series para charts).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-reports.handlers.ts
// + fixtures/business-reports.json) ES la spec y el response schema hace strict-match a él.
// Ruta prevista (prefijo /api/v1 lo añade apiClient): GET business/reports.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end. Importes monetarios en céntimos (entero).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Punto de la serie de ingresos por mes. */
export const RevenueByMonthPointSchema = z
  .object({
    /** Mes en formato ISO YYYY-MM. */
    month: z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM'),
    /** Importe del mes en céntimos (entero). */
    amountCents: z.number().int().min(0),
  })
  .strict();
export type RevenueByMonthPoint = z.infer<typeof RevenueByMonthPointSchema>;

/** Punto de la serie de crecimiento de clientes (total acumulado por mes). */
export const ClientGrowthPointSchema = z
  .object({
    /** Mes en formato ISO YYYY-MM. */
    month: z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM'),
    /** Total de clientes activos a cierre del mes. */
    totalClients: z.number().int().min(0),
  })
  .strict();
export type ClientGrowthPoint = z.infer<typeof ClientGrowthPointSchema>;

/** Fila del ranking de servicios por ingresos. */
export const TopServicePointSchema = z
  .object({
    /** Referencia al servicio (business/services). */
    serviceId: z.string().min(1),
    name: z.string().min(1),
    /** Ingresos atribuidos al servicio, en céntimos. */
    revenueCents: z.number().int().min(0),
  })
  .strict();
export type TopServicePoint = z.infer<typeof TopServicePointSchema>;

export const BusinessReportsSchema = z
  .object({
    revenueByMonth: z.array(RevenueByMonthPointSchema),
    clientGrowth: z.array(ClientGrowthPointSchema),
    topServices: z.array(TopServicePointSchema),
  })
  .strict();
export type BusinessReports = z.infer<typeof BusinessReportsSchema>;

/** GET business/reports → series agregadas para los charts de informes. */
export async function getBusinessReports(): Promise<BusinessReports> {
  const response = await apiClient.get('business/reports').json();
  return BusinessReportsSchema.parse(response);
}
