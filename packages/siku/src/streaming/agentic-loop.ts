// Drives the LLM ↔ tool round-trip loop and streams SSE events. SIKU_SPEC.md §5/§6/§7.
//
// Frontend tools (executesOn: 'frontend') stop the loop after emitting a
// `tool_frontend` event — the client executes them (store mutation + user
// confirmation) and POSTs back with the full message history + the tool result
// appended (§6 "Client reconnection"/§9.2). This function does NOT poll or wait for
// that; it returns, and the Next.js route is called again for the next turn.
//
// Server tools (session.generate/refine/validate) run inline and the loop continues
// automatically without a network round-trip to the client.

import type OpenAI from "openai";
import type { z } from "zod";
import type { SystemPromptParts } from "../prompt/system-parts";
import { ProviderRequestError } from "../providers/errors";
import { GeminiProvider } from "../providers/gemini";
import { NvidiaProvider } from "../providers/nvidia";
import { resolveConfiguredProvider } from "../providers/resolve";
import type {
	LoopContentBlock,
	LoopMessage,
	ProviderTurn,
	SikuModelProvider,
} from "../providers/types";
import {
	type FailureKind,
	type TierResolutionOptions,
	decideFallback,
	selectModel,
} from "../router";
import type { RoutingPolicyVersion } from "../routing-policy";
import type { SikuMessage } from "../schemas/message.schema";
import type { SikuContext } from "../schemas/siku-context.schema";
import {
	AthleteGetLoadInputSchema,
	AthleteGetProfileInputSchema,
	AthleteGetZonesInputSchema,
	CalendarGetUpcomingInputSchema,
	MonitoringGetLoadMetricsInputSchema,
	PlatformInfoInputSchema,
	SessionGenerateInputSchema,
	SessionRefineInputSchema,
	SessionValidateInputSchema,
} from "../schemas/tool-input.schema";
import {
	type AppApiToolContext,
	type SikuDataToolContext,
	handleAthleteGetLoad,
	handleAthleteGetProfile,
	handleAthleteGetZones,
	handleCalendarGetUpcoming,
} from "../tools/athlete-data";
import { handlePlatformInfo } from "../tools/platform-info";
import {
	ATHLETE_DATA_TOOLS,
	SIKU_DATA_TOOLS,
	getToolsForSurface,
} from "../tools/registry";
import {
	handleSessionGenerate,
	handleSessionRefine,
	handleSessionValidate,
} from "../tools/session";
import type {
	ProviderName,
	SikuToolCallAudit,
	SikuToolDefinition,
	SikuTurnSummary,
	Tier,
} from "../types";
import type { SSEWriter } from "./sse";

const MAX_TOOL_ROUNDTRIPS = 8;

export interface RunSikuLoopOptions {
	/**
	 * [2026-08-18] Ya NO es obligatorio -- Nvidia es el proveedor base (router.ts
	 * MODELS), Gemini pasa a ser el opcional/respaldo (antes era al revés). El caller
	 * (stream/route.ts, daily/route.ts) garantiza con su propio 503 que al menos uno de
	 * los dos existe antes de invocar runSikuLoop.
	 */
	geminiClient?: OpenAI;
	/**
	 * Cliente NVIDIA NIM (NVIDIA_API_KEY, endpoint OpenAI-compatible) -- el proveedor
	 * base real hoy. Sin él, un slot que pida "nvidia" cae a Gemini con aviso en logs
	 * si Gemini está disponible (ver providers/resolve.ts); si ninguno lo está, el
	 * caller ya habrá devuelto 503 antes de llegar aquí.
	 */
	nvidiaClient?: OpenAI;
	/**
	 * [Nivel 1, SIKU_LEARNING_SPEC.md §6.3] Modelo abierto OpenAI-compatible opcional
	 * (Groq/Together/DeepInfra/vLLM). Lo inyecta el servicio cuando las 3 envs están
	 * (SIKU_OPEN_MODEL_BASE_URL + SIKU_OPEN_MODEL_ID + OPENAI_API_KEY); sin él — o con
	 * policy v1 — el loop es Anthropic puro, bit-a-bit el comportamiento de siempre.
	 */
	openModel?: {
		modelIds: { T1: string; T2: string };
		provider: SikuModelProvider;
	};
	/** [Nivel 1, §6.3] Versión activa de la routing policy (SIKU_ROUTING_POLICY). Default 1. */
	policyVersion?: RoutingPolicyVersion;
	/**
	 * Configuración dinámica de agente (desde el backoffice). El proveedor viaja CON
	 * cada modelo — primary y cada fallback son un par (modelo, proveedor), no un
	 * nombre de modelo suelto: así un fallback a un proveedor distinto de Gemini
	 * golpea de verdad su propio endpoint en vez de reutilizar el cliente de Gemini
	 * con un id de modelo que no reconoce.
	 */
	agentConfig?: {
		primary: { model: string; provider: ProviderName };
		fallbacks: Array<{ model: string; provider: ProviderName }>;
		maxTokens: number;
		priority: string;
	};
	/**
	 * [§9, SIKU_LEARNING_SPEC.md] Contexto de ejecución de los tools de LECTURA DE DATOS
	 * REALES (athlete.get_profile / athlete.get_zones / calendar.get_upcoming): base URL
	 * del AppApi + Bearer del usuario reenviado verbatim. Lo inyecta el servicio SOLO si
	 * SIKU_APPAPI_BASE_URL está configurada (mismo patrón que openModel §6.3). Sin él,
	 * esos tools NO se registran en la surface — el modelo ni los ve.
	 */
	appApi?: AppApiToolContext;
	/**
	 * [§9 ingesta] Contexto de lectura de datos PROPIOS de SIKU (hoy: athlete.get_load,
	 * la carga real del Postgres de SIKU). Canal SEPARADO de `appApi` a propósito: aquel
	 * proxya el AppApi de Pedro, este lee el store propio de SIKU. Lo inyecta el servicio
	 * cuando hay BD; sin él, `athlete.get_load` NO se registra — el modelo ni lo ve.
	 */
	sikuData?: SikuDataToolContext;
	/**
	 * System prompt para el modelo. Como `SystemPromptParts` (troceado) el adapter
	 * Anthropic marca el prefijo estático con cache_control (prompt caching, −90% input);
	 * como `string` va sin caché. En ambos casos el texto total es idéntico — kb_version y
	 * pattern_key se computan aparte, sobre el prompt base (ver stream/route.ts).
	 */
	systemPrompt: string | SystemPromptParts;
	context: SikuContext;
	messages: SikuMessage[];
	tier: Tier;
	writer: SSEWriter;
	signal: AbortSignal;
	/**
	 * [F1, SIKU_LEARNING_SPEC.md §2.4] Callback opcional con el resumen del turno
	 * (tokens, tool calls = audit trail §12.3, validador, blocks propuestos). El caller
	 * (siku-service) persiste en Postgres fire-and-forget; este loop NUNCA espera ni
	 * falla por él — un throw del callback se loggea y se traga.
	 */
	onTurnComplete?: (summary: SikuTurnSummary) => void;
}

function toLoopMessages(messages: SikuMessage[]): LoopMessage[] {
	return messages.map((m) => ({
		// The loop's neutral conversation has no 'tool' role — tool results travel as
		// user-role messages containing tool_result content blocks (SikuContentBlock and
		// LoopContentBlock share that Anthropic-Messages-API shape).
		role: m.role === "tool" ? "user" : m.role,
		content: m.content as LoopMessage["content"],
	}));
}

/**
 * [Nivel 1, §6.3] Resuelve tier → { decisión de modelo, adapter que la ejecuta }.
 * Si la decisión pide el proveedor abierto pero no está inyectado (configuración a
 * medias imposible en la práctica: selectModel solo lo devuelve cuando openModelId
 * existe), cae a Anthropic — fail-safe hacia el camino de siempre.
 */
function resolveTierProvider(
	tier: Tier,
	surface: SikuContext["surface"],
	options: RunSikuLoopOptions,
	geminiProvider: SikuModelProvider | null,
	nvidiaProvider: SikuModelProvider | null,
	agentFallbackIndex = 0,
): { decision: ReturnType<typeof selectModel>; provider: SikuModelProvider } {
	const resolution: TierResolutionOptions = {
		policyVersion: options.policyVersion,
		openModelIds: options.openModel?.modelIds ?? null,
		agentConfig: options.agentConfig
			? {
					...options.agentConfig,
					primary:
						agentFallbackIndex === 0
							? options.agentConfig.primary
							: (options.agentConfig.fallbacks[agentFallbackIndex - 1] ??
								options.agentConfig.primary),
				}
			: null,
	};
	const decision = selectModel(tier, surface, resolution);
	const provider = resolveConfiguredProvider(decision.provider, {
		gemini: geminiProvider,
		nvidia: nvidiaProvider,
		openaiCompatible: options.openModel?.provider ?? null,
	});
	return { decision, provider };
}

/**
 * [F2, SIKU_LEARNING_SPEC.md §6.1] Error tipado para distinguir "el modelo emitió un
 * tool input que no pasa Zod" (señal de CAPACIDAD del tier → cuenta para el escalado)
 * de cualquier otro fallo de ejecución del tool (que no escala).
 */
class MalformedToolInputError extends Error {}

/**
 * Valida el input de un server tool contra su schema Zod (registry.ts promete que la
 * validación estricta ocurre aquí, no en los JSON Schema que solo guían al modelo).
 * Si falla, lanza con un mensaje compacto de issues — el catch del loop lo convierte
 * en un tool_result con is_error para que el modelo se autocorrija.
 */
function parseToolInput<T>(
	name: string,
	schema: z.ZodType<T>,
	input: unknown,
): T {
	const parsed = schema.safeParse(input);
	if (parsed.success) return parsed.data;
	const issues = parsed.error.issues
		.slice(0, 8)
		.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
		.join("; ");
	throw new MalformedToolInputError(`Input inválido para "${name}": ${issues}`);
}

// [v1.2, SIKU_SPEC.md §12.5.1 LLM06 Excessive Agency] Defense-in-depth: the Anthropic
// API already constrains which tool names the model can emit (only those in the
// `tools` array built from getToolsForSurface — see runSikuLoop below), so this
// second check is redundant in normal operation. It exists so a future bug (registry.ts
// and this switch drifting out of sync, a new surface added without updating one of
// them) fails closed with a clear error instead of silently executing a tool the
// surface was never meant to expose.
async function runServerTool(
	name: string,
	input: unknown,
	context: SikuContext,
	toolDefsByName: Map<string, SikuToolDefinition>,
	appApi: AppApiToolContext | undefined,
	sikuData: SikuDataToolContext | undefined,
): Promise<unknown> {
	const def = toolDefsByName.get(name);
	if (!def || def.executesOn !== "server") {
		throw new Error(
			`Tool "${name}" is not a registered server tool for surface "${context.surface}"`,
		);
	}

	// [§9] Guardia de los tools de datos: sin contexto AppApi no están registrados
	// (toolDefsByName ya lo impide), pero esta segunda comprobación hace fail-closed
	// cualquier drift futuro entre registro y ejecución — mismo espíritu que el check
	// LLM06 de arriba.
	const requireAppApi = (): AppApiToolContext => {
		if (!appApi) {
			throw new Error(
				`Tool "${name}" requiere el contexto AppApi y el loop no lo recibió`,
			);
		}
		return appApi;
	};

	switch (name) {
		case "session.generate":
			return handleSessionGenerate(
				parseToolInput(name, SessionGenerateInputSchema, input),
			);
		case "session.refine":
			return handleSessionRefine(
				parseToolInput(name, SessionRefineInputSchema, input),
			);
		case "session.validate":
			return handleSessionValidate(
				parseToolInput(name, SessionValidateInputSchema, input),
			);
		case "platform.info":
			// Determinista, sin LLM interno: sirve la sección del KB platform-guide.md.
			// Mismo patrón F1: Zod estricto antes de ejecutar; queda en telemetry.toolCalls
			// (audit trail §12.3) como cualquier otro tool del turno.
			return handlePlatformInfo(
				parseToolInput(name, PlatformInfoInputSchema, input),
			);
		// [§9] Lectura de datos reales — async: proxy al AppApi con el Bearer verbatim,
		// timeout corto y salida podada (athlete-data.ts). Un fallo del proxy lanza un
		// Error normal (no MalformedToolInputError): tool_result is_error compacto, el
		// modelo sigue sin ese dato y el fallo NO cuenta para el escalado de tier.
		case "athlete.get_profile":
			parseToolInput(name, AthleteGetProfileInputSchema, input ?? {});
			return handleAthleteGetProfile(requireAppApi());
		case "athlete.get_zones":
			return handleAthleteGetZones(
				requireAppApi(),
				parseToolInput(name, AthleteGetZonesInputSchema, input),
			);
		case "calendar.get_upcoming":
			return handleCalendarGetUpcoming(
				requireAppApi(),
				parseToolInput(name, CalendarGetUpcomingInputSchema, input ?? {}),
			);
		// [§9 ingesta] Lectura de la carga PROPIA de SIKU (no proxy AppApi): usa el contexto
		// sikuData inyectado. Sin input. Fail-closed igual que los tools AppApi si el loop no
		// recibió el contexto (no debería: el tool solo se registra con sikuData presente).
		case "athlete.get_load":
			parseToolInput(name, AthleteGetLoadInputSchema, input ?? {});
			if (!sikuData) {
				throw new Error(
					`Tool "${name}" requiere el contexto sikuData y el loop no lo recibió`,
				);
			}
			return handleAthleteGetLoad(sikuData);
		// [S4, §7.3] Lectura de forma/fatiga del Monitoring Reader — reutiliza el data-path de
		// athlete.get_load (misma tabla athlete_load). A diferencia de aquél, se ofrece SIEMPRE
		// en monitoring_reader: sin sikuData (sin BD) devuelve el marcador honesto "sin datos"
		// en vez de fallar, para que el Q&A de la surface siga siendo utilizable.
		case "monitoring.get_load_metrics":
			parseToolInput(name, MonitoringGetLoadMetricsInputSchema, input ?? {});
			return sikuData
				? handleAthleteGetLoad(sikuData)
				: {
						available: false,
						note: "sin datos de carga recientes para este atleta",
					};
		default:
			throw new Error(
				`Unknown server tool for surface "${context.surface}": ${name}`,
			);
	}
}

/** Telemetría mutable que el loop rellena y el finally convierte en SikuTurnSummary. */
interface TurnTelemetry {
	turnId: string;
	startedAt: number;
	inputTokens: number;
	outputTokens: number;
	toolCalls: SikuToolCallAudit[];
	validatorErrors: number;
	validatorWarnings: number;
	outputBlocks: unknown[] | null;
	roundsCompleted: number;
	/** [F2, §6.1] true si Router v2 escaló de tier durante el turno. */
	escalated: boolean;
	/** Modelo de la última ronda ejecutada (tras escalado difiere del tier inicial). */
	finalModel: string;
}

/**
 * [F2, §6.1] ¿La salida de session.generate/refine dejó la propuesta en rojo? Cuenta
 * como fallo `validator_red` para el escalado (generate expone `is_compilable`; refine
 * no lo trae, así que se deriva de los warnings con severity 'error' en ambos casos).
 */
function sessionOutputHasValidatorErrors(
	name: string,
	output: unknown,
): boolean {
	if (name !== "session.generate" && name !== "session.refine") return false;
	if (!output || typeof output !== "object") return false;
	const record = output as { warnings?: Array<{ severity?: string }> };
	return (
		Array.isArray(record.warnings) &&
		record.warnings.some((w) => w?.severity === "error")
	);
}

/**
 * Extrae señal de calidad de la salida de los server tools de sesión: counts del
 * validador (del ÚLTIMO generate/refine/validate — el estado de la propuesta final)
 * y el snapshot de blocks propuesto (SIKU_LEARNING_SPEC.md §2.4 `output_blocks`).
 */
function captureSessionToolOutput(
	name: string,
	output: unknown,
	telemetry: TurnTelemetry,
): void {
	if (!output || typeof output !== "object") return;
	const record = output as {
		blocks?: unknown[];
		warnings?: Array<{ severity?: string }>;
		validations?: Array<{ severity?: string }>;
	};
	const validations = record.warnings ?? record.validations;
	if (Array.isArray(validations)) {
		telemetry.validatorErrors = validations.filter(
			(v) => v?.severity === "error",
		).length;
		telemetry.validatorWarnings = validations.filter(
			(v) => v?.severity === "warning",
		).length;
	}
	if (
		(name === "session.generate" || name === "session.refine") &&
		Array.isArray(record.blocks)
	) {
		telemetry.outputBlocks = record.blocks;
	}
}

function toTurnSummary(telemetry: TurnTelemetry, tier: Tier): SikuTurnSummary {
	const toolNames = telemetry.toolCalls.map((t) => t.name);
	const requestKind = toolNames.includes("session.refine")
		? "refine"
		: toolNames.includes("session.generate")
			? "generate"
			: "qa";
	return {
		turnId: telemetry.turnId,
		requestKind,
		// Tier INICIAL de la política + escalated: así la tasa de escalado por tier queda
		// consultable en siku_turns (§6.2); `model` es el modelo FINAL que respondió.
		tier,
		model: telemetry.finalModel,
		escalated: telemetry.escalated,
		inputTokens: telemetry.inputTokens,
		outputTokens: telemetry.outputTokens,
		latencyMs: Date.now() - telemetry.startedAt,
		toolCalls: telemetry.toolCalls,
		validatorErrors: telemetry.validatorErrors,
		validatorWarnings: telemetry.validatorWarnings,
		outputBlocks: telemetry.outputBlocks,
	};
}

export async function runSikuLoop(options: RunSikuLoopOptions): Promise<void> {
	const { tier, context } = options;
	const { model } = selectModel(tier, context.surface, {
		policyVersion: options.policyVersion,
		openModelIds: options.openModel?.modelIds ?? null,
	});
	const telemetry: TurnTelemetry = {
		// [F1] turnId por invocación del loop (un POST /stream = un turno). Viaja en cada
		// evento SSE `metadata` y ancla el feedback del cliente + la fila de siku_turns.
		turnId: globalThis.crypto.randomUUID(),
		startedAt: Date.now(),
		inputTokens: 0,
		outputTokens: 0,
		toolCalls: [],
		validatorErrors: 0,
		validatorWarnings: 0,
		outputBlocks: null,
		roundsCompleted: 0,
		escalated: false,
		finalModel: model,
	};

	try {
		await runSikuLoopRounds(options, telemetry);
	} catch (err) {
		// [2026-08-19] Los fallos de proveedor que ocurren DENTRO de la ronda ya se
		// traducen y se emiten allí. Este catch cubre los que se lanzan ANTES de entrar en
		// el try de la ronda — sobre todo la resolución inicial del par (modelo, proveedor)
		// en resolveTierProvider, que lanza cuando el proveedor pedido no tiene cliente
		// inyectado. Sin él, ese caso escapaba hasta el handler genérico de la ruta y salía
		// como "Error interno del servicio Siku": el mismo mensaje engañoso que el resto de
		// este commit quita, colándose por la única puerta que quedaba abierta.
		if (err instanceof ProviderRequestError) {
			console.error(
				"[siku] agentic-loop: no se pudo resolver un proveedor utilizable",
				err.cause ?? err,
			);
			options.writer.send({
				type: "error",
				code: "PROVIDER_UNAVAILABLE",
				message:
					"El proveedor LLM configurado no está disponible. No es un problema de tu " +
					"mensaje: falta su API key en el entorno, o el modelo configurado en el " +
					"backoffice apunta a un proveedor que este despliegue no tiene.",
			});
			return;
		}
		throw err;
	} finally {
		// Sin al menos una respuesta del modelo no hay turno que contabilizar (p. ej.
		// provider error inmediato con 0 tokens) — evita filas vacías en siku_turns.
		if (options.onTurnComplete && telemetry.roundsCompleted > 0) {
			try {
				options.onTurnComplete(toTurnSummary(telemetry, tier));
			} catch (err) {
				// La persistencia jamás rompe el stream (SIKU_LEARNING_SPEC.md §2.4).
				console.error(
					"[siku] agentic-loop: onTurnComplete falló (ignorado)",
					err,
				);
			}
		}
	}
}

async function runSikuLoopRounds(
	options: RunSikuLoopOptions,
	telemetry: TurnTelemetry,
): Promise<void> {
	const { systemPrompt, context, writer, signal } = options;
	// [§9] Los tools de datos reales SOLO entran en la surface con el contexto AppApi
	// inyectado (SIKU_APPAPI_BASE_URL en el servicio): sin él, ni aparecen en el array
	// `tools` que ve el modelo — comportamiento actual bit-a-bit.
	// [§9] Tools de datos que solo entran con su contexto inyectado: los de proxy AppApi
	// con `appApi` (SIKU_APPAPI_BASE_URL), y athlete.get_load con `sikuData` (BD propia).
	// Sin cada contexto, sus tools ni aparecen en el array que ve el modelo.
	const toolDefs = [
		...getToolsForSurface(context.surface),
		...(options.appApi ? ATHLETE_DATA_TOOLS : []),
		// athlete.get_load (S1) se inyecta lazy con sikuData; monitoring_reader (S4) NO lo
		// recibe por aquí — expone su propio monitoring.get_load_metrics en TOOLS_BY_SURFACE
		// (misma lectura de athlete_load, sin duplicar el tool en esa surface).
		...(options.sikuData && context.surface !== "monitoring_reader"
			? SIKU_DATA_TOOLS
			: []),
	];
	const toolDefsByName = new Map(toolDefs.map((t) => [t.name, t]));

	// [Nivel 1, §6.3] Adapter Gemini sobre el cliente inyectado — envuelve el
	// messages.stream de siempre sin cambiar ni un parámetro (ver providers/gemini.ts).
	// [2026-08-18] Ahora opcional: sin GEMINI_API_KEY, geminiProvider es null y
	// resolveConfiguredProvider ya sabe manejarlo (providers/resolve.ts).
	const geminiProvider: SikuModelProvider | null = options.geminiClient
		? new GeminiProvider(options.geminiClient)
		: null;
	// Adapter NVIDIA NIM — solo si el servicio inyectó un cliente (NVIDIA_API_KEY
	// presente). [2026-08-19] Sin él, una decisión que pida "nvidia" YA NO cae a otro
	// proveedor en silencio: resolveConfiguredProvider lanza ProviderRequestError a
	// propósito (mandar el model id de un proveedor a otro no puede funcionar), y el
	// escalado de tier de más abajo produce una decisión coherente. El comentario
	// anterior decía "cae a Gemini, nunca revienta el turno" y dejó de ser cierto.
	const nvidiaProvider: SikuModelProvider | null = options.nvidiaClient
		? new NvidiaProvider(options.nvidiaClient)
		: null;

	// [F2, SIKU_LEARNING_SPEC.md §6.1] Router v2: tier/model son MUTABLES dentro del
	// turno. El 1er fallo de un tipo se devuelve al modelo como tool_result is_error
	// (autocorrección en el mismo tier); al 2º fallo del mismo tipo, decideFallback
	// escala y la SIGUIENTE ronda rehace la llamada con el modelo del tier superior
	// (la conversación se conserva — solo cambian modelo/proveedor de la próxima ronda,
	// lo que con el modelo abierto en T1 implica cruzar de proveedor hacia Anthropic).
	let currentTier = options.tier;
	let agentFallbackIndex = 0;
	let { decision, provider } = resolveTierProvider(
		currentTier,
		context.surface,
		options,
		geminiProvider,
		nvidiaProvider,
		agentFallbackIndex,
	);
	const failuresByKind: Record<FailureKind, number> = {
		malformed_tool_input: 0,
		validator_red: 0,
		provider_error: 0,
	};

	let conversation = toLoopMessages(options.messages);

	for (let round = 0; round < MAX_TOOL_ROUNDTRIPS; round++) {
		if (signal.aborted) return;

		let turn: ProviderTurn;
		try {
			turn = await provider.streamTurn({
				model: decision.model,
				maxTokens: decision.maxTokens,
				system: systemPrompt,
				messages: conversation,
				tools: toolDefs,
				signal,
				onTextDelta: (delta) => writer.send({ type: "text_delta", delta }),
			});
		} catch (err) {
			// Cliente desconectado (abort) — nadie escucha, no emitir nada.
			if (signal.aborted) return;

			// [Nivel 1, §6.3] Resiliencia: un fallo de PROVEEDOR no mata el turno mientras
			// quede un tier por encima — se escala y se rehace la ronda con OTRO modelo.
			//
			// [2026-08-19] Esta condición ha ido y vuelto, así que queda escrito el porqué.
			// Original: `provider.name !== "gemini"` (Gemini era el proveedor base). Al pasar
			// la base a Nvidia lo estreché a `=== "openai-compatible"` razonando que un fallo
			// de Nvidia sería la misma key rota en los tres tiers. Ese razonamiento SOLO vale
			// para errores de credencial, y de paso dejaba la rama muerta en el despliegue por
			// defecto (con policy v1 `provider.name` nunca es "openai-compatible"), matando
			// también la métrica `telemetry.escalated`.
			//
			// Los fallos que SÍ se arreglan cambiando de modelo son justo los más probables:
			// modelo retirado por el proveedor, 429/overloaded de ese NIM concreto, o un
			// modelo que no soporta tool-calling. Por eso ahora escala para cualquier
			// proveedor y se excluye únicamente lo que otro modelo no puede arreglar.
			const errorKind =
				err instanceof ProviderRequestError ? err.kind : "other";
			// rate_limit/overloaded del proveedor entero se manejan abajo con su propio
			// mensaje al cliente; aquí interesa el resto, que sí puede ser cosa del modelo.
			const escalationCouldHelp = errorKind === "other";
			if (escalationCouldHelp && currentTier !== "T3" && !options.agentConfig) {
				console.error(
					`[siku] agentic-loop: el proveedor '${provider.name}' falló — escalando de tier para reintentar con otro modelo`,
					err instanceof ProviderRequestError ? (err.cause ?? err) : err,
				);
				currentTier = currentTier === "T1" ? "T2" : "T3";
				({ decision, provider } = resolveTierProvider(
					currentTier,
					context.surface,
					options,
					geminiProvider,
					nvidiaProvider,
					agentFallbackIndex,
				));
				telemetry.escalated = true;
				continue;
			}
			if (options.agentConfig && err instanceof ProviderRequestError) {
				// Fallback custom en caso de provider error para custom agents
				if (agentFallbackIndex < options.agentConfig.fallbacks.length) {
					agentFallbackIndex++;
					console.warn(
						`[siku] agentic-loop: Provider error, escalando a fallback ${agentFallbackIndex}`,
					);
					({ decision, provider } = resolveTierProvider(
						currentTier,
						context.surface,
						options,
						geminiProvider,
						nvidiaProvider,
						agentFallbackIndex,
					));
					telemetry.escalated = true;
					continue;
				}
			}

			if (err instanceof ProviderRequestError) {
				if (err.kind === "rate_limit") {
					writer.send({
						type: "error",
						code: "PROVIDER_RATE_LIMIT",
						message:
							"El proveedor LLM devolvió rate limit. Inténtalo de nuevo en unos segundos.",
					});
					return;
				}
				if (err.kind === "overloaded") {
					writer.send({
						type: "error",
						code: "PROVIDER_OVERLOADED",
						message:
							"El proveedor LLM está sobrecargado temporalmente. Inténtalo más tarde.",
					});
					return;
				}

				// [2026-08-19] Un fallo del PROVEEDOR no es un error interno de SIKU, y
				// llamarlo así manda a la persona a buscar la avería donde no está. Caso
				// real: con la NVIDIA_API_KEY sin el permiso "Public API Endpoints", cada
				// turno moría con "Error interno del servicio Siku" — el servicio sabía
				// perfectamente que era un 403 del proveedor y aun así no lo decía.
				//
				// Se emite el código HTTP de arriba (no el cuerpo): un status no es dato
				// sensible y convierte un fallo opaco en uno diagnosticable — 403 apunta a
				// credencial/permisos, 404 a modelo inexistente o retirado. El detalle
				// crudo sigue quedándose solo en los logs del servidor.
				const upstreamStatus =
					typeof (err.cause as { status?: unknown } | undefined)?.status ===
					"number"
						? (err.cause as { status: number }).status
						: null;
				console.error(
					`[siku] agentic-loop: el proveedor '${provider.name}' falló con el modelo '${decision.model}'`,
					err.cause ?? err,
				);
				writer.send({
					type: "error",
					code: "PROVIDER_UNAVAILABLE",
					message:
						`El proveedor LLM rechazó la petición${upstreamStatus ? ` (HTTP ${upstreamStatus})` : ""}. ` +
						"No es un problema de tu mensaje: es la configuración del proveedor. " +
						(upstreamStatus === 403 || upstreamStatus === 401
							? "Un 401/403 casi siempre es la API key sin permisos de inferencia."
							: upstreamStatus === 404
								? "Un 404 suele ser un modelo que no existe o que el proveedor ya retiró."
								: "Revisa la API key y el modelo configurado."),
				});
				return;
			}
			// Cualquier otra cosa SÍ es un fallo nuestro: no se filtra el mensaje crudo.
			console.error(
				"[siku] agentic-loop: fallo interno en la llamada al modelo",
				err,
			);
			writer.send({
				type: "error",
				code: "INTERNAL",
				message: "Error interno del servicio Siku.",
			});
			return;
		}

		if (turn.text) writer.send({ type: "text_done", text: turn.text });

		telemetry.roundsCompleted++;
		telemetry.inputTokens += turn.usage.inputTokens;
		telemetry.outputTokens += turn.usage.outputTokens;
		telemetry.finalModel = decision.model;

		writer.send({
			type: "metadata",
			model: decision.model,
			tier: currentTier,
			inputTokens: turn.usage.inputTokens,
			outputTokens: turn.usage.outputTokens,
			turnId: telemetry.turnId,
			// [F2, §6.1] Solo se emite cuando el turno ya escaló — cambio aditivo.
			...(telemetry.escalated ? { escalated: true } : {}),
		});

		if (turn.stopReason === "max_tokens") {
			// Respuesta truncada por el límite de tokens: los bloques/tool calls estarían
			// incompletos — es un error terminal, nunca un `done` "exitoso".
			writer.send({
				type: "error",
				code: "MAX_TOKENS",
				message:
					"La respuesta del modelo se truncó por el límite de tokens y quedó incompleta. Prueba con una petición más acotada.",
			});
			return;
		}

		if (turn.stopReason !== "tool_use") {
			writer.send({ type: "done" });
			return;
		}

		conversation = [
			...conversation,
			{ role: "assistant", content: turn.assistantContent },
		];

		const serverResults: LoopContentBlock[] = [];
		let hitFrontendTool = false;

		for (const call of turn.toolCalls) {
			const def = toolDefsByName.get(call.name);
			writer.send({
				type: "tool_call",
				id: call.id,
				name: call.name,
				input: call.input,
			});
			// Audit trail §12.3 (SIKU_SPEC.md): toda tool call del turno, server y frontend.
			telemetry.toolCalls.push({
				name: call.name,
				ts: new Date().toISOString(),
			});

			if (def?.executesOn === "frontend") {
				writer.send({
					type: "tool_frontend",
					id: call.id,
					name: call.name,
					input: call.input,
				});
				hitFrontendTool = true;
				continue;
			}

			try {
				const output = await runServerTool(
					call.name,
					call.input,
					context,
					toolDefsByName,
					options.appApi,
					options.sikuData,
				);
				captureSessionToolOutput(call.name, output, telemetry);
				// [F2, §6.1] Propuesta en rojo (generate/refine con errores del validador):
				// cuenta como fallo de capacidad del tier aunque el tool ejecutara sin lanzar.
				if (sessionOutputHasValidatorErrors(call.name, output)) {
					failuresByKind.validator_red++;
				}
				writer.send({
					type: "tool_result",
					tool_call_id: call.id,
					output,
					isError: false,
				});
				serverResults.push({
					type: "tool_result",
					tool_use_id: call.id,
					content: JSON.stringify(output),
				});
			} catch (err) {
				// [F2, §6.1] Solo el input Zod inválido señala falta de capacidad del modelo;
				// otros errores de ejecución del tool no escalan.
				if (err instanceof MalformedToolInputError) {
					failuresByKind.malformed_tool_input++;
				}
				const message =
					err instanceof Error ? err.message : "Unknown tool error";
				writer.send({
					type: "tool_result",
					tool_call_id: call.id,
					output: { error: message },
					isError: true,
				});
				serverResults.push({
					type: "tool_result",
					tool_use_id: call.id,
					content: JSON.stringify({ error: message }),
					is_error: true,
				});
			}
		}

		if (hitFrontendTool) {
			// Client must execute the frontend tool(s) and POST back to continue — §9.2/§6.
			return;
		}

		conversation = [...conversation, { role: "user", content: serverResults }];

		// [F2, §6.1] Escalado: al 2º fallo acumulado del mismo tipo en el tier actual,
		// decideFallback sube de tier y la siguiente ronda reintenta con el modelo nuevo.
		// El contador del tipo escalado se resetea para que el tier superior tenga sus
		// propios 2 intentos antes de volver a escalar (T2 → T3). Con el modelo abierto
		// sirviendo T1 (Nivel 1, §6.3), este mismo salto CRUZA de proveedor hacia el
		// proveedor base del tier (routing-policy.allowsOpenModelForTier).
		for (const kind of ["malformed_tool_input", "validator_red"] as const) {
			if (options.agentConfig) {
				// Agente personalizado: no hay jerarquía de tiers que escalar, así que el
				// escalado avanza por la lista de fallbacks de agentConfig — resolveTierProvider
				// resuelve el (modelo, proveedor) real de ese slot, no solo el nombre.
				if (
					failuresByKind[kind] >= 2 &&
					agentFallbackIndex < options.agentConfig.fallbacks.length
				) {
					agentFallbackIndex++;
					({ decision, provider } = resolveTierProvider(
						currentTier,
						context.surface,
						options,
						geminiProvider,
						nvidiaProvider,
						agentFallbackIndex,
					));
					failuresByKind[kind] = 0;
					telemetry.escalated = true;
					break;
				}
			} else {
				const nextTier = decideFallback(
					currentTier as Tier,
					kind,
					failuresByKind[kind],
				);
				if (nextTier) {
					currentTier = nextTier as Tier;
					({ decision, provider } = resolveTierProvider(
						currentTier,
						context.surface,
						options,
						geminiProvider,
						nvidiaProvider,
						agentFallbackIndex,
					));
					failuresByKind[kind] = 0;
					telemetry.escalated = true;
					break;
				}
			}
		}
	}

	writer.send({
		type: "error",
		code: "MAX_TOOL_ROUNDTRIPS",
		message: `Se alcanzó el límite de ${MAX_TOOL_ROUNDTRIPS} llamadas a herramientas sin resolución.`,
	});
}
