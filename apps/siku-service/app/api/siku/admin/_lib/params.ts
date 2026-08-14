// Schemas Zod de los query/body params de la API admin. Separados de las routes para
// que los tests (apps/web/tests/unit/siku/admin-api.test.ts) los ejerciten sin montar
// Next. Los defaults y topes son deliberadamente conservadores: el panel es interno,
// pero un `limit` sin tope convertiría un click en un dump de la tabla entera.

import { z } from 'zod';

/** Coerción de query string → int con default (los searchParams siempre son strings). */
const intParam = (def: number, min: number, max: number) =>
  z.coerce.number().int().min(min).max(max).default(def);

export const UsageParamsSchema = z.object({
  days: intParam(30, 1, 90),
});

export const UsageUsersParamsSchema = z.object({
  days: intParam(7, 1, 90),
  limit: intParam(20, 1, 100),
});

export const TurnsParamsSchema = z.object({
  user_id: z.string().uuid().optional(),
  surface: z
    .enum(['session_generator', 'plan_mutator', 'monitoring_reader', 'daily_recommender'])
    .optional(),
  days: intParam(7, 1, 90),
  limit: intParam(50, 1, 200),
  offset: intParam(0, 0, 100_000),
});

export const FeedbackParamsSchema = z.object({
  weeks: intParam(8, 1, 52),
});

export const PatternsParamsSchema = z.object({
  status: z.enum(['candidate', 'active', 'retired']).optional(),
});

export const RetirePatternBodySchema = z.object({
  pattern_key: z.string().min(1).max(300),
  reason: z.string().min(5).max(500),
});

export const SettingsBodySchema = z.object({
  kill_switch: z.boolean(),
  /** El motivo queda en siku_admin_settings.updated_reason — auditable. */
  reason: z.string().min(5).max(500),
});

export const AgentConfigModelStepSchema = z.object({
  model: z.string().min(1),
  max_tokens: z.number().int().positive(),
});

export const AgentConfigBodySchema = z.object({
  llm_primary: z.string().min(1).optional(),
  llm_fallback_1: z.string().nullable().optional(),
  llm_fallback_2: z.string().nullable().optional(),
  llm_fallback_3: z.string().nullable().optional(),
  priority: z.enum(['low', 'normal', 'high', 'critical']),
  max_tokens_per_agent: z.number().int().positive().optional(),
  models_pipeline: z.array(AgentConfigModelStepSchema).optional(),
  reason: z.string().min(5).max(500),
});

/** Parsea searchParams contra un schema; error → mensaje plano para el 400. */
export function parseSearchParams<S extends z.ZodTypeAny>(
  schema: S,
  searchParams: URLSearchParams,
): { ok: true; data: z.output<S> } | { ok: false; message: string } {
  const raw: Record<string, string> = {};
  for (const [key, value] of searchParams) raw[key] = value;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      message: `Parámetro inválido: ${first?.path.join('.')} — ${first?.message}`,
    };
  }
  return { ok: true, data: parsed.data };
}
