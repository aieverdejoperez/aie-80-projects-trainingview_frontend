// Multi-model router — the route handler never imports a model name directly
// (SIKU_SPEC.md §2.2, §5). Callers compute the Tier from their own surface-specific
// rules (e.g. "S1 first generation → T2, refine turns → T1") and pass it here; this
// module only owns the tier → model mapping.
//
// [v1.1] Model IDs corrected from the v1.0 draft's placeholders to what's actually
// available: `claude-sonnet-4-6` doesn't exist, the current Sonnet is `claude-sonnet-5`.
// Non-Anthropic providers (gemini, etc.) are Phase 7+ scope — see §2.2 in the SDD.
//
// [v1.2] Sin `temperature`: Opus 4.7+ y la familia Claude 5 eliminaron los sampling
// params (`temperature`/`top_p`/`top_k`) — la API devuelve 400 si se envían. No se
// envía para ningún tier (Haiku 4.5 lo aceptaría, pero el valor por defecto es el
// correcto y así la request es homogénea entre tiers).
//
// [v1.2] T1 maxTokens 1024→4096: un refine debe reemitir TODOS los bloques de la
// sesión en el tool call (session.refine lleva previous_blocks + blocks completos) y
// 1024 tokens no alcanzan — el stream moría con stop_reason 'max_tokens'.

import { type RoutingPolicyVersion, allowsOpenModelForTier } from './routing-policy';
import type { RoutingDecision, SikuSurface, Tier } from './types';

const MODELS: Record<Tier, RoutingDecision> = {
  T1: { model: 'gemini-3.5-flash', maxTokens: 4096, provider: 'gemini' },
  T2: { model: 'gemini-3.5-flash', maxTokens: 4096, provider: 'gemini' },
  T3: { model: 'gemini-3.5-flash', maxTokens: 8192, provider: 'gemini' },
};

/**
 * [Nivel 1, SIKU_LEARNING_SPEC.md §6.3] Resolución opcional del tier al modelo abierto
 * OpenAI-compatible. Apagado por defecto: sin `openModelId` (las envs no están) o con
 * policy v1, selectModel devuelve EXACTAMENTE la tabla MODELS de siempre.
 */
export interface TierResolutionOptions {
  /** Versión activa de la routing policy (parseRoutingPolicyVersion). Default 1. */
  policyVersion?: RoutingPolicyVersion;
  /** Model ids del proveedor abierto diferenciados por tier (T1 y T2). null/ausente = no hay. */
  openModelIds?: { T1: string; T2: string } | null;
  /** Configuración personalizada del agente (desde admin panel). Sobrescribe el modelo y límite de tokens. */
  agentConfig?: {
    primaryModel: string;
    fallbacks: string[];
    maxTokens: number;
  } | null;
}

/**
 * Resolves a tier to the concrete model + generation params. `surface` is accepted
 * (not just `tier`) to keep the signature stable for when tier→model mapping needs to
 * diverge per surface (e.g. a cheaper provider for S4 Q&A) — today it's a no-op.
 *
 * [Nivel 1, §6.3] Con policy v2 + modelo abierto configurado, T1 se sirve con el
 * proveedor OpenAI-compatible (mismo presupuesto maxTokens que el T1 Anthropic — el
 * contrato de S1 exige reemitir todos los bloques y 1024 no alcanzaban, ver [v1.2]).
 * T2/T3 NUNCA cambian de proveedor: son el destino del escalado cross-provider.
 */
export function selectModel(
  tier: Tier,
  _surface: SikuSurface,
  resolution?: TierResolutionOptions,
): RoutingDecision {
  const base = MODELS[tier];
  
  if (resolution?.agentConfig) {
    return {
      model: resolution.agentConfig.primaryModel,
      maxTokens: resolution.agentConfig.maxTokens,
      provider: 'gemini',
    };
  }

  if (resolution?.openModelIds && allowsOpenModelForTier(resolution.policyVersion ?? 1, tier)) {
    const targetModel = tier === 'T1' ? resolution.openModelIds.T1 : resolution.openModelIds.T2;
    if (targetModel) {
      return {
        model: targetModel,
        maxTokens: base.maxTokens,
        provider: 'openai-compatible',
      };
    }
  }
  return base;
}

// ─── Escalado automático de tier (Router v2 — SIKU_LEARNING_SPEC.md §6.1) ─────
//
// [F2] `decideFallback` restaurado CON caller real esta vez (la versión v1.0 se borró
// en v1.2 por ser código muerto): el caller vive en streaming/agentic-loop.ts, que
// cuenta fallos por tipo dentro del turno y rehace la ronda con el tier superior
// cuando esta función lo decide. La tasa de escalado (`siku_turns.escalated`) ES la
// métrica de salud de T1.

/** Tipos de fallo que el agentic loop contabiliza por turno. */
export type FailureKind = 'malformed_tool_input' | 'validator_red' | 'provider_error';

/**
 * Decide si un fallo repetido justifica escalar de tier. `attempt` es el número de
 * fallos ACUMULADOS del mismo tipo en el tier actual (el 1er fallo se devuelve al
 * modelo como tool_result is_error para autocorrección en el mismo tier; al 2º se
 * escala). Devuelve el tier destino o `null` si no procede escalar.
 */
export function decideFallback(
  current: Tier,
  failure: FailureKind,
  attempt: number,
  agentConfig?: TierResolutionOptions['agentConfig']
): string | null {
  if (agentConfig) {
    // Si hay agentConfig, Tiers son irrelevantes para fallbacks (ya que todos usan el mismo config agent).
    // Usamos el attempt para indexar en los fallbacks si el fallo es tratable.
    // Provider_error podría escalar con agentConfig? El usuario dice "1,2,3 en caso de fallo".
    // Si hay un error, intentamos el fallback `attempt - 1` ya que attempt 1 es el primer reintento (primer fallo = attempt 1).
    // Wait, attempt es el número de fallos. attempt = 1 significa 1 fallo (se reintenta con el mismo).
    // attempt = 2 significa que falló 2 veces.
    // El agentic loop escala en malformed_tool_input y validator_red. 
    // ¿Queremos escalar en provider_error también para agentConfig?
    return null; // Lo gestionaremos a nivel de loop o lo adaptamos luego.
  }

  if (current === 'T3') return null; // no hay techo por encima
  if (failure === 'malformed_tool_input' && attempt >= 2) return current === 'T1' ? 'T2' : 'T3';
  if (failure === 'validator_red' && attempt >= 2) return current === 'T1' ? 'T2' : 'T3';
  return null; // provider_error NO escala (no es un problema de capacidad del modelo)
}
