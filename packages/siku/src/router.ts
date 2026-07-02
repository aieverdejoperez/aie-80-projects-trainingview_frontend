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

import type { RoutingDecision, SikuSurface, Tier } from './types';

const MODELS: Record<Tier, RoutingDecision> = {
  T1: { model: 'claude-haiku-4-5-20251001', maxTokens: 4096 },
  T2: { model: 'claude-sonnet-5', maxTokens: 4096 },
  T3: { model: 'claude-opus-4-8', maxTokens: 8192 },
};

/**
 * Resolves a tier to the concrete model + generation params. `surface` is accepted
 * (not just `tier`) to keep the signature stable for when tier→model mapping needs to
 * diverge per surface (e.g. a cheaper provider for S4 Q&A) — today it's a no-op.
 */
export function selectModel(tier: Tier, _surface: SikuSurface): RoutingDecision {
  return MODELS[tier];
}

// [v1.2] `decideFallback` (escalado automático T1→T2→T3 ante tool-call JSON malformado,
// SIKU_SPEC.md §5) se eliminó: era código muerto — ningún caller lo cableó nunca. El
// escalado automático queda pendiente de implementación (deviation registrada
// 2026-07-02 en SIKU_SPEC.md §5).
