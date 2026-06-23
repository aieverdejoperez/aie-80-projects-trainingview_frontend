// API contract — GET business/dashboard
// Resumen ejecutivo del negocio del coach: KPIs + serie de tendencia de ingresos.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-dashboard.handlers.ts
// + fixtures/business-dashboard.json) ES la spec y el response schema hace strict-match a él.
// Ruta prevista (prefijo /api/v1 lo añade apiClient): GET business/dashboard.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end. Importes monetarios en *Cents (entero) + currency ISO-4217.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Punto de la serie de tendencia de ingresos (un mes). */
export const RevenueTrendPointSchema = z
  .object({
    /** Mes en formato ISO YYYY-MM. */
    month: z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM'),
    /** Importe del mes en céntimos (entero). */
    amountCents: z.number().int().min(0),
  })
  .strict();
export type RevenueTrendPoint = z.infer<typeof RevenueTrendPointSchema>;

export const BusinessDashboardSchema = z
  .object({
    /** Clientes con estado activo. */
    activeClients: z.number().int().min(0),
    /** Ingresos del mes en curso, en céntimos. */
    monthlyRevenueCents: z.number().int().min(0),
    /** Moneda ISO-4217 (p.ej. "EUR"). */
    currency: z.string().length(3),
    /** Facturas emitidas pendientes de cobro. */
    pendingInvoices: z.number().int().min(0),
    /** Sesiones programadas en la semana en curso. */
    sessionsThisWeek: z.number().int().min(0),
    /** Tendencia de ingresos por mes (orden cronológico ascendente). */
    revenueTrend: z.array(RevenueTrendPointSchema),
  })
  .strict();
export type BusinessDashboard = z.infer<typeof BusinessDashboardSchema>;

/** GET business/dashboard — KPIs + tendencia de ingresos del negocio del coach. */
export async function getBusinessDashboard(): Promise<BusinessDashboard> {
  const response = await apiClient.get('business/dashboard').json();
  return BusinessDashboardSchema.parse(response);
}
