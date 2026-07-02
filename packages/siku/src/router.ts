// Multi-model router — the route handler never imports a model name directly
// (SIKU_SPEC.md §2.2, §5). Callers compute the Tier from their own surface-specific
// rules (e.g. "S1 first generation → T2, refine turns → T1") and pass it here; this
// module only owns the tier → model mapping.
//
// [v1.1] Model IDs corrected from the v1.0 draft's placeholders to what's actually
// available: `claude-sonnet-4-6` doesn't exist, the current Sonnet is `claude-sonnet-5`.
// Non-Anthropic providers (gemini, etc.) are Phase 7+ scope — see §2.2 in the SDD.

import type { RoutingDecision, SikuSurface, Tier } from './types';

const MODELS: Record<Tier, RoutingDecision> = {
  T1: { model: 'claude-haiku-4-5-20251001', maxTokens: 1024, temperature: 0.3 },
  T2: { model: 'claude-sonnet-5', maxTokens: 4096, temperature: 0.5 },
  T3: { model: 'claude-opus-4-8', maxTokens: 8192, temperature: 0.6 },
};

/**
 * Resolves a tier to the concrete model + generation params. `surface` is accepted
 * (not just `tier`) to keep the signature stable for when tier→model mapping needs to
 * diverge per surface (e.g. a cheaper provider for S4 Q&A) — today it's a no-op.
 */
export function selectModel(tier: Tier, _surface: SikuSurface): RoutingDecision {
  return MODELS[tier];
}

export interface FallbackDecision {
  shouldEscalate: boolean;
  nextTier: Tier | null;
}

/**
 * Fallback chain (SIKU_SPEC.md §5): a tier that returns malformed tool-call JSON after
 * `maxRetries` attempts escalates one tier up. T3 has nowhere to escalate to.
 */
export function decideFallback(tier: Tier, retryCount: number, maxRetries = 2): FallbackDecision {
  if (retryCount < maxRetries) return { shouldEscalate: false, nextTier: null };
  if (tier === 'T1') return { shouldEscalate: true, nextTier: 'T2' };
  if (tier === 'T2') return { shouldEscalate: true, nextTier: 'T3' };
  return { shouldEscalate: false, nextTier: null };
}
