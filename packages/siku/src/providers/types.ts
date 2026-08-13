// Interfaz de proveedor LLM del agentic loop (Nivel 1 del plan "LLM propio" —
// SIKU_LEARNING_SPEC.md §6.3). Abstrae EXACTAMENTE lo que runSikuLoop necesita de un
// modelo: una ronda streaming con system+messages+tools, deltas de texto, y el mensaje
// final con stop reason / tool calls / usage. Nada más — cualquier capacidad extra de
// un SDK concreto (thinking, citations, logprobs…) se queda dentro de su adapter.
//
// La conversación del loop viaja en formato NEUTRO (LoopMessage), que sigue el shape
// de bloques de la Anthropic Messages API (text / tool_use / tool_result) porque es el
// que ya usa SikuMessage en el wire del cliente (message.schema.ts). El adapter
// Anthropic lo pasa tal cual (cero transformación — bit-a-bit lo que había); el
// adapter OpenAI-compatible lo traduce a chat.completions en su frontera.

import type { SystemPromptParts } from "../prompt/system-parts";
import type { SikuToolDefinition } from "../types";

/** Bloques de contenido neutros del loop — mismo shape que SikuContentBlock. */
export type LoopContentBlock =
	| { type: "text"; text: string }
	| {
			type: "tool_use";
			id: string;
			name: string;
			input: unknown;
			extra_content?: unknown;
	  }
	| {
			type: "tool_result";
			tool_use_id: string;
			content: string;
			is_error?: boolean;
	  };

export interface LoopMessage {
	role: "user" | "assistant";
	content: string | LoopContentBlock[];
}

/** Una tool call emitida por el modelo en la ronda (orden de emisión preservado). */
export interface ProviderToolCall {
	id: string;
	name: string;
	input: unknown;
	extra_content?: unknown;
}

/**
 * Stop reason normalizado. El loop solo distingue tres casos: truncado por límite de
 * tokens (error terminal), quiere herramientas (sigue el loop), o terminó (done) —
 * cualquier otro stop nativo del proveedor (stop_sequence, content_filter…) mapea a
 * 'end_turn' porque el tratamiento del loop es idéntico.
 */
export type ProviderStopReason = "end_turn" | "tool_use" | "max_tokens";

/** Resultado de una ronda completa de streaming contra el proveedor. */
export interface ProviderTurn {
	stopReason: ProviderStopReason;
	/** Texto completo de la ronda (concatenación de los deltas ya emitidos). */
	text: string;
	toolCalls: ProviderToolCall[];
	/**
	 * Contenido assistant a anexar a la conversación neutra para la siguiente ronda.
	 * El adapter Anthropic devuelve los bloques del finalMessage VERBATIM (para que una
	 * ronda posterior contra Anthropic reciba exactamente lo que la API produjo); el
	 * adapter OpenAI los reconstruye desde text + toolCalls.
	 */
	assistantContent: LoopContentBlock[];
	usage: { inputTokens: number; outputTokens: number };
}

export interface ProviderStreamParams {
	model: string;
	maxTokens: number;
	/**
	 * System prompt. Como `string` → comportamiento de siempre (sin caché). Como
	 * `SystemPromptParts` → el adapter Anthropic marca `staticPrefix` con cache_control
	 * (prompt caching, −90% del input); el adapter OpenAI-compatible lo re-une a string
	 * (no soporta caché). El texto total es idéntico en ambos casos.
	 */
	system: string | SystemPromptParts;
	messages: LoopMessage[];
	/** Registry interno — cada adapter lo mapea a su formato de tools en su frontera. */
	tools: SikuToolDefinition[];
	signal: AbortSignal;
	/** Delta de texto en cuanto llega — el loop lo reenvía como SSE `text_delta`. */
	onTextDelta: (delta: string) => void;
}

/**
 * Contrato del adapter. Errores: streamTurn lanza ProviderRequestError (errors.ts)
 * con kind tipado (rate_limit / overloaded / other); un abort del signal puede lanzar
 * cualquier cosa — el loop comprueba `signal.aborted` ANTES de examinar el error.
 */
export interface SikuModelProvider {
	readonly name: "openai-compatible" | "gemini";
	streamTurn(params: ProviderStreamParams): Promise<ProviderTurn>;
}
