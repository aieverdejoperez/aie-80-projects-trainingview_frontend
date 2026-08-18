// Fixtures MSW del panel SIKU admin — espejo de los endpoints admin de siku-service.
//
// Datos coherentes con el motor REAL: modelos claude-sonnet-5 (T2) /
// claude-haiku-4-5-20251001 (T1) / 'pattern-cache' (turno servido sin LLM),
// surfaces session_generator · daily_recommender · plan_mutator · monitoring_reader,
// budgets §11 (per-user 500K default, global OFF→null), pattern cache F3/F5 con
// umbrales D4. Fechas relativas a "hoy" para que el bloque Resumen nunca esté vacío.

import type {
  SikuAdminFeedbackRow,
  SikuAdminHitRateWeek,
  SikuAdminMemoryAthlete,
  SikuAdminPattern,
  SikuAdminTurnDetail,
  SikuAdminUsageDay,
  SikuAdminUserUsage,
} from '../contracts/siku-admin.contract';

const DAY_MS = 86_400_000;

function isoDay(offsetDays: number): string {
  return new Date(Date.now() - offsetDays * DAY_MS).toISOString().slice(0, 10);
}
function isoAt(offsetDays: number, hour: number): string {
  const d = new Date(Date.now() - offsetDays * DAY_MS);
  d.setUTCHours(hour, 12, 33, 0);
  return d.toISOString();
}

export const MOCK_SIKU_USER_A = '00000003-0000-4000-8000-000000000001';
export const MOCK_SIKU_USER_B = '00000003-0000-4000-8000-000000000002';
export const MOCK_SIKU_USER_C = '00000003-0000-4000-8000-000000000003';

// ─── Settings (kill switch) — estado MUTABLE para probar el toggle en mock ───

export const mockSikuSettingsState = {
  kill_switch: false,
  updated_at: null as string | null,
  updated_reason: null as string | null,
};

export const mockSikuAgentConfigState = {
  config: null as {
    llm_primary?: string;
    llm_fallback_1?: string | null;
    llm_fallback_2?: string | null;
    llm_fallback_3?: string | null;
    priority: 'low' | 'normal' | 'high' | 'critical';
    max_tokens_per_agent?: number;
    models_pipeline?: Array<{ model: string; max_tokens: number }>;
  } | null,
  updated_at: null as string | null,
  updated_reason: null as string | null,
};

// ─── Usage por día (14 días con actividad creciente) ────────────────────────

export const MOCK_SIKU_USAGE_DAYS: SikuAdminUsageDay[] = Array.from({ length: 14 }, (_, i) => {
  const offset = 13 - i;
  const turns = 6 + i * 2;
  const cacheHits = Math.floor(turns / 4);
  const outputTokens = (turns - cacheHits) * 1850;
  return {
    day: isoDay(offset),
    input_tokens: (turns - cacheHits) * 3200,
    output_tokens: outputTokens,
    turns,
    cache_hits: cacheHits,
    models: [
      {
        model: 'claude-sonnet-5',
        output_tokens: Math.floor(outputTokens * 0.7),
      },
      {
        model: 'claude-haiku-4-5-20251001',
        output_tokens: Math.ceil(outputTokens * 0.3),
      },
      { model: 'pattern-cache', output_tokens: 0 },
    ],
  };
});

export const MOCK_SIKU_USER_USAGE: SikuAdminUserUsage[] = [
  {
    user_id: MOCK_SIKU_USER_A,
    input_tokens: 48_200,
    output_tokens: 27_450,
    turns: 18,
    cache_hits: 5,
  },
  {
    user_id: MOCK_SIKU_USER_B,
    input_tokens: 21_900,
    output_tokens: 12_100,
    turns: 9,
    cache_hits: 2,
  },
  {
    user_id: MOCK_SIKU_USER_C,
    input_tokens: 6_400,
    output_tokens: 3_800,
    turns: 4,
    cache_hits: 3,
  },
];

// ─── Turnos (detalle completo; la lista se deriva podando campos) ───────────

export const MOCK_SIKU_TURN_DETAILS: SikuAdminTurnDetail[] = [
  {
    id: 'a1b2c3d4-0001-4000-8000-000000000001',
    user_id: MOCK_SIKU_USER_A,
    surface: 'session_generator',
    request_kind: 'generate',
    tier: 'T2',
    model: 'claude-sonnet-5',
    escalated: false,
    validator_errors: 0,
    validator_warnings: 1,
    input_tokens: 3412,
    output_tokens: 1980,
    latency_ms: 4820,
    sport: 'swimming',
    pattern_key: null,
    created_at: isoAt(0, 9),
    raw_request:
      'Prepárame una sesión de natación de 60 minutos con serie principal en Z3, tengo la espalda algo cargada',
    output_blocks: [
      { id: 'blk-1', kind: 'warmup', label: 'Calentamiento', nodes: 3 },
      { id: 'blk-2', kind: 'mainset', label: 'Serie principal Z3', nodes: 5 },
      { id: 'blk-3', kind: 'cooldown', label: 'Vuelta a la calma', nodes: 2 },
    ],
    tool_calls: [
      { name: 'athlete.get_profile', ts: isoAt(0, 9) },
      { name: 'athlete.get_zones', ts: isoAt(0, 9) },
      { name: 'session.generate', ts: isoAt(0, 9) },
    ],
    kb_version: 'kb-2026-07-05',
    prompt_hash: 'ph_8f3a2c91',
    context_bucket: 'swim|intermediate|60min',
    feedback: [
      {
        kind: 'accepted',
        rating: null,
        edit_diff: null,
        created_at: isoAt(0, 9),
      },
    ],
  },
  {
    id: 'a1b2c3d4-0002-4000-8000-000000000002',
    user_id: MOCK_SIKU_USER_A,
    surface: 'daily_recommender',
    request_kind: 'daily',
    tier: 'T1',
    model: 'claude-haiku-4-5-20251001',
    escalated: false,
    validator_errors: 0,
    validator_warnings: 0,
    input_tokens: 1180,
    output_tokens: 340,
    latency_ms: 1650,
    sport: 'swimming',
    pattern_key: null,
    created_at: isoAt(0, 7),
    raw_request: null,
    output_blocks: null,
    tool_calls: [{ name: 'daily.recommend', ts: isoAt(0, 7) }],
    kb_version: 'kb-2026-07-05',
    prompt_hash: 'ph_daily_51bb02',
    context_bucket: 'daily|tsb-negative',
    feedback: [
      {
        kind: 'accepted',
        rating: null,
        edit_diff: null,
        created_at: isoAt(0, 7),
      },
    ],
  },
  {
    id: 'a1b2c3d4-0003-4000-8000-000000000003',
    user_id: MOCK_SIKU_USER_B,
    surface: 'plan_mutator',
    request_kind: 'qa',
    tier: 'T2',
    model: 'claude-sonnet-5',
    escalated: true,
    validator_errors: 0,
    validator_warnings: 0,
    input_tokens: 4890,
    output_tokens: 2210,
    latency_ms: 7310,
    sport: 'running',
    pattern_key: null,
    created_at: isoAt(1, 18),
    raw_request: 'Sube la intensidad del último microciclo y añade una sesión de series el jueves',
    output_blocks: null,
    tool_calls: [
      { name: 'planning.get_state', ts: isoAt(1, 18) },
      { name: 'planning.update_session', ts: isoAt(1, 18) },
      { name: 'planning.add_session', ts: isoAt(1, 18) },
    ],
    kb_version: 'kb-2026-07-05',
    prompt_hash: 'ph_plan_77e1c0',
    context_bucket: 'plan|run|micro-edit',
    feedback: [
      {
        kind: 'rejected',
        rating: null,
        edit_diff: null,
        created_at: isoAt(1, 18),
      },
      { kind: 'rating', rating: -1, edit_diff: null, created_at: isoAt(1, 18) },
    ],
  },
  {
    id: 'a1b2c3d4-0004-4000-8000-000000000004',
    user_id: MOCK_SIKU_USER_C,
    surface: 'session_generator',
    request_kind: 'generate',
    tier: 'T2',
    model: 'pattern-cache',
    escalated: false,
    validator_errors: 0,
    validator_warnings: 0,
    input_tokens: 0,
    output_tokens: 0,
    latency_ms: 95,
    sport: 'swimming',
    pattern_key: 'swim|gen|60min-z3|kb-2026-07-05',
    created_at: isoAt(2, 11),
    raw_request: 'Sesión de nado suave de una hora',
    output_blocks: [
      { id: 'blk-1', kind: 'warmup', label: 'Calentamiento', nodes: 2 },
      { id: 'blk-2', kind: 'mainset', label: 'Aeróbico Z2', nodes: 4 },
    ],
    tool_calls: [],
    kb_version: 'kb-2026-07-05',
    prompt_hash: 'ph_c4c4c4c4',
    context_bucket: 'swim|beginner|60min',
    feedback: [
      {
        kind: 'accepted',
        rating: null,
        edit_diff: null,
        created_at: isoAt(2, 11),
      },
    ],
  },
  {
    id: 'a1b2c3d4-0005-4000-8000-000000000005',
    user_id: MOCK_SIKU_USER_B,
    surface: 'monitoring_reader',
    request_kind: 'qa',
    tier: 'T1',
    model: 'claude-haiku-4-5-20251001',
    escalated: false,
    validator_errors: 0,
    validator_warnings: 0,
    input_tokens: 990,
    output_tokens: 210,
    latency_ms: 1240,
    sport: 'running',
    pattern_key: null,
    created_at: isoAt(3, 20),
    raw_request: '¿Cómo está mi forma esta semana? ¿Puedo apretar mañana?',
    output_blocks: null,
    tool_calls: [{ name: 'monitoring.get_load_metrics', ts: isoAt(3, 20) }],
    kb_version: 'kb-2026-07-05',
    prompt_hash: 'ph_mon_11aa22',
    context_bucket: 'monitoring|tsb-query',
    feedback: [],
  },
];

// ─── Feedback semanal agregado ──────────────────────────────────────────────

export const MOCK_SIKU_FEEDBACK_ROWS: SikuAdminFeedbackRow[] = [
  {
    week: isoDay(7),
    surface: 'session_generator',
    kind: 'accepted',
    count: 34,
  },
  {
    week: isoDay(7),
    surface: 'session_generator',
    kind: 'accepted_with_edits',
    count: 9,
  },
  { week: isoDay(7), surface: 'session_generator', kind: 'rejected', count: 6 },
  {
    week: isoDay(7),
    surface: 'session_generator',
    kind: 'regenerated',
    count: 4,
  },
  {
    week: isoDay(7),
    surface: 'daily_recommender',
    kind: 'accepted',
    count: 21,
  },
  { week: isoDay(7), surface: 'plan_mutator', kind: 'accepted', count: 5 },
  { week: isoDay(7), surface: 'plan_mutator', kind: 'rejected', count: 2 },
  {
    week: isoDay(14),
    surface: 'session_generator',
    kind: 'accepted',
    count: 28,
  },
  {
    week: isoDay(14),
    surface: 'session_generator',
    kind: 'rejected',
    count: 8,
  },
  {
    week: isoDay(14),
    surface: 'daily_recommender',
    kind: 'accepted',
    count: 17,
  },
];

// ─── Pattern cache ──────────────────────────────────────────────────────────

export const MOCK_SIKU_PATTERNS: SikuAdminPattern[] = [
  {
    pattern_key: 'swim|gen|60min-z3|kb-2026-07-05',
    sport: 'swimming',
    request_kind: 'generate',
    context_bucket: 'swim|beginner|60min',
    status: 'active',
    distinct_accepting_users: 8,
    hit_count: 23,
    post_serve_accepts: 21,
    post_serve_rejects: 2,
    promoted_at: isoAt(9, 10),
    updated_at: isoAt(1, 8),
    notation_preview: "C: 200 suave · S1: 8x100 Z3 d:20'' · V: 100 espalda",
  },
  {
    pattern_key: 'swim|gen|45min-tec|kb-2026-07-05',
    sport: 'swimming',
    request_kind: 'generate',
    context_bucket: 'swim|intermediate|45min',
    status: 'candidate',
    distinct_accepting_users: 3,
    hit_count: 0,
    post_serve_accepts: 0,
    post_serve_rejects: 0,
    promoted_at: null,
    updated_at: isoAt(2, 16),
    notation_preview: 'C: 300 variado · S1: 6x50 Tec PB · S2: 4x100 Prog',
  },
  {
    pattern_key: 'daily|tsb-negative|kb-2026-07-01',
    sport: 'swimming',
    request_kind: 'daily',
    context_bucket: 'daily|tsb-negative',
    status: 'retired',
    distinct_accepting_users: 6,
    hit_count: 41,
    post_serve_accepts: 30,
    post_serve_rejects: 11,
    promoted_at: isoAt(20, 9),
    updated_at: isoAt(4, 12),
    notation_preview: 'Recomendación: sesión regenerativa Z1 30-40min',
  },
];

export const MOCK_SIKU_HIT_RATE_WEEKLY: SikuAdminHitRateWeek[] = [
  { week: isoDay(21), cache_hits: 4, llm_generates: 30, hit_rate: 0.12 },
  { week: isoDay(14), cache_hits: 9, llm_generates: 33, hit_rate: 0.21 },
  { week: isoDay(7), cache_hits: 15, llm_generates: 36, hit_rate: 0.29 },
];

export const MOCK_SIKU_PATTERN_CONFIG: Record<string, number | boolean | string> = {
  enabled: true,
  min_distinct_users: 5,
  min_age_days: 14,
  decay_reject_threshold: 3,
  serve_without_llm: true,
};

// ─── Memoria por atleta (estado MUTABLE para probar el borrado RGPD) ────────

export const mockSikuMemoryState: {
  enabled: boolean;
  athletes: SikuAdminMemoryAthlete[];
} = {
  enabled: false,
  athletes: [
    {
      user_id: MOCK_SIKU_USER_A,
      consent_at: isoAt(12, 10),
      updated_at: isoAt(1, 9),
      fact_count: 4,
    },
    {
      user_id: MOCK_SIKU_USER_B,
      consent_at: null,
      updated_at: isoAt(6, 15),
      fact_count: 1,
    },
  ],
};

// ─── Profiles (Acciones / Chat Types) ───────────────────────────────────────

export const mockSikuProfilesState = [
  {
    id: 'general_chat',
    name: 'Chat General',
    system_prompt: 'Eres un asistente experto en entrenamiento de resistencia.',
    enabled_skills: ['platform.info', 'nav.navigate'],
    llm_config: {
      model: 'claude-3-5-sonnet',
      max_tokens: 4096,
      temperature: 0.7,
    },
  },
  {
    id: 'session_generator',
    name: 'Generador de Sesiones',
    system_prompt: 'Eres un experto en diseñar sesiones de entrenamiento detalladas.',
    enabled_skills: ['session.generate', 'athlete.get_profile', 'athlete.get_zones'],
    llm_config: {
      model: 'gemini-1.5-pro',
      max_tokens: 8192,
      temperature: 0.2,
    },
  },
];
