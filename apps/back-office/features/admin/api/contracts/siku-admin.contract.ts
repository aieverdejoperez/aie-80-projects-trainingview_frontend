// API contract: SIKU admin — panel de administración del motor SIKU real.
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   El upstream NO es BackofficeApi: es apps/siku-service (`/api/siku/admin/*`,
//   auth service-to-service SIKU_ADMIN_SECRET). El browser NUNCA habla con
//   siku-service ni ve el secreto: llama same-origin al proxy BFF
//   `/bff-siku/api/siku/admin/*` (app/bff-siku/[...path]/route.ts), que gatea
//   con la sesión de operador (tv_admin_sid) y añade el Bearer server-side.
//   Por eso estas funciones usan fetch relativo, NO apiClient (que prefija
//   NEXT_PUBLIC_API_BASE_URL → BackofficeApi).
//
//   Shapes espejo de los endpoints admin de siku-service (contrato acordado
//   2026-07-07). Strict-by-default; snake_case como el upstream (Postgres).

import { getAccessToken, refreshSession } from '@shared/auth';
import { z } from 'zod';

const BFF_SIKU_BASE = '/bff-siku/api/siku/admin';

// ─── Errores tipados del panel ──────────────────────────────────────────────

/** El panel distingue "admin no habilitado" (501) del resto de fallos. */
export class SikuAdminDisabledError extends Error {
  constructor() {
    super('SIKU admin no habilitado (falta SIKU_ADMIN_SECRET en siku-service)');
    this.name = 'SikuAdminDisabledError';
  }
}

export class SikuAdminNoDatabaseError extends Error {
  constructor() {
    super('siku-service sin base de datos configurada (SIKU_DATABASE_URL)');
    this.name = 'SikuAdminNoDatabaseError';
  }
}

// El proxy /bff-siku valida el access token del operador contra /backoffice/me (el
// gate por cookie era falsificable). El token vive EN MEMORIA del cliente (anti-XSS),
// así que lo adjuntamos en Authorization; si falta (hard refresh) se intenta refrescar,
// y ante un 401 se reintenta UNA vez tras refrescar — igual que el handshake de apiClient.
async function doSikuAdminFetch(path: string, token: string | null, init?: RequestInit) {
  return fetch(`${BFF_SIKU_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
}

async function sikuAdminFetch(path: string, init?: RequestInit): Promise<unknown> {
  let token = getAccessToken();
  if (!token) {
    await refreshSession().catch(() => undefined);
    token = getAccessToken();
  }

  let response = await doSikuAdminFetch(path, token, init);
  if (response.status === 401) {
    const refreshed = await refreshSession().catch(() => false);
    if (refreshed) response = await doSikuAdminFetch(path, getAccessToken(), init);
  }

  if (response.status === 501) throw new SikuAdminDisabledError();
  if (response.status === 503) throw new SikuAdminNoDatabaseError();
  if (!response.ok) {
    throw new Error(`SIKU admin: HTTP ${response.status} en ${path}`);
  }
  return response.json();
}

// ─── Overview ───────────────────────────────────────────────────────────────

export const SikuAdminOverviewSchema = z
  .object({
    today: z
      .object({
        turns: z.number().int().nonnegative(),
        input_tokens: z.number().int().nonnegative(),
        output_tokens: z.number().int().nonnegative(),
        cache_hits: z.number().int().nonnegative(),
        active_users: z.number().int().nonnegative(),
      })
      .strict(),
    budgets: z
      .object({
        per_user_limit: z.number().int().nonnegative(),
        global_limit: z.number().int().nonnegative().nullable(),
        global_spent_today: z.number().int().nonnegative(),
      })
      .strict(),
    kill_switch: z.boolean(),
    patterns: z
      .object({
        active: z.number().int().nonnegative(),
        candidate: z.number().int().nonnegative(),
        retired: z.number().int().nonnegative(),
      })
      .strict(),
    memory: z
      .object({
        enabled: z.boolean(),
        athletes: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict();
export type SikuAdminOverview = z.infer<typeof SikuAdminOverviewSchema>;

export async function fetchSikuAdminOverview(): Promise<SikuAdminOverview> {
  return SikuAdminOverviewSchema.parse(await sikuAdminFetch('/overview'));
}

// ─── Uso ────────────────────────────────────────────────────────────────────

export const SikuAdminUsageDaySchema = z
  .object({
    day: z.string(),
    input_tokens: z.number().int().nonnegative(),
    output_tokens: z.number().int().nonnegative(),
    turns: z.number().int().nonnegative(),
    cache_hits: z.number().int().nonnegative(),
    models: z.array(
      z
        .object({
          model: z.string(),
          output_tokens: z.number().int().nonnegative(),
        })
        .strict(),
    ),
  })
  .strict();
export type SikuAdminUsageDay = z.infer<typeof SikuAdminUsageDaySchema>;

const SikuAdminUsageResponseSchema = z.object({ days: z.array(SikuAdminUsageDaySchema) }).strict();

export async function fetchSikuAdminUsage(days = 30): Promise<SikuAdminUsageDay[]> {
  const parsed = SikuAdminUsageResponseSchema.parse(await sikuAdminFetch(`/usage?days=${days}`));
  return parsed.days;
}

export const SikuAdminUserUsageSchema = z
  .object({
    user_id: z.string(),
    input_tokens: z.number().int().nonnegative(),
    output_tokens: z.number().int().nonnegative(),
    turns: z.number().int().nonnegative(),
    cache_hits: z.number().int().nonnegative(),
  })
  .strict();
export type SikuAdminUserUsage = z.infer<typeof SikuAdminUserUsageSchema>;

const SikuAdminUserUsageResponseSchema = z
  .object({ users: z.array(SikuAdminUserUsageSchema) })
  .strict();

export async function fetchSikuAdminUserUsage(days = 7, limit = 20): Promise<SikuAdminUserUsage[]> {
  const parsed = SikuAdminUserUsageResponseSchema.parse(
    await sikuAdminFetch(`/usage/users?days=${days}&limit=${limit}`),
  );
  return parsed.users;
}

// ─── Conversaciones (turnos) ────────────────────────────────────────────────

export const SikuAdminTurnListItemSchema = z
  .object({
    id: z.string(),
    user_id: z.string(),
    surface: z.string(),
    request_kind: z.string(),
    tier: z.string(),
    model: z.string(),
    escalated: z.boolean(),
    validator_errors: z.number().int().nonnegative(),
    validator_warnings: z.number().int().nonnegative(),
    input_tokens: z.number().int().nonnegative(),
    output_tokens: z.number().int().nonnegative(),
    latency_ms: z.number().int().nonnegative(),
    sport: z.string().nullable(),
    pattern_key: z.string().nullable(),
    created_at: z.string(),
  })
  .strict();
export type SikuAdminTurnListItem = z.infer<typeof SikuAdminTurnListItemSchema>;

const SikuAdminTurnsResponseSchema = z
  .object({
    total: z.number().int().nonnegative(),
    items: z.array(SikuAdminTurnListItemSchema),
  })
  .strict();
export type SikuAdminTurnsResponse = z.infer<typeof SikuAdminTurnsResponseSchema>;

export interface SikuAdminTurnFilters {
  user_id?: string;
  surface?: string;
  days?: number;
  limit?: number;
  offset?: number;
}

export async function fetchSikuAdminTurns(
  filters: SikuAdminTurnFilters = {},
): Promise<SikuAdminTurnsResponse> {
  const params = new URLSearchParams();
  if (filters.user_id) params.set('user_id', filters.user_id);
  if (filters.surface) params.set('surface', filters.surface);
  params.set('days', String(filters.days ?? 7));
  params.set('limit', String(filters.limit ?? 50));
  params.set('offset', String(filters.offset ?? 0));
  return SikuAdminTurnsResponseSchema.parse(await sikuAdminFetch(`/turns?${params.toString()}`));
}

export const SikuAdminTurnFeedbackSchema = z
  .object({
    kind: z.string(),
    rating: z.number().int().nullable(),
    edit_diff: z.unknown().nullable(),
    created_at: z.string(),
  })
  .strict();

export const SikuAdminTurnDetailSchema = SikuAdminTurnListItemSchema.extend({
  /** Texto libre del usuario — dato sensible, mostrar solo bajo acción explícita. */
  raw_request: z.string().nullable(),
  output_blocks: z.unknown().nullable(),
  tool_calls: z.unknown().nullable(),
  kb_version: z.string().nullable(),
  prompt_hash: z.string().nullable(),
  context_bucket: z.string().nullable(),
  feedback: z.array(SikuAdminTurnFeedbackSchema),
}).strict();
export type SikuAdminTurnDetail = z.infer<typeof SikuAdminTurnDetailSchema>;

export async function fetchSikuAdminTurnDetail(id: string): Promise<SikuAdminTurnDetail> {
  return SikuAdminTurnDetailSchema.parse(await sikuAdminFetch(`/turns/${encodeURIComponent(id)}`));
}

// ─── Feedback agregado ──────────────────────────────────────────────────────

export const SikuAdminFeedbackRowSchema = z
  .object({
    week: z.string(),
    surface: z.string(),
    kind: z.string(),
    count: z.number().int().nonnegative(),
  })
  .strict();
export type SikuAdminFeedbackRow = z.infer<typeof SikuAdminFeedbackRowSchema>;

const SikuAdminFeedbackResponseSchema = z
  .object({ rows: z.array(SikuAdminFeedbackRowSchema) })
  .strict();

export async function fetchSikuAdminFeedback(weeks = 8): Promise<SikuAdminFeedbackRow[]> {
  const parsed = SikuAdminFeedbackResponseSchema.parse(
    await sikuAdminFetch(`/feedback?weeks=${weeks}`),
  );
  return parsed.rows;
}

// ─── Pattern cache ──────────────────────────────────────────────────────────

export const SikuAdminPatternSchema = z
  .object({
    pattern_key: z.string(),
    sport: z.string(),
    request_kind: z.string(),
    context_bucket: z.string(),
    status: z.enum(['candidate', 'active', 'retired']),
    distinct_accepting_users: z.number().int().nonnegative(),
    hit_count: z.number().int().nonnegative(),
    post_serve_accepts: z.number().int().nonnegative(),
    post_serve_rejects: z.number().int().nonnegative(),
    promoted_at: z.string().nullable(),
    updated_at: z.string(),
    notation_preview: z.string().nullable(),
  })
  .strict();
export type SikuAdminPattern = z.infer<typeof SikuAdminPatternSchema>;

export const SikuAdminHitRateWeekSchema = z
  .object({
    week: z.string(),
    cache_hits: z.number().int().nonnegative(),
    llm_generates: z.number().int().nonnegative(),
    hit_rate: z.number().min(0).max(1),
  })
  .strict();
export type SikuAdminHitRateWeek = z.infer<typeof SikuAdminHitRateWeekSchema>;

const SikuAdminPatternsResponseSchema = z
  .object({
    patterns: z.array(SikuAdminPatternSchema),
    hit_rate_weekly: z.array(SikuAdminHitRateWeekSchema),
    /** Umbrales de promoción vigentes (D4) — claves dinámicas por env. */
    config: z.record(z.string(), z.union([z.number(), z.boolean(), z.string()])),
  })
  .strict();
export type SikuAdminPatternsResponse = z.infer<typeof SikuAdminPatternsResponseSchema>;

export async function fetchSikuAdminPatterns(status?: string): Promise<SikuAdminPatternsResponse> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return SikuAdminPatternsResponseSchema.parse(await sikuAdminFetch(`/patterns${qs}`));
}

export async function retireSikuAdminPattern(patternKey: string, reason: string): Promise<void> {
  const parsed = z
    .object({ retired: z.boolean() })
    .strict()
    .parse(
      await sikuAdminFetch('/patterns/retire', {
        method: 'POST',
        body: JSON.stringify({ pattern_key: patternKey, reason }),
      }),
    );
  if (!parsed.retired) throw new Error('El patrón no se pudo retirar');
}

// ─── Memoria por atleta ─────────────────────────────────────────────────────

export const SikuAdminMemoryAthleteSchema = z
  .object({
    user_id: z.string(),
    consent_at: z.string().nullable(),
    updated_at: z.string(),
    fact_count: z.number().int().nonnegative(),
  })
  .strict();
export type SikuAdminMemoryAthlete = z.infer<typeof SikuAdminMemoryAthleteSchema>;

const SikuAdminMemoryResponseSchema = z
  .object({
    enabled: z.boolean(),
    athletes: z.array(SikuAdminMemoryAthleteSchema),
  })
  .strict();
export type SikuAdminMemoryResponse = z.infer<typeof SikuAdminMemoryResponseSchema>;

export async function fetchSikuAdminMemory(): Promise<SikuAdminMemoryResponse> {
  return SikuAdminMemoryResponseSchema.parse(await sikuAdminFetch('/memory'));
}

export async function deleteSikuAdminMemory(userId: string): Promise<void> {
  const parsed = z
    .object({ deleted: z.boolean() })
    .strict()
    .parse(
      await sikuAdminFetch(`/memory/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      }),
    );
  if (!parsed.deleted) throw new Error('La memoria no se pudo borrar');
}

// ─── Settings (kill switch) ─────────────────────────────────────────────────

export const SikuAdminSettingsSchema = z
  .object({
    kill_switch: z.boolean(),
    updated_at: z.string().nullable(),
    updated_reason: z.string().nullable(),
  })
  .strict();
export type SikuAdminSettings = z.infer<typeof SikuAdminSettingsSchema>;

export async function fetchSikuAdminSettings(): Promise<SikuAdminSettings> {
  return SikuAdminSettingsSchema.parse(await sikuAdminFetch('/settings'));
}

export async function updateSikuAdminSettings(
  killSwitch: boolean,
  reason: string,
): Promise<SikuAdminSettings> {
  return SikuAdminSettingsSchema.parse(
    await sikuAdminFetch('/settings', {
      method: 'PUT',
      body: JSON.stringify({ kill_switch: killSwitch, reason }),
    }),
  );
}

export const SikuModelStepSchema = z
  .object({
    model: z.string().min(1),
    max_tokens: z.number().int().positive(),
  })
  .strict();
export type SikuModelStep = z.infer<typeof SikuModelStepSchema>;

export const SikuAdminAgentConfigSchema = z
  .object({
    config: z
      .object({
        llm_primary: z.string().optional(),
        llm_fallback_1: z.string().nullable().optional(),
        llm_fallback_2: z.string().nullable().optional(),
        llm_fallback_3: z.string().nullable().optional(),
        priority: z.enum(['low', 'normal', 'high', 'critical']),
        max_tokens_per_agent: z.number().int().positive().optional(),
        models_pipeline: z.array(SikuModelStepSchema).optional(),
      })
      .nullable(),
    updated_at: z.string().nullable(),
    updated_reason: z.string().nullable(),
  })
  .strict();
export type SikuAdminAgentConfig = z.infer<typeof SikuAdminAgentConfigSchema>;

export async function fetchSikuAdminAgentConfig(): Promise<SikuAdminAgentConfig> {
  return SikuAdminAgentConfigSchema.parse(await sikuAdminFetch('/agent-config'));
}

export async function updateSikuAdminAgentConfig(
  config: NonNullable<SikuAdminAgentConfig['config']>,
  reason: string,
): Promise<SikuAdminAgentConfig> {
  return SikuAdminAgentConfigSchema.parse(
    await sikuAdminFetch('/agent-config', {
      method: 'PUT',
      body: JSON.stringify({ config, reason }),
    }),
  );
}

// ─── Profiles (Acciones / Chat Types) ───────────────────────────────────────

export const SikuAdminProfileSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    system_prompt: z.string(),
    enabled_skills: z.array(z.string()),
    llm_config: z
      .object({
        model: z.string(),
        max_tokens: z.number().int().positive().nullable(),
        temperature: z.number().min(0).max(2).nullable().optional(),
      })
      .nullable()
      .optional(),
  })
  .strict();
export type SikuAdminProfile = z.infer<typeof SikuAdminProfileSchema>;

export async function fetchSikuAdminProfiles(): Promise<SikuAdminProfile[]> {
  const parsed = z.array(SikuAdminProfileSchema).parse(await sikuAdminFetch('/profiles'));
  return parsed;
}

export async function updateSikuAdminProfile(profile: SikuAdminProfile): Promise<SikuAdminProfile> {
  return SikuAdminProfileSchema.parse(
    await sikuAdminFetch('/profiles', {
      method: 'POST',
      body: JSON.stringify(profile),
    }),
  );
}

export async function deleteSikuAdminProfile(id: string): Promise<void> {
  const parsed = z
    .object({ deleted: z.boolean() })
    .strict()
    .parse(
      await sikuAdminFetch(`/profiles/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    );
  if (!parsed.deleted) throw new Error('El perfil no se pudo borrar');
}
