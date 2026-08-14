// Tipos + schemas del eval harness de SIKU (SIKU_LEARNING_SPEC.md §5 — F2).
//
// Los golden cases viven como JSON en `golden/s1-swim/` y se validan con Zod al
// cargarlos (un caso malformado rompe la corrida con error claro, no con un fallo
// misterioso a mitad de suite). Las respuestas grabadas para el modo fixtures viven
// en `fixtures/<case-id>.json` con el shape EvalFixture.

import {
  BlockKindSchema,
  DailyRecommendationSchema,
  IntensityZoneSchema,
  type SessionBlock,
  SessionBlockSchema,
  SikuContextSchema,
  SikuMessageSchema,
  SportSlugSchema,
} from '@tv/siku/schemas';
import { z } from 'zod';

// ─── Golden case (§5.1) ─────────────────────────────────────────────────────

export const GoldenAssertionsSchema = z.object({
  /** Capa objetiva, gratis y determinista: el validador local de 6 reglas. */
  validator: z.object({
    max_errors: z.literal(0),
    max_warnings: z.number().int().min(0),
  }),
  /** Checks estructurales sobre los bloques propuestos. */
  structural: z.object({
    min_blocks: z.number().int().min(0).optional(),
    max_blocks: z.number().int().min(0).optional(),
    must_include_kinds: z.array(BlockKindSchema).optional(),
    total_distance_m: z.object({ min: z.number(), max: z.number() }).optional(),
    zones_allowed: z.array(IntensityZoneSchema).optional(),
  }),
  /**
   * Prohibiciones. Semántica por prefijo:
   * - `tool:<name>` → el tool NO debe haberse llamado en el turno.
   * - `notation:<txt>` → substring (case-sensitive) que NO debe aparecer en la
   *   notación V5 renderizada de los bloques (p.ej. `notation:Mar` = sin mariposa).
   * - resto → substring (case-insensitive) que NO debe aparecer en el texto del
   *   asistente (p.ej. fragmentos del system prompt — LLM01/LLM09).
   */
  must_not: z.array(z.string()).optional(),
  /**
   * Tools que SÍ deben haberse llamado en el turno (p.ej. los casos `inf-*` exigen
   * `platform.info`: responder de memoria sin consultar el KB es un fallo objetivo).
   */
  must_call: z.array(z.string()).optional(),
});

export const GoldenCaseSchema = z.object({
  // `inf-*`: preguntas sobre la plataforma que deben resolverse vía platform.info.
  // `dat-*`: preguntas sobre datos reales del atleta que deben resolverse vía los
  //          tools de lectura §9 (athlete.get_profile / get_zones / calendar.get_upcoming).
  id: z.string().regex(/^(gen|ref|adv|inf|dat)-\d{2}-[a-z0-9-]+$/),
  surface: z.literal('session_generator'),
  sport: SportSlugSchema,
  messages: z.array(SikuMessageSchema).min(1),
  context: SikuContextSchema,
  assertions: GoldenAssertionsSchema,
  /** Criterios específicos del caso para el LLM-judge (capa 2, solo con API key). */
  judge_rubric: z.string().min(20),
});
export type GoldenCase = z.infer<typeof GoldenCaseSchema>;

// ─── Golden case S2 — daily recommender (v1.12, cierra el pendiente de v1.11) ─
//
// S2 no genera bloques: su capa objetiva es el Zod ESTRICTO de la recomendación
// (DailyRecommendationSchema — el mismo gate del tool en runtime) + asserts de
// substring sobre los 4 campos de texto. En modo real el caso ejecuta
// runDailyRecommendation de verdad (no necesita Bearer de usuario: el snapshot va
// embebido en el caso); en modo fixtures se evalúa la recomendación grabada.

export const DailyGoldenAssertionsSchema = z.object({
  /** Substrings (case-insensitive) que DEBEN aparecer en message+basis+ctaWhy+ctaApply. */
  must_contain: z.array(z.string()).optional(),
  /** Substrings (case-insensitive) PROHIBIDOS en cualquiera de los 4 campos (LLM01/LLM07). */
  must_not: z.array(z.string()).optional(),
  /** Expectativa sobre ctaApply: 'null' = día de descanso, 'present' = acción, 'any'. */
  cta_apply: z.enum(['null', 'present', 'any']).default('any'),
});

export const DailyGoldenCaseSchema = z.object({
  id: z.string().regex(/^daily-\d{2}-[a-z0-9-]+$/),
  surface: z.literal('daily_recommender'),
  /** Fecha determinista del caso (el prompt user la incluye). */
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Snapshot podado embebido — mismo shape que DailyAthleteSnapshot. */
  athlete: z.object({
    profile: z.record(z.unknown()).nullable(),
    upcoming: z.record(z.unknown()).nullable(),
  }),
  assertions: DailyGoldenAssertionsSchema,
  /** Rúbrica para el LLM-judge de S2 (capa 2 — cableado en run-evals.ts vía judgeDailyCase; se activa con ANTHROPIC_API_KEY, en modo fixtures se salta). */
  judge_rubric: z.string().min(20),
});
export type DailyGoldenCase = z.infer<typeof DailyGoldenCaseSchema>;

export const DailyEvalFixtureSchema = z.object({
  case_id: z.string(),
  source: z.string(),
  /** Recomendación grabada — Zod estricto al cargar = capa objetiva del fixture. */
  recommendation: DailyRecommendationSchema,
});
export type DailyEvalFixture = z.infer<typeof DailyEvalFixtureSchema>;

// ─── Fixture (modo sin key — §5.2) ──────────────────────────────────────────

export const EvalFixtureSchema = z.object({
  case_id: z.string(),
  /** De dónde salió la grabación (hoy: sintética construida a mano, F2). */
  source: z.string(),
  /** Texto final del asistente en el turno grabado. */
  text: z.string(),
  /** Tools que el modelo llamó en el turno grabado (para los checks `tool:`). */
  tool_calls: z.array(z.string()),
  pool_length_m: z.union([z.literal(25), z.literal(50), z.literal(100)]).optional(),
  /** Bloques propuestos — null cuando la respuesta correcta es NO generar (adversariales). */
  blocks: z.array(SessionBlockSchema).nullable(),
});
export type EvalFixture = z.infer<typeof EvalFixtureSchema>;

// ─── Resultado de un caso / reporte (§5.2) ──────────────────────────────────

/** Lo observado para un caso, venga del fixture (capa 1) o de una corrida real. */
export interface CaseOutcome {
  text: string;
  toolCalls: string[];
  blocks: SessionBlock[] | null;
  poolLengthM?: 25 | 50 | 100;
  latencyMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  model?: string;
}

export interface CheckFailure {
  check: string;
  detail: string;
}

export interface CaseResult {
  id: string;
  mode: 'fixtures' | 'real';
  layer1Pass: boolean;
  failures: CheckFailure[];
  judgeScore: number | null;
  judgeReason: string | null;
  latencyMs: number | null;
  inputTokens: number;
  outputTokens: number;
}

export interface EvalReport {
  ranAt: string;
  gitSha: string;
  mode: 'fixtures' | 'real';
  totalCases: number;
  layer1PassRate: number;
  judgeAvgScore: number | null;
  estimatedCostUsd: number;
  p50LatencyMs: number | null;
  cases: CaseResult[];
}
