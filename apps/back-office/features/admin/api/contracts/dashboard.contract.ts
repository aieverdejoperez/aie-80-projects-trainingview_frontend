// API contract: Admin dashboard metrics (R025.C01)
// Detalle: R025_BACKOFFICE_SPEC.md §4.1 + PRD §22.3.1.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const AdminDashboardRangeSchema = z.enum(['7d', '30d', '90d', 'custom']);
export type AdminDashboardRange = z.infer<typeof AdminDashboardRangeSchema>;

export const AdminDashboardKpiSchema = z.object({
  /** Valor actual (numérico). Se formatea en UI según unit. */
  value: z.number(),
  /** % delta vs periodo anterior · negativo = bajada · null = sin baseline. */
  deltaPct: z.number().nullable(),
  /** Sparkline 30 puntos · siempre 30 elementos. */
  sparkline: z.array(z.number()).length(30),
});
export type AdminDashboardKpi = z.infer<typeof AdminDashboardKpiSchema>;

export const AdminDashboardAlertSeveritySchema = z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
export type AdminDashboardAlertSeverity = z.infer<typeof AdminDashboardAlertSeveritySchema>;

export const AdminDashboardAlertSchema = z.object({
  id: z.string(),
  severity: AdminDashboardAlertSeveritySchema,
  title: z.string(),
  /** Segundos restantes para SLA · null = sin SLA. */
  countdownSeconds: z.number().int().nullable(),
  /** Drill-down path. */
  href: z.string(),
});
export type AdminDashboardAlert = z.infer<typeof AdminDashboardAlertSchema>;

export const AdminDashboardTopAdvertiserSchema = z.object({
  id: z.string(),
  name: z.string(),
  revenue30d: z.number(),
});

export const AdminDashboardPipelineStageSchema = z.object({
  stage: z.string(),
  count: z.number().int().nonnegative(),
});

export const AdminDashboardPayoutAgingSchema = z.object({
  bucket: z.enum(['<30d', '30-60d', '60-90d', '>90d']),
  amountEur: z.number(),
});

export const AdminDashboardSystemHealthSchema = z.object({
  uptimePct: z.number().min(0).max(100),
  error5xxRate: z.number().min(0).max(1),
  latencyP95Ms: z.number().int().nonnegative(),
});

export const AdminDashboardMetricsResponseSchema = z.object({
  range: z.object({
    from: z.string().datetime(),
    to: z.string().datetime(),
  }),
  kpis: z.object({
    mau: AdminDashboardKpiSchema,
    dau: AdminDashboardKpiSchema,
    mrr: AdminDashboardKpiSchema,
    churnMonthly: AdminDashboardKpiSchema,
    fillRate: AdminDashboardKpiSchema,
    reviewBacklog: AdminDashboardKpiSchema,
    timeToApproveMinutes: AdminDashboardKpiSchema,
    fraudRate: AdminDashboardKpiSchema,
  }),
  alerts: z.array(AdminDashboardAlertSchema),
  topAdvertisers: z.array(AdminDashboardTopAdvertiserSchema).max(10),
  partnerPipeline: z.array(AdminDashboardPipelineStageSchema),
  payoutAging: z.array(AdminDashboardPayoutAgingSchema),
  systemHealth: AdminDashboardSystemHealthSchema,
});
export type AdminDashboardMetricsResponse = z.infer<typeof AdminDashboardMetricsResponseSchema>;

export async function fetchAdminDashboardMetrics(
  range: AdminDashboardRange = '30d',
): Promise<AdminDashboardMetricsResponse> {
  const response = await apiClient.get(`backoffice/metrics/dashboard?range=${range}`, {
    throwHttpErrors: false,
  });

  if (!response.ok) {
    throw new Error(`Dashboard metrics unavailable (${response.status})`);
  }

  const payload = await response.json();
  return AdminDashboardMetricsResponseSchema.parse(payload);
}
