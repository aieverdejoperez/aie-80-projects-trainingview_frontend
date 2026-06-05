// API contract — GET performance/summary
//
// Analítica de rendimiento (R016 Performance): KPIs por deporte, series temporales
// (volumen/carga semanal, PMC, evolución por distancia), distribución por zonas,
// adherencia, récords personales, objetivos y logros del usuario.
//
// ⚠️ FRONTEND-FIRST (gap backend): AppApi NO expone todavía ningún endpoint de
// performance. Este contrato + su mock MSW son la SPEC EJECUTABLE que el backend
// (Pedro) debe implementar contra la ruta `GET /api/v1/performance/summary`. Hasta
// entonces, la respuesta la sirve MSW desde el fixture local. Cuando el backend
// implemente la ruta, basta flip de NEXT_PUBLIC_MOCK_API=false.
//
// Origen de la shape: derivada de `lib/data/performance-mocks.ts` (datos sintéticos
// que la UI `components/performance/performance-page.tsx` consume hoy). Aquí se
// resume la ESTRUCTURA en Zod; los campos snake_case del mock local
// (distance_km, duration_min) se normalizan a camelCase para el transporte.
//
// Casing: camelCase. El host .NET serializa camelCase por defecto.
//
// Estado: contrato + mock listos (spec ejecutable). La UI sigue consumiendo el
// mock local `performance-mocks.ts`; su migración a este contrato es trabajo aparte.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Sub-esquemas ────────────────────────────────────────────────────────────

const TrendSchema = z.enum(['up', 'down', 'flat']);

/** KPI individual de la banda superior (por deporte). */
export const PerformanceKpiSchema = z.object({
  label: z.string(),
  value: z.string(),
  unit: z.string().optional(),
  delta: z.number().optional(),
  trend: TrendSchema.optional(),
  hint: z.string().optional(),
});
export type PerformanceKpi = z.infer<typeof PerformanceKpiSchema>;

/** Bucket semanal de la serie de volumen/carga (12 semanas). */
export const WeeklyBucketSchema = z.object({
  weekStartIso: z.string(), // YYYY-MM-DD
  weekLabel: z.string(),
  distanceKm: z.number(),
  durationMin: z.number(),
  sessions: z.number().int(),
  loadScore: z.number(),
  acwr: z.number(),
});
export type WeeklyBucket = z.infer<typeof WeeklyBucketSchema>;

/** Porción de la distribución por zonas de intensidad. */
export const ZoneSliceSchema = z.object({
  id: z.string(),
  label: z.string(),
  pct: z.number(),
  colorVar: z.string(),
});
export type ZoneSlice = z.infer<typeof ZoneSliceSchema>;

/** Punto del Performance Management Chart (CTL/ATL/TSB). */
export const PmcPointSchema = z.object({
  date: z.string(), // YYYY-MM-DD
  ctl: z.number(),
  atl: z.number(),
  tsb: z.number(),
});
export type PmcPoint = z.infer<typeof PmcPointSchema>;

/** Punto de la serie de evolución por distancia. */
export const EvolutionPointSchema = z.object({
  date: z.string(), // YYYY-MM-DD
  value: z.number(),
  isPr: z.boolean().optional(),
});
export type EvolutionPoint = z.infer<typeof EvolutionPointSchema>;

/** Récord personal / mejor esfuerzo. */
export const BestEffortSchema = z.object({
  id: z.string(),
  distance: z.string(),
  bestTime: z.string(),
  bestPace: z.string().optional(),
  date: z.string(), // YYYY-MM-DD
  sessionId: z.string().optional(),
  source: z.enum(['activity', 'manual']),
  delta: z.number().optional(),
});
export type BestEffort = z.infer<typeof BestEffortSchema>;

/** Métricas de adherencia y consistencia del período. */
export const AdherenceSchema = z.object({
  adherencePct: z.number(),
  consistencyPct: z.number(),
  plannedSessions: z.number().int(),
  completedSessions: z.number().int(),
  missedSessions: z.number().int(),
  daysActive: z.number().int(),
  daysTotal: z.number().int(),
});
export type Adherence = z.infer<typeof AdherenceSchema>;

/** Objetivo del usuario. */
export const GoalSchema = z.object({
  id: z.string(),
  type: z.enum([
    'volume',
    'sessions',
    'frequency',
    'intensity',
    'pace',
    'personalRecord',
    'eventCompletion',
  ]),
  sport: z.string(),
  title: z.string(),
  description: z.string(),
  targetValue: z.string(),
  currentValue: z.string(),
  progressPct: z.number(),
  deadline: z.string(), // YYYY-MM-DD
  status: z.enum(['active', 'paused', 'completed', 'abandoned']),
  source: z.enum(['self', 'platform', 'coach']),
});
export type Goal = z.infer<typeof GoalSchema>;

/** Logro / badge desbloqueable. */
export const AchievementSchema = z.object({
  id: z.string(),
  category: z.enum(['onboarding', 'training', 'social', 'integration', 'competition']),
  title: z.string(),
  description: z.string(),
  tier: z.enum(['unique', 'bronze', 'silver', 'gold', 'diamond']),
  unlocked: z.boolean(),
  unlockedAt: z.string().optional(),
  progressPct: z.number().optional(),
});
export type Achievement = z.infer<typeof AchievementSchema>;

// ─── Respuesta agregada ──────────────────────────────────────────────────────

/**
 * Resumen de performance. Agrupa todo lo que la página R016 necesita para un
 * (deporte, período) dado. Las series por deporte se entregan ya filtradas al
 * `sport` solicitado; los objetivos y logros son cross-sport.
 */
export const PerformanceSummaryResponseSchema = z.object({
  sport: z.string(),
  period: z.enum(['7d', '28d', '90d', '6m', '1y', 'all', 'custom']),
  kpis: z.array(PerformanceKpiSchema),
  weeklySeries: z.array(WeeklyBucketSchema),
  zoneDistribution: z.array(ZoneSliceSchema),
  pmc: z.array(PmcPointSchema),
  bestEfforts: z.array(BestEffortSchema),
  evolution: z.array(EvolutionPointSchema),
  adherence: AdherenceSchema,
  goals: z.array(GoalSchema),
  achievements: z.array(AchievementSchema),
  streakDays: z.number().int(),
  streakBest: z.number().int(),
});
export type PerformanceSummaryResponse = z.infer<typeof PerformanceSummaryResponseSchema>;

export interface PerformanceRequest {
  /** Slug de deporte (p.ej. "running"). Opcional → backend usa el principal. */
  sport?: string;
  /** Ventana temporal. Opcional → backend usa "28d" por defecto. */
  period?: PerformanceSummaryResponse['period'];
}

export async function getPerformance(
  params?: PerformanceRequest,
): Promise<PerformanceSummaryResponse> {
  const searchParams: Record<string, string> = {};
  if (params?.sport) searchParams.sport = params.sport;
  if (params?.period) searchParams.period = params.period;

  const response = await apiClient.get('performance/summary', { searchParams }).json();
  return PerformanceSummaryResponseSchema.parse(response);
}
