// API contract: Admin dashboard metrics (R025.C01)
// Detalle: R025_BACKOFFICE_SPEC.md §4.1 + PRD §22.3.1.
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · No existe `GET backoffice/metrics/dashboard` en BackofficeApi real
//     (las métricas agregadas son backlog producto). → strict-match al mock
//     (buildDashboardFixture). Todo camelCase, prefix `backoffice/*` ya canónico.

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const AdminDashboardRangeSchema = z.enum(['7d', '30d', '90d', 'custom']);
export type AdminDashboardRange = z.infer<typeof AdminDashboardRangeSchema>;

export const AdminDashboardKpiSchema = z
  .object({
    /** Valor actual (numérico). Se formatea en UI según unit. */
    value: z.number(),
    /** % delta vs periodo anterior · negativo = bajada · null = sin baseline. */
    deltaPct: z.number().nullable(),
    /** Sparkline 30 puntos · siempre 30 elementos. */
    sparkline: z.array(z.number()).length(30),
  })
  .strict();
export type AdminDashboardKpi = z.infer<typeof AdminDashboardKpiSchema>;

export const AdminDashboardAlertSeveritySchema = z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
export type AdminDashboardAlertSeverity = z.infer<typeof AdminDashboardAlertSeveritySchema>;

export const AdminDashboardAlertSchema = z
  .object({
    id: z.string(),
    severity: AdminDashboardAlertSeveritySchema,
    title: z.string(),
    /** Segundos restantes para SLA · null = sin SLA. */
    countdownSeconds: z.number().int().nullable(),
    /** Drill-down path. */
    href: z.string(),
  })
  .strict();
export type AdminDashboardAlert = z.infer<typeof AdminDashboardAlertSchema>;

export const AdminDashboardTopAdvertiserSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    revenue30d: z.number(),
  })
  .strict();

export const AdminDashboardPipelineStageSchema = z
  .object({
    stage: z.string(),
    count: z.number().int().nonnegative(),
  })
  .strict();

export const AdminDashboardPayoutAgingSchema = z
  .object({
    bucket: z.enum(['<30d', '30-60d', '60-90d', '>90d']),
    amountEur: z.number(),
  })
  .strict();

export const AdminDashboardSystemHealthSchema = z
  .object({
    uptimePct: z.number().min(0).max(100),
    error5xxRate: z.number().min(0).max(1),
    latencyP95Ms: z.number().int().nonnegative(),
  })
  .strict();

export const AdminDashboardMetricsResponseSchema = z
  .object({
    range: z
      .object({
        from: z.string().datetime(),
        to: z.string().datetime(),
      })
      .strict(),
    kpis: z
      .object({
        mau: AdminDashboardKpiSchema,
        dau: AdminDashboardKpiSchema,
        mrr: AdminDashboardKpiSchema,
        churnMonthly: AdminDashboardKpiSchema,
        fillRate: AdminDashboardKpiSchema,
        reviewBacklog: AdminDashboardKpiSchema,
        timeToApproveMinutes: AdminDashboardKpiSchema,
        fraudRate: AdminDashboardKpiSchema,
      })
      .strict(),
    alerts: z.array(AdminDashboardAlertSchema),
    topAdvertisers: z.array(AdminDashboardTopAdvertiserSchema).max(10),
    partnerPipeline: z.array(AdminDashboardPipelineStageSchema),
    payoutAging: z.array(AdminDashboardPayoutAgingSchema),
    systemHealth: AdminDashboardSystemHealthSchema,
  })
  .strict();
export type AdminDashboardMetricsResponse = z.infer<typeof AdminDashboardMetricsResponseSchema>;

function buildEmptySparkline(): number[] {
  return Array.from({ length: 30 }, () => 0);
}

function buildUnavailableDashboardMetrics(
  _range: AdminDashboardRange,
): AdminDashboardMetricsResponse {
  const now = new Date().toISOString();
  return {
    range: {
      from: now,
      to: now,
    },
    kpis: {
      mau: { value: 0, deltaPct: null, sparkline: buildEmptySparkline() },
      dau: { value: 0, deltaPct: null, sparkline: buildEmptySparkline() },
      mrr: { value: 0, deltaPct: null, sparkline: buildEmptySparkline() },
      churnMonthly: {
        value: 0,
        deltaPct: null,
        sparkline: buildEmptySparkline(),
      },
      fillRate: { value: 0, deltaPct: null, sparkline: buildEmptySparkline() },
      reviewBacklog: {
        value: 0,
        deltaPct: null,
        sparkline: buildEmptySparkline(),
      },
      timeToApproveMinutes: {
        value: 0,
        deltaPct: null,
        sparkline: buildEmptySparkline(),
      },
      fraudRate: { value: 0, deltaPct: null, sparkline: buildEmptySparkline() },
    },
    alerts: [],
    topAdvertisers: [],
    partnerPipeline: [],
    payoutAging: [],
    systemHealth: {
      uptimePct: 0,
      error5xxRate: 0,
      latencyP95Ms: 0,
    },
  };
}

export async function fetchAdminDashboardMetrics(
  range: AdminDashboardRange = '30d',
): Promise<AdminDashboardMetricsResponse> {
  try {
    const response = await apiClient.get(`backoffice/metrics/dashboard?range=${range}`, {
      throwHttpErrors: false,
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error(`Dashboard metrics unauthorized (${response.status})`);
      }

      return buildUnavailableDashboardMetrics(range);
    }

    const payload = await response.json();
    return AdminDashboardMetricsResponseSchema.parse(payload);
  } catch (error) {
    // El dashboard es FE-FIRST: si el backend real todavía no lo expone,
    // degradamos a un payload vacío para no romper la sesión ni el panel.
    // Solo autorizaciones explícitas siguen subiendo como error real.
    if (error instanceof Error && error.message.startsWith('Dashboard metrics unauthorized')) {
      throw error;
    }
    return buildUnavailableDashboardMetrics(range);
  }
}
