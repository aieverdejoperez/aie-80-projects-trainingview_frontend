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

import {
	type RoutingPolicyVersion,
	allowsOpenModelForTier,
} from "./routing-policy";
import type { ProviderName, RoutingDecision, SikuSurface, Tier } from "./types";

// [2026-08-18] Proveedor base cambiado a Nvidia a peticion explicita (backoffice elige
// Nvidia por defecto, ver siku-agent-tab.tsx). Escalera coherente por tamaño: T1
// pequeño/rapido, T2 el caballo de batalla de S1, T3 el mayor del catalogo.
//
// IDs verificados DOS veces contra la API real (no adivinados, no de memoria):
//   1) que existen en GET https://integrate.api.nvidia.com/v1/models
//   2) que NO estan deprecados — NVIDIA anuncia la retirada en una cabecera
//      `Deprecation: <fecha>` de la respuesta de /v1/chat/completions, POR MODELO.
// Ese 2o chequeo cazo un fallo real: la primera version de esta tabla usaba
// meta/llama-3.1-8b-instruct (T1) y meta/llama-3.3-70b-instruct (T2), y AMBOS traen
// `Deprecation: 2026-08-26T09:00:00Z` — habrian dejado de responder 8 dias despues de
// escribirse, en produccion y sin ningun aviso visible en el codigo.
// Medido el 2026-08-18: estos tres NO traen cabecera de deprecacion.
//
// PENDIENTE DE VERIFICAR: que los tres soporten tool/function calling (SIKU depende de
// ello por completo). No se ha podido comprobar porque la NVIDIA_API_KEY actual devuelve
// 403 en toda inferencia — en cuanto haya una key con permiso, hay que confirmarlo.
const MODELS: Record<Tier, RoutingDecision> = {
	T1: { model: "openai/gpt-oss-20b", maxTokens: 4096, provider: "nvidia" },
	T2: { model: "openai/gpt-oss-120b", maxTokens: 4096, provider: "nvidia" },
	T3: {
		model: "nvidia/llama-3.1-nemotron-ultra-253b-v1",
		maxTokens: 8192,
		provider: "nvidia",
	},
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
	/**
	 * Configuración personalizada del agente (desde el backoffice). Sobrescribe modelo,
	 * proveedor y límite de tokens. `primary` es el slot que aplica en esta llamada —
	 * el caller (resolveTierProvider en agentic-loop.ts) ya resolvió `agentFallbackIndex`
	 * a `primary` o a `fallbacks[i]` antes de invocar selectModel: este módulo no conoce
	 * el índice, solo el slot ya elegido.
	 */
	agentConfig?: {
		primary: { model: string; provider: ProviderName };
		fallbacks: Array<{ model: string; provider: ProviderName }>;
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
		// El proveedor viaja CON el modelo — antes se perdía aquí (siempre "gemini" pase
		// lo que pasara), así que un fallback a un proveedor distinto de Gemini rotaba de
		// nombre de modelo pero seguía golpeando el endpoint de Gemini con un id que no
		// reconocía. Ver resolveTierProvider en streaming/agentic-loop.ts.
		return {
			model: resolution.agentConfig.primary.model,
			maxTokens: resolution.agentConfig.maxTokens,
			provider: resolution.agentConfig.primary.provider,
		};
	}

	if (
		resolution?.openModelIds &&
		allowsOpenModelForTier(resolution.policyVersion ?? 1, tier)
	) {
		const targetModel =
			tier === "T1" ? resolution.openModelIds.T1 : resolution.openModelIds.T2;
		if (targetModel) {
			return {
				model: targetModel,
				maxTokens: base.maxTokens,
				provider: "openai-compatible",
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
export type FailureKind =
	| "malformed_tool_input"
	| "validator_red"
	| "provider_error";

/**
 * Decide si un fallo repetido justifica escalar de tier. `attempt` es el número de
 * fallos ACUMULADOS del mismo tipo en el tier actual (el 1er fallo se devuelve al
 * modelo como tool_result is_error para autocorrección en el mismo tier; al 2º se
 * escala). Devuelve el tier destino o `null` si no procede escalar.
 *
 * Solo se llama con el router de TIERS (sin agentConfig) — el escalado por fallbacks
 * de `agentConfig` no pasa por aquí: agentic-loop.ts lo resuelve inline avanzando
 * `agentFallbackIndex` directamente (ver `resolveTierProvider`), porque un fallback de
 * agentConfig es una lista plana de (proveedor, modelo), no una jerarquía de tiers.
 */
export function decideFallback(
	current: Tier,
	failure: FailureKind,
	attempt: number,
): string | null {
	if (current === "T3") return null; // no hay techo por encima
	if (failure === "malformed_tool_input" && attempt >= 2)
		return current === "T1" ? "T2" : "T3";
	if (failure === "validator_red" && attempt >= 2)
		return current === "T1" ? "T2" : "T3";
	return null; // provider_error NO escala (no es un problema de capacidad del modelo)
}
