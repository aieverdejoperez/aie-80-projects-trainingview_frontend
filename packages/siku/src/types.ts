// Core non-Zod types shared across packages/siku. Zod schemas + their inferred types
// live in ./schemas — import those when you need runtime validation. This file is for
// shapes that are either pure TS (no wire validation needed) or re-exports for
// ergonomic single-import access from apps/web's route handlers.

export type {
	SikuSurface,
	SikuContext,
	SportSlug,
} from "./schemas/siku-context.schema";
export type { SikuMessage, SikuContentBlock } from "./schemas/message.schema";
export type {
	SessionBlock,
	IRDiff,
	SikuValidation,
} from "./schemas/session.schema";

// ─── LLM Router (SIKU_SPEC.md §5) ──────────────────────────────────────────

export type Tier = "T1" | "T2" | "T3";

/** [Nivel 1, SIKU_LEARNING_SPEC.md §6.3] Proveedor que sirve un modelo del router. */
export type ProviderName = "openai-compatible" | "gemini" | "nvidia";

export interface RoutingDecision {
	model: string;
	maxTokens: number;
	/**
	 * [Nivel 1, §6.3] Con qué adapter se ejecuta el modelo. 'nvidia' (proveedor fijo de
	 * SIKU, router.ts MODELS) salvo que la policy v2 + config del modelo abierto
	 * resuelvan el tier al proveedor abierto, o que `agentConfig` (backoffice) fije el
	 * proveedor explícitamente — p. ej. 'gemini'.
	 */
	provider: ProviderName;
	// Sin `temperature`: Opus 4.7+ y la familia Claude 5 eliminaron los sampling params
	// (la API devuelve 400 si se envían) — ver router.ts.
}

// ─── SSE Streaming Protocol (SIKU_SPEC.md §6) ──────────────────────────────

/** Códigos de error terminales del stream SSE. */
export type SSEErrorCode =
	/** Fallo no tipado — mensaje genérico al cliente, detalle solo en logs server-side. */
	| "INTERNAL"
	/** La respuesta del modelo se truncó por max_tokens — la propuesta estaría incompleta. */
	| "MAX_TOKENS"
	/** Se agotaron las MAX_TOOL_ROUNDTRIPS vueltas del agentic loop sin resolución. */
	| "MAX_TOOL_ROUNDTRIPS"
	/** 429 del proveedor LLM (rate limit de la cuenta del proveedor, no el per-user nuestro). */
	| "PROVIDER_RATE_LIMIT"
	/** 529/503 del proveedor LLM — sobrecarga temporal, reintentar más tarde. */
	| "PROVIDER_OVERLOADED"
	/**
	 * [2026-08-19] El proveedor rechazó la petición por CONFIGURACIÓN, no por carga:
	 * credencial sin permisos (401/403), modelo inexistente o retirado (404), proveedor
	 * pedido sin cliente inyectado. Existe porque antes todo esto caía en "INTERNAL", y
	 * decirle "error interno del servicio" a alguien cuya API key no tiene permisos le
	 * manda a buscar la avería exactamente donde no está.
	 */
	| "PROVIDER_UNAVAILABLE";

export type SSEEvent =
	| { type: "text_delta"; delta: string }
	| { type: "text_done"; text: string }
	| { type: "tool_call"; id: string; name: string; input: unknown }
	| {
			type: "tool_result";
			tool_call_id: string;
			output: unknown;
			isError: boolean;
	  }
	| { type: "tool_frontend"; id: string; name: string; input: unknown }
	| { type: "thinking"; delta: string }
	// [F1, SIKU_LEARNING_SPEC.md §2.2] `turnId` (UUID por invocación de runSikuLoop) es el
	// ancla del feedback capture: el cliente lo devuelve en POST /api/siku/feedback.
	// Cambio aditivo — clientes viejos lo ignoran.
	// [F2, SIKU_LEARNING_SPEC.md §6.1] `model`/`tier` reflejan la RONDA que acaba de
	// completarse (con Router v2 pueden cambiar a mitad de turno); `escalated` solo se
	// emite (true) cuando el turno ya escaló de tier. Cambio aditivo.
	// [F3, SIKU_LEARNING_SPEC.md §3.3] Marca de origen caché: un turno servido desde el
	// pattern cache emite `model: 'pattern-cache'` y `tier: 'cached'` (0 tokens, sin
	// tocar Anthropic). Cambio aditivo — clientes viejos solo leen `turnId` y siguen
	// funcionando igual.
	| {
			type: "metadata";
			model: string;
			tier: Tier | "cached";
			inputTokens: number;
			outputTokens: number;
			turnId: string;
			escalated?: boolean;
	  }
	| { type: "done" }
	| { type: "error"; code: SSEErrorCode; message: string };

// ─── Turn telemetry (F1, SIKU_LEARNING_SPEC.md §2.4) ───────────────────────
//
// packages/siku NO depende de pg: el motor solo computa este resumen y lo entrega al
// callback opcional `onTurnComplete` de RunSikuLoopOptions; el INSERT en Postgres vive
// en apps/siku-service (_lib/persistence.ts) y es fire-and-forget.

/** Una entrada del audit trail §12.3 del SIKU_SPEC: qué tool se llamó y cuándo. */
export interface SikuToolCallAudit {
	name: string;
	/** ISO timestamp del momento en que el modelo emitió la tool call. */
	ts: string;
}

/** Resumen de un turno completo del agentic loop (una invocación de runSikuLoop). */
export interface SikuTurnSummary {
	/** UUID emitido también en cada evento SSE `metadata` del turno. */
	turnId: string;
	requestKind: "generate" | "refine" | "qa";
	/**
	 * Tier INICIAL asignado por la política de routing (no el final): así la tasa de
	 * escalado por tier queda consultable (`WHERE tier='T1' AND escalated` — §6.2).
	 */
	tier: Tier;
	/** Modelo FINAL que produjo la respuesta (tras escalado puede diferir del tier inicial). */
	model: string;
	/** [F2, SIKU_LEARNING_SPEC.md §6.1] true si Router v2 escaló de tier durante el turno. */
	escalated: boolean;
	inputTokens: number;
	outputTokens: number;
	latencyMs: number;
	/** Audit trail (SIKU_SPEC.md §12.3): TODAS las tool calls del turno, server y frontend. */
	toolCalls: SikuToolCallAudit[];
	validatorErrors: number;
	validatorWarnings: number;
	/** Última propuesta de bloques emitida por session.generate/refine (si la hubo). */
	outputBlocks: unknown[] | null;
}

// ─── Tool Registry (shape only — handlers land per-surface in Phase 2+) ───

export interface SikuToolDefinition {
	name: string;
	description: string;
	inputSchema: Record<string, unknown>; // JSON Schema, passed to the Anthropic SDK tools param
	/** Frontend tools are never executed server-side — the SSE stream emits a
	 * `tool_frontend` event and waits for the client's follow-up POST with the result. */
	executesOn: "server" | "frontend";
}
