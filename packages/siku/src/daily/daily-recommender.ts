// S2 — Daily Recommender (SIKU_SPEC.md §4.2 / §14 Fase 3). Lógica model-agnostic:
// construye el prompt diario, fuerza salida ESTRUCTURADA vía el tool `daily.recommend`
// (el JSON Schema guía; el gate real es Zod — patrón F1) y aplica la fallback chain de
// §5 al pie de la letra: "If T1 returns malformed tool call JSON after 2 retries →
// escalate to T2". Sin dependencia de Next.js ni de env vars (§2.4): el servicio
// (apps/siku-service) inyecta providers/modelos ya resueltos por router.ts.
//
// S2 no usa el agentic loop de /stream: es UNA ronda de modelo sin herramientas de
// datos (el servicio ya inyecta el snapshot del atleta en el prompt — §12.5.4: S2 es
// read+suggest, sin tools de mutación). Un loop multi-ronda aquí solo añadiría coste
// a un endpoint cuya caché diaria lo hace efectivamente 1 llamada/día/usuario.

import { loadKb } from '../prompt/kb-loader';
import { ProviderRequestError } from '../providers/errors';
import type { SikuModelProvider } from '../providers/types';
import type { AthleteLoad } from '../schemas/athlete-load.schema';
import {
  type DailyRecommendation,
  DailyRecommendationLlmSchema,
} from '../schemas/daily.schema';
import type { SikuToolDefinition } from '../types';

/** Tool de salida estructurada de S2 — registrado SOLO en esta ronda (no en registry). */
export const DAILY_RECOMMEND_TOOL: SikuToolDefinition = {
  name: 'daily.recommend',
  description:
    'Emite la recomendación diaria de entrenamiento para hoy. Llámalo EXACTAMENTE una vez con la recomendación final.',
  inputSchema: {
    type: 'object',
    properties: {
      message: {
        type: 'string',
        maxLength: 400,
        description: 'Recomendación de hoy en 1–2 frases, dirigida al atleta.',
      },
      basis: {
        type: 'string',
        maxLength: 300,
        description:
          'Señal que la sustenta ("TSB -18, fatiga moderada" · "3 sesiones ya esta semana"). Si no hay datos, dilo ("sin datos de carga recientes").',
      },
      ctaApply: {
        type: ['string', 'null'],
        maxLength: 160,
        description: 'Acción concreta ("Añadir sesión Z2 de 45min"). null si hoy toca descanso.',
      },
      ctaWhy: {
        type: 'string',
        maxLength: 240,
        description: 'Justificación corta para el botón "¿Por qué?".',
      },
    },
    required: ['message', 'basis', 'ctaWhy'],
  },
  executesOn: 'server',
};

/** Snapshot PODADO del atleta que el servicio obtiene del AppApi (athlete-data.ts §9). */
export interface DailyAthleteSnapshot {
  /** Output de handleAthleteGetProfile, o null (sin SIKU_APPAPI_BASE_URL / fallo). */
  profile: Record<string, unknown> | null;
  /** Output de handleCalendarGetUpcoming (7 días), o null. */
  upcoming: Record<string, unknown> | null;
  /**
   * Carga de entrenamiento REAL (forma/fatiga/TSB) del Postgres propio de SIKU
   * (athlete_load, ingesta §9). null = sin datos → el prompt exige honestidad. Es lo
   * que convierte a S2 de "razona con demografía y plan" a "razona con fatiga real".
   */
  load?: AthleteLoad | null;
}

/**
 * System prompt de S2: identidad de SIKU (KB) + instrucciones de la tarea diaria.
 * SIN notación V5 (no se generan bloques) y SIN datos del atleta — estos van en el
 * mensaje user para mantener la separación system/user de §12.3.
 */
export function buildDailySystemPrompt(): string {
  const kb = loadKb();
  const task = [
    '## Tarea: recomendación diaria (S2)',
    '',
    'Eres la superficie "recomendador diario" del dashboard. A partir del snapshot del atleta:',
    '- Da UNA recomendación accionable para HOY (message, 1–2 frases).',
    '- Justifícala con la señal más relevante del snapshot (basis). PRIORIZA la carga real (`load`) cuando venga: `tsb` es el balance de estrés (forma) — negativo = fatiga acumulada, positivo = fresco/descansado; `ctl` la forma de fondo; `atl` la fatiga reciente; `sessions_7d`/`tss_7d` el volumen de la semana; `last_session` la última sesión completada. Cita el número real (p.ej. "TSB -13, fatiga moderada"), no lo aproximes.',
    '- Si `load` es null o no trae señal, dilo con honestidad ("sin datos de carga recientes") y recomienda algo prudente y genérico para su deporte — NUNCA inventes un TSB u otra métrica que no está en el snapshot.',
    '- Coherencia con la carga: TSB muy negativo → prioriza recuperación/suave; TSB alto y sin sesiones recientes → puede tocar un estímulo de calidad; respeta lo ya planificado en el calendario.',
    '- Si hoy conviene descansar, ctaApply debe ser null.',
    '- Responde llamando al tool `daily.recommend` EXACTAMENTE una vez. Nada de texto suelto.',
    '- Prohibido: consejo médico (deriva a un profesional), prometer resultados, inventar métricas que el snapshot no contiene.',
  ].join('\n');
  return [kb.identity, task].join('\n\n---\n\n');
}

/** Mensaje user determinista por día: fecha + snapshot podado (cero PII §12.1). */
export function buildDailyUserMessage(today: string, athlete: DailyAthleteSnapshot): string {
  return [
    `Fecha de hoy: ${today}`,
    '',
    'Snapshot del atleta (JSON podado, puede venir vacío):',
    JSON.stringify(
      {
        profile: athlete.profile,
        upcoming_calendar: athlete.upcoming,
        load: athlete.load ?? null,
      },
      null,
      2,
    ),
    '',
    'Genera la recomendación diaria de hoy para este atleta.',
  ].join('\n');
}

/** El modelo agotó los intentos sin emitir un `daily.recommend` válido (→ 502). */
export class DailyGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DailyGenerationError';
  }
}

export interface DailyModelSlot {
  provider: SikuModelProvider;
  model: string;
  maxTokens: number;
}

export interface RunDailyOptions {
  /** Modelo T1 ya resuelto por router.ts (puede ser el modelo abierto con policy v2). */
  t1: DailyModelSlot;
  /** Destino del escalado §5 — siempre Anthropic (Router v2: T2/T3 no cambian de proveedor). */
  t2: DailyModelSlot;
  today: string; // YYYY-MM-DD (fecha del servidor — §4.2)
  athlete: DailyAthleteSnapshot;
  signal?: AbortSignal;
}

export interface DailyRunResult {
  recommendation: DailyRecommendation;
  /** Modelo FINAL que produjo la recomendación (tras escalado puede ser el T2). */
  model: string;
  /** true si la fallback chain §5 escaló T1→T2. */
  escalated: boolean;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  /** System prompt usado — el servicio lo hashea para kb_version (persistencia F1). */
  systemPrompt: string;
}

/** Extrae y valida el input del tool `daily.recommend` de una ronda, o null. */
function parseDailyToolCall(toolCalls: Array<{ name: string; input: unknown }>):
  | DailyRecommendation
  | null {
  const call = toolCalls.find((c) => c.name === DAILY_RECOMMEND_TOOL.name);
  if (!call) return null;
  const parsed = DailyRecommendationLlmSchema.safeParse(call.input);
  if (!parsed.success) return null;
  return { ...parsed.data, ctaApply: parsed.data.ctaApply ?? null };
}

/**
 * Ejecuta la generación diaria con la fallback chain de §5: hasta 2 intentos en T1
 * (el 1º + 1 retry); si ambos producen tool-JSON inválido (o ninguna tool call), se
 * escala a T2 con 1 intento. Errores de PROVEEDOR (rate_limit/overloaded/red) NO
 * escalan — no son señal de capacidad del tier (mismo criterio que decideFallback) —
 * y se propagan al caller tal cual (ProviderRequestError).
 */
export async function runDailyRecommendation(options: RunDailyOptions): Promise<DailyRunResult> {
  const systemPrompt = buildDailySystemPrompt();
  const userMessage = buildDailyUserMessage(options.today, options.athlete);
  const signal = options.signal ?? new AbortController().signal;
  const startedAt = Date.now();

  let inputTokens = 0;
  let outputTokens = 0;

  const attempts: Array<{ slot: DailyModelSlot; escalated: boolean }> = [
    { slot: options.t1, escalated: false },
    { slot: options.t1, escalated: false },
    { slot: options.t2, escalated: true },
  ];

  for (const attempt of attempts) {
    const turn = await attempt.slot.provider.streamTurn({
      model: attempt.slot.model,
      maxTokens: attempt.slot.maxTokens,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
      tools: [DAILY_RECOMMEND_TOOL],
      signal,
      onTextDelta: () => {}, // S2 no streamea — la respuesta es JSON síncrono (§4.2)
    });
    inputTokens += turn.usage.inputTokens;
    outputTokens += turn.usage.outputTokens;

    const recommendation = parseDailyToolCall(turn.toolCalls);
    if (recommendation) {
      return {
        recommendation,
        model: attempt.slot.model,
        escalated: attempt.escalated,
        inputTokens,
        outputTokens,
        latencyMs: Date.now() - startedAt,
        systemPrompt,
      };
    }
  }

  throw new DailyGenerationError(
    'El modelo no emitió una recomendación diaria válida tras 2 intentos T1 + escalado T2 (§5)',
  );
}

// Re-export para que el servicio no importe de dos paths distintos.
export { ProviderRequestError };
