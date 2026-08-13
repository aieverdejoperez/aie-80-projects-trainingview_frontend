// Adapter OpenAI-compatible (Nivel 1 — SIKU_LEARNING_SPEC.md §6.3): chat.completions
// streaming + function calling con el SDK oficial `openai`. Un solo adapter sirve para
// Groq / Together / DeepInfra / vLLM self-hosted — todos exponen la misma API; solo
// cambian `baseURL` + `model` + api key (las 3 envs de _lib/open-model.ts en
// apps/siku-service).
//
// Traducción en la frontera (la conversación del loop es neutra, ver types.ts):
// - system → primer mensaje `role: 'system'`.
// - bloques `tool_use` del assistant → `tool_calls` (function calling), con los
//   nombres saneados `.` ↔ `__` (registry.ts — OpenAI no admite puntos).
// - bloques `tool_result` del user → mensajes `role: 'tool'` (que DEBEN ir justo
//   después del assistant con tool_calls; el texto user, si lo hay, va detrás).
// - finish_reason: 'length' → max_tokens; tool calls presentes → tool_use; resto →
//   end_turn. `stream_options.include_usage` para el usage real (si el servidor no lo
//   manda, 0 — mejor un ledger corto que romper el stream).

import type OpenAI from "openai";
import type {
	ChatCompletionChunk,
	ChatCompletionMessageParam,
} from "openai/resources/chat/completions";
import { joinSystemParts } from "../prompt/system-parts";
import {
	fromOpenAiFunctionName,
	toOpenAiFunctionName,
	toOpenAiToolParam,
} from "../tools/registry";
import { ProviderRequestError } from "./errors";
import type {
	LoopContentBlock,
	LoopMessage,
	ProviderStreamParams,
	ProviderToolCall,
	ProviderTurn,
	SikuModelProvider,
} from "./types";

/**
 * Mapeo de errores duck-typed por `status` (no `instanceof OpenAI.APIError`): los
 * servidores compatibles y los proxies devuelven errores con shapes ligeramente
 * distintos entre versiones del SDK, pero el status HTTP es estable. 429 → rate_limit;
 * 503/529 → overloaded; resto (conexión rechazada al vLLM, 5xx…) → other.
 */
function toProviderError(err: unknown): ProviderRequestError {
	const status =
		err && typeof err === "object" && "status" in err
			? (err as { status?: unknown }).status
			: undefined;
	if (status === 429) {
		return new ProviderRequestError(
			"rate_limit",
			"El proveedor OpenAI-compatible devolvió 429",
			err,
		);
	}
	if (status === 503 || status === 529) {
		return new ProviderRequestError(
			"overloaded",
			`El proveedor OpenAI-compatible devolvió ${status}`,
			err,
		);
	}
	return new ProviderRequestError(
		"other",
		"Fallo en la llamada al modelo (OpenAI-compatible)",
		err,
	);
}

/**
 * `arguments` llega como string JSON. Si el modelo emite JSON roto, se devuelve el
 * string crudo: el Zod del loop lo rechazará → `malformed_tool_input` → el escalado
 * de Router v2 hace su trabajo (T1 abierto → T2 Anthropic). Nunca lanzar aquí.
 */
function parseToolArguments(raw: string): unknown {
	if (!raw) return {};
	try {
		return JSON.parse(raw);
	} catch {
		return raw;
	}
}

/** Exportada para tests (openai-tool-mapping.test.ts). */
export function toOpenAiMessages(
	system: string,
	messages: LoopMessage[],
): ChatCompletionMessageParam[] {
	const out: ChatCompletionMessageParam[] = [
		{ role: "system", content: system },
	];
	const toolIdToName = new Map<string, string>();

	for (const message of messages) {
		if (typeof message.content === "string") {
			out.push({ role: message.role, content: message.content });
			continue;
		}
		if (message.role === "assistant") {
			const text = message.content
				.filter(
					(b): b is Extract<LoopContentBlock, { type: "text" }> =>
						b.type === "text",
				)
				.map((b) => b.text)
				.join("");
			const toolCalls = message.content
				.filter(
					(b): b is Extract<LoopContentBlock, { type: "tool_use" }> =>
						b.type === "tool_use",
				)
				.map((b) => {
					const fnName = toOpenAiFunctionName(b.name);
					toolIdToName.set(b.id, fnName);
					return {
						id: b.id,
						type: "function" as const,
						function: {
							name: fnName,
							arguments: JSON.stringify(b.input ?? {}),
						},
						...(b.extra_content ? { extra_content: b.extra_content } : {}),
					};
				});
			out.push({
				role: "assistant",
				...(text ? { content: text } : {}),
				...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
			});
			continue;
		}
		// user: los tool_result van como mensajes `tool` (inmediatamente tras el assistant
		// con tool_calls, que en la conversación neutra siempre es el mensaje anterior);
		// el texto restante, como mensaje user normal detrás.
		for (const block of message.content) {
			if (block.type === "tool_result") {
				const msg: any = {
					role: "tool",
					tool_call_id: block.tool_use_id,
					content: block.content,
				};
				const name = toolIdToName.get(block.tool_use_id);
				if (name) msg.name = name; // Workaround for Gemini OpenAI wrapper
				out.push(msg);
			}
		}
		const userText = message.content
			.filter(
				(b): b is Extract<LoopContentBlock, { type: "text" }> =>
					b.type === "text",
			)
			.map((b) => b.text)
			.join("");
		if (userText) out.push({ role: "user", content: userText });
	}
	return out;
}

export class OpenAiCompatibleProvider implements SikuModelProvider {
	readonly name = "openai-compatible" as const;

	constructor(private readonly client: OpenAI) {}

	async streamTurn(params: ProviderStreamParams): Promise<ProviderTurn> {
		let text = "";
		let finishReason: string | null = null;
		let usage = { inputTokens: 0, outputTokens: 0 };
		// tool calls parciales indexados por `index` del delta (id/name llegan en el primer
		// chunk del slot; `arguments` gotea en varios y se concatena).
		const pending = new Map<
			number,
			{ id: string; name: string; args: string; extra_content?: unknown }
		>();

		try {
			const stream = await this.client.chat.completions.create(
				{
					model: params.model,
					max_tokens: params.maxTokens,
					stream: true,
					stream_options: { include_usage: true },
					// Los modelos OpenAI-compatible no soportan cache_control: si el system llega
					// troceado (para el caché de Anthropic), se re-une al string de siempre.
					messages: toOpenAiMessages(
						typeof params.system === "string"
							? params.system
							: joinSystemParts(params.system),
						params.messages,
					),
					tools: params.tools.map(toOpenAiToolParam),
				},
				{ signal: params.signal },
			);

			for await (const chunk of stream as AsyncIterable<ChatCompletionChunk>) {
				const choice = chunk.choices?.[0];
				const delta = choice?.delta;
				if (delta?.content) {
					text += delta.content;
					params.onTextDelta(delta.content);
				}
				for (const toolDelta of (delta?.tool_calls as Array<{
					index?: number;
					id?: string;
					function?: { name?: string; arguments?: string };
					extra_content?: unknown;
				}>) ?? []) {
					const index =
						toolDelta.index ??
						(toolDelta.id
							? pending.size
							: Math.max(0, pending.size - 1));
					const slot = pending.get(index) ?? {
						id: "",
						name: "",
						args: "",
					};
					if (toolDelta.id) slot.id = toolDelta.id;
					if (toolDelta.function?.name) slot.name += toolDelta.function.name;
					if (toolDelta.function?.arguments)
						slot.args += toolDelta.function.arguments;
					if (toolDelta.extra_content)
						slot.extra_content = toolDelta.extra_content;
					pending.set(index, slot);
				}
				if (choice?.finish_reason) finishReason = choice.finish_reason;
				if (chunk.usage) {
					usage = {
						inputTokens: chunk.usage.prompt_tokens ?? 0,
						outputTokens: chunk.usage.completion_tokens ?? 0,
					};
				}
			}
		} catch (err) {
			throw toProviderError(err);
		}

		const toolCalls: ProviderToolCall[] = [...pending.entries()]
			.sort(([a], [b]) => a - b)
			.map(([index, slot]) => ({
				id: slot.id || `call_${index}`,
				name: fromOpenAiFunctionName(slot.name),
				input: parseToolArguments(slot.args),
				...(slot.extra_content ? { extra_content: slot.extra_content } : {}),
			}));

		const assistantContent: LoopContentBlock[] = [
			...(text ? [{ type: "text" as const, text }] : []),
			...toolCalls.map((call) => ({
				type: "tool_use" as const,
				id: call.id,
				name: call.name,
				input: call.input,
				...(call.extra_content ? { extra_content: call.extra_content } : {}),
			})),
		];

		return {
			// 'length' manda (truncado = terminal); algunos servidores compatibles emiten
			// finish_reason 'stop' aun con tool calls — si hay tool calls, es tool_use.
			stopReason:
				finishReason === "length"
					? "max_tokens"
					: toolCalls.length > 0
						? "tool_use"
						: "end_turn",
			text,
			toolCalls,
			assistantContent,
			usage,
		};
	}
}
