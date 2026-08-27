// API contract — GET performance/summary
//
// Analítica de rendimiento (R016 Performance): KPIs por deporte, series temporales
// (volumen/carga semanal, Readiness Tridimensional, evolución por distancia), distribución por zonas,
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
//
// ── ENDURECIDO strict-by-default (CONTRACT_AUDIT §5/§6, patrón profile.contract.ts) ──
//   FRONTEND-FIRST: el mock/fixture ES la spec → strict-match. Todos los objetos llevan
//   `.strict()` (campos inesperados fallan ruidoso), casing único camelCase (D3), required
//   reales. Los pocos `.optional()` que quedan son shape genuino del fixture (no laxitud):
//     · KPI: unit/delta/trend/hint → algunos KPIs los omiten (ver fixture).
//     · BestEffort: bestPace/sessionId/delta → opcionales por naturaleza del dato.
//     · EvolutionPoint.isPr → marca solo los puntos que son PR.
//     · Achievement: unlockedAt (solo si unlocked) / progressPct (solo si bloqueado).
//   Findings al pie.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Sub-esquemas ────────────────────────────────────────────────────────────

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

const TrendSchema = z.enum(['up', 'down', 'flat']);

/** KPI individual de la banda superior (por deporte). */
export const PerformanceKpiSchema = z
  .object({
    label: z.string().min(1),
    value: z.string().min(1),
    unit: z.string().optional(),
    delta: z.number().optional(),
    trend: TrendSchema.optional(),
    hint: z.string().optional(),
  })
  .strict();
export type PerformanceKpi = z.infer<typeof PerformanceKpiSchema>;

/** Bucket semanal de la serie de volumen/carga (12 semanas). */
export const WeeklyBucketSchema = z
  .object({
    weekStartIso: isoDate,
    weekLabel: z.string().min(1),
    distanceKm: z.number(),
    durationMin: z.number(),
    sessions: z.number().int(),
    loadScore: z.number(),
    acwr: z.number(),
  })
  .strict();
export type WeeklyBucket = z.infer<typeof WeeklyBucketSchema>;

/** Porción de la distribución por zonas de intensidad. */
export const ZoneSliceSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    pct: z.number(),
    colorVar: z.string().min(1),
  })
  .strict();
export type ZoneSlice = z.infer<typeof ZoneSliceSchema>;

/** Punto de Readiness Multidimensional (Banister desacoplado, 3 Ejes). */
export const ReadinessPointSchema = z
  .object({
    date: isoDate,
    neuromuscular: z.number(),
    cardiovascular: z.number(),
    metabolic: z.number(),
  })
  .strict();
export type ReadinessPoint = z.infer<typeof ReadinessPointSchema>;

/** Punto de la serie de evolución por distancia. */
export const EvolutionPointSchema = z
  .object({
    date: isoDate,
    value: z.number(),
    isPr: z.boolean().optional(),
  })
  .strict();
export type EvolutionPoint = z.infer<typeof EvolutionPointSchema>;

/** Récord personal / mejor esfuerzo. */
export const BestEffortSchema = z
  .object({
    id: z.string().min(1),
    distance: z.string().min(1),
    bestTime: z.string().min(1),
    bestPace: z.string().optional(),
    date: isoDate,
    sessionId: z.string().optional(),
    source: z.enum(['activity', 'manual']),
    delta: z.number().optional(),
  })
  .strict();
export type BestEffort = z.infer<typeof BestEffortSchema>;

/** Métricas de adherencia y consistencia del período. */
export const AdherenceSchema = z
  .object({
    adherencePct: z.number(),
    consistencyPct: z.number(),
    plannedSessions: z.number().int(),
    completedSessions: z.number().int(),
    missedSessions: z.number().int(),
    daysActive: z.number().int(),
    daysTotal: z.number().int(),
  })
  .strict();
export type Adherence = z.infer<typeof AdherenceSchema>;

/** Objetivo del usuario. */
export const GoalSchema = z
  .object({
    id: z.string().min(1),
    type: z.enum([
      'volume',
      'sessions',
      'frequency',
      'intensity',
      'pace',
      'personalRecord',
      'eventCompletion',
    ]),
    sport: z.string().min(1),
    title: z.string().min(1),
    description: z.string(),
    targetValue: z.string().min(1),
    currentValue: z.string().min(1),
    progressPct: z.number(),
    deadline: isoDate,
    status: z.enum(['active', 'paused', 'finished', 'abandoned']),
    source: z.enum(['self', 'platform', 'coach']),
  })
  .strict();
export type Goal = z.infer<typeof GoalSchema>;

/** Logro / badge desbloqueable. */
export const AchievementSchema = z
  .object({
    id: z.string().min(1),
    category: z.enum(['onboarding', 'training', 'social', 'integration', 'competition']),
    title: z.string().min(1),
    description: z.string(),
    tier: z.enum(['unique', 'bronze', 'silver', 'gold', 'diamond']),
    unlocked: z.boolean(),
    unlockedAt: z.string().optional(),
    progressPct: z.number().optional(),
  })
  .strict();
export type Achievement = z.infer<typeof AchievementSchema>;

// ─── Respuesta agregada ──────────────────────────────────────────────────────

/**
 * Resumen de performance. Agrupa todo lo que la página R016 necesita para un
 * (deporte, período) dado. Las series por deporte se entregan ya filtradas al
 * `sport` solicitado; los objetivos y logros son cross-sport.
 */
export const PerformanceSummaryResponseSchema = z
  .object({
    sport: z.string().min(1),
    period: z.enum(['7d', '28d', '90d', '6m', '1y', 'all', 'custom']),
    kpis: z.array(PerformanceKpiSchema),
    weeklySeries: z.array(WeeklyBucketSchema),
    zoneDistribution: z.array(ZoneSliceSchema),
    readiness: z.array(ReadinessPointSchema),
    bestEfforts: z.array(BestEffortSchema),
    evolution: z.array(EvolutionPointSchema),
    adherence: AdherenceSchema,
    goals: z.array(GoalSchema),
    achievements: z.array(AchievementSchema),
    streakDays: z.number().int(),
    streakBest: z.number().int(),
  })
  .strict();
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

// ─── Mutations (Goals) ──────────────────────────────────────────────────────

export const CreateGoalRequestSchema = z.object({
  type: GoalSchema.shape.type,
  sport: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  targetValue: z.string().min(1),
  deadline: isoDate,
});
export type CreateGoalRequest = z.infer<typeof CreateGoalRequestSchema>;

export async function createGoal(data: CreateGoalRequest): Promise<void> {
  await apiClient.post('performance/goals', { json: data });
}

export const UpdateGoalRequestSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  targetValue: z.string().min(1).optional(),
  currentValue: z.string().min(1).optional(),
  status: GoalSchema.shape.status.optional(),
});
export type UpdateGoalRequest = z.infer<typeof UpdateGoalRequestSchema>;

export async function updateGoal(id: string, data: UpdateGoalRequest): Promise<void> {
  await apiClient.put(`performance/goals/${id}`, { json: data });
}

// ── Findings (endurecimiento strict, 2026-06-05) ───────────────────────────────
//  P1 · FRONTEND-FIRST: el backend (AppApi) NO expone `performance/summary`. El mock
//       MSW + fixture `mocks/fixtures/performance.json` SON la spec ejecutable que el
//       backend (Pedro) debe cumplir cuando implemente la ruta. Ver TV-699.
//  P2 · Todos los sub-esquemas pasan a `.strict()`: un campo extra en la respuesta del
//       backend real fallará ruidoso (no silencioso). Casing único camelCase (D3).
//  P3 · Los `.optional()` restantes reflejan el shape real del fixture (KPIs sin unit/
//       hint, best-efforts sin pace, achievements bloqueados con progressPct…), no
//       laxitud tolerada. El fixture ya valida contra este schema (test recomendado).
