// POST /api/siku/stream — main agentic SSE endpoint (S1 session_generator today;
// S3/S4 land with their own phases). SIKU_SPEC.md §4.1.
//
// Node runtime required (kb-loader.ts reads files via `fs`) — do NOT add
// `export const runtime = 'edge'` here.
//
// [v1.2] Moved out of apps/web into this standalone service (SIKU_SPEC.md §2.1) —
// callers are now cross-origin, hence the CORS handling (see ../_lib/cors.ts) that
// didn't exist when this route was same-origin.

import { decideInitialTier } from "@tv/siku";
import { buildSystemPrompt, buildSystemPromptParts } from "@tv/siku/prompt";
import {
	SessionBlockSchema,
	SikuContextSchema,
	type SikuMessage,
	SikuMessageSchema,
} from "@tv/siku/schemas";
import { createSseResponse, runSikuLoop } from "@tv/siku/streaming";
import { z } from "zod";
import { isAgentConfigSet, isKillSwitchOn } from "../_lib/admin-settings";
import { getAppApiToolContext } from "../_lib/app-api-proxy";
import { getLatestAthleteLoad } from "../_lib/athlete-load";
import { loadMemoryBlockForPrompt } from "../_lib/athlete-memory";
import {
	MissingJwtSecretError,
	SikuAuthError,
	requireSikuAuth,
} from "../_lib/auth";
import { handlePreflight, withCors } from "../_lib/cors";
import { getGeminiClient } from "../_lib/gemini-client";
import { getNvidiaClient } from "../_lib/nvidia-client";
import { getOpenModelSetup, getRoutingPolicyVersion } from "../_lib/open-model";
import {
	emitPatternCacheHit,
	findServablePattern,
	persistCachedTurn,
} from "../_lib/pattern-cache";
import { persistTurn } from "../_lib/persistence";
import {
	SIKU_RATE_LIMITS,
	checkRateLimit,
	rateLimitKey,
} from "../_lib/rate-limit";
import {
	checkDailyTokenBudget,
	checkGlobalTokenBudget,
} from "../_lib/token-budget";

export const runtime = "nodejs";

// Límite de tamaño del body (bytes) — un payload mayor se rechaza con 413 antes de
// parsear JSON. Complementa (no sustituye) los límites estructurales del schema.
const MAX_BODY_BYTES = 1_000_000;

/** Longitud máxima de cada texto individual (mensaje string o bloque `text`). */
const MAX_TEXT_CHARS = 10_000;

function textWithinLimit(content: SikuMessage["content"]): boolean {
	if (typeof content === "string") return content.length <= MAX_TEXT_CHARS;
	return content.every(
		(block) => block.type !== "text" || block.text.length <= MAX_TEXT_CHARS,
	);
}

// Límites estructurales sobre los schemas compartidos de @tv/siku (que se mantienen
// sin límites porque también valida el cliente): 40 mensajes ≈ el doble del máximo de
// 20 turnos que el cliente conserva (SIKU_SPEC.md §4.1); 50 bloques activos y 10k
// chars por texto están muy por encima de cualquier sesión real.
// [2026-08-18] Override de depuración: fija (modelo, proveedor) EXACTOS para esta
// request, saltándose el router y el agentConfig del backoffice -- lo necesita el harness
// de pruebas (siku-test-harness) para probar un modelo concreto sin SIKU_DATABASE_URL
// (sin ella el agentConfig del backoffice no persiste en local).
//
// [2026-08-19] BAJO LLAVE, y la llave está APAGADA por defecto. Sin el gate, esto sería
// un agujero de producto y de coste: cualquier cliente autenticado podría ignorar el
// modelo que un administrador fijó en el backoffice y pedir el modelo más caro del
// catálogo en cada turno. El requisito del producto es justo el contrario -- el modelo
// lo decide el backoffice. Con SIKU_ALLOW_MODEL_OVERRIDE sin fijar (el caso de cualquier
// despliegue real), el campo se IGNORA y el comportamiento es idéntico al de siempre.
const ModelOverrideSchema = z.object({
	model: z.string().min(1),
	provider: z.enum(["nvidia", "gemini", "openai-compatible"]),
});

/** Solo el literal 'true' abre la puerta. Cualquier otro valor (o su ausencia) la cierra. */
function isModelOverrideAllowed(): boolean {
	return process.env.SIKU_ALLOW_MODEL_OVERRIDE === "true";
}

const StreamRequestSchema = z.object({
	surface: z.enum(["session_generator", "plan_mutator", "monitoring_reader"]),
	messages: z
		.array(
			SikuMessageSchema.refine((m) => textWithinLimit(m.content), {
				message: `Cada texto debe tener como máximo ${MAX_TEXT_CHARS} caracteres`,
			}),
		)
		.max(40),
	context: SikuContextSchema.extend({
		activeSessionBlocks: z.array(SessionBlockSchema).max(50).optional(),
	}),
	modelOverride: ModelOverrideSchema.optional(),
});

export function OPTIONS(request: Request): Response {
	return handlePreflight(request);
}

export async function POST(request: Request): Promise<Response> {
	let auth: ReturnType<typeof requireSikuAuth>;
	try {
		auth = requireSikuAuth(request);
	} catch (err) {
		if (err instanceof SikuAuthError) {
			return withCors(
				Response.json({ error: err.message }, { status: 401 }),
				request,
			);
		}
		if (err instanceof MissingJwtSecretError) {
			// Fallo de configuración del despliegue, no del cliente.
			return withCors(
				Response.json({ error: err.message }, { status: 503 }),
				request,
			);
		}
		throw err;
	}

	const contentLength = Number(request.headers.get("content-length") ?? "0");
	if (contentLength > MAX_BODY_BYTES) {
		return withCors(
			Response.json(
				{ error: "Request body demasiado grande" },
				{ status: 413 },
			),
			request,
		);
	}

	// Un body que no es JSON haría lanzar a request.json() → 500 pelado de Next SIN
	// cabeceras CORS (el navegador ni podría leer el error). Se captura y se responde
	// 400 con CORS como cualquier otro error de validación.
	let rawBody: unknown;
	try {
		rawBody = await request.json();
	} catch {
		return withCors(
			Response.json({ error: "Body no es JSON válido" }, { status: 400 }),
			request,
		);
	}

	const body = StreamRequestSchema.safeParse(rawBody);
	if (!body.success) {
		return withCors(
			Response.json(
				{ error: "Invalid request body", issues: body.error.issues },
				{ status: 400 },
			),
			request,
		);
	}
	const { surface, messages, context, modelOverride } = body.data;
	if (context.userId !== auth.userId) {
		return withCors(
			Response.json(
				{ error: "userId del contexto no coincide con el token" },
				{ status: 403 },
			),
			request,
		);
	}

	// El hit de rate-limit se registra DESPUÉS de validar body + userId: un body basura
	// (que nunca llega al LLM) no debe consumir cuota del usuario.
	const rateLimit = await checkRateLimit(
		rateLimitKey("stream", auth.userId),
		SIKU_RATE_LIMITS.stream.limit,
		SIKU_RATE_LIMITS.stream.windowMs,
	);
	if (!rateLimit.allowed) {
		return withCors(
			Response.json(
				{ error: "Rate limit excedido" },
				{
					status: 429,
					headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
				},
			),
			request,
		);
	}

	// Prompt BASE (sin memoria): es el que alimenta kb_version y pattern_key. El bloque
	// de memoria F4 es per-usuario y NUNCA entra aquí — contaminaría la caché comunitaria
	// (cada usuario tendría un kb_version distinto y ningún patrón matchearía jamás).
	const systemPrompt = buildSystemPrompt(context, surface);

	// [F4, SIKU_LEARNING_SPEC.md §4.2] Bloque de memoria del atleta AUTENTICADO (1 SELECT
	// por PK). null salvo que el gate DPIA (SIKU_ATHLETE_MEMORY_ENABLED) esté encendido,
	// haya consent_at y algún fact supere seen>=3 — en cuyo caso el prompt que ve el LLM
	// lleva el bloque (≤300 tokens) al final.
	const memoryBlock = await loadMemoryBlockForPrompt(auth.userId);

	// [F3, SIKU_LEARNING_SPEC.md §3.3] Cortocircuito del pattern cache ANTES de decidir
	// tier y de tocar Anthropic — SOLO para generate de primer turno en S1 con pattern
	// key exacta, patrón `active` y kb_version vigente. Cualquier miss/error/kill-switch
	// (SIKU_PATTERN_CACHE=off) o ausencia de SIKU_DATABASE_URL sigue el camino LLM
	// normal intacto. El turno servido cuesta 0 tokens y se persiste con marca de origen
	// (model 'pattern-cache', tier 'cached') + usage_ledger.cache_hits++.
	// [F4] Con memoria activa para este usuario NO se sirve de caché: un patrón
	// comunitario ignora sus preferencias/restricciones — la personalización gana.
	const cachedPattern = memoryBlock
		? null
		: await findServablePattern({ surface, messages, context, systemPrompt });
	if (cachedPattern) {
		const turnId = globalThis.crypto.randomUUID();
		void persistCachedTurn({
			userId: auth.userId,
			surface,
			context,
			hit: cachedPattern,
			turnId,
		});
		const cacheResponse = createSseResponse(async (writer) => {
			emitPatternCacheHit(writer, cachedPattern, turnId);
		});
		return withCors(cacheResponse, request);
	}

	// [§11] Presupuesto diario de tokens del usuario, leído del usage_ledger. Se chequea
	// DESPUÉS del cortocircuito de caché (un hit es gratis y se sirve aunque el
	// presupuesto esté agotado) y ANTES de tocar el proveedor. 429 con Retry-After a
	// medianoche UTC — mismo formato que el rate-limit de requests.
	const budget = await checkDailyTokenBudget(auth.userId);
	if (!budget.allowed) {
		return withCors(
			Response.json(
				{ error: "Presupuesto diario de tokens agotado — vuelve mañana" },
				{
					status: 429,
					headers: { "Retry-After": String(budget.retryAfterSeconds) },
				},
			),
			request,
		);
	}

	// [§13.5] Kill switch de administración (siku_admin_settings, panel del back-office):
	// apagado humano de la generación sin redeploy. Junto al breaker global — mismo
	// criterio: no es culpa del usuario → 503. Fail-open (caché ~10s en admin-settings).
	if (await isKillSwitchOn()) {
		return withCors(
			Response.json({ error: "SIKU_DISABLED_BY_ADMIN" }, { status: 503 }),
			request,
		);
	}

	// [§11] Circuit breaker de coste GLOBAL: si el SERVICIO agotó su presupuesto diario de
	// tokens, se corta para TODOS (no es culpa del usuario → 503, no 429). Default OFF —
	// solo actúa con SIKU_GLOBAL_DAILY_TOKEN_BUDGET fijado.
	const globalBudget = await checkGlobalTokenBudget();
	if (!globalBudget.allowed) {
		return withCors(
			Response.json(
				{
					error: "SIKU no está disponible ahora mismo — reinténtalo más tarde",
				},
				{
					status: 503,
					headers: { "Retry-After": String(globalBudget.retryAfterSeconds) },
				},
			),
			request,
		);
	}

	// [F2, SIKU_LEARNING_SPEC.md §6.2] Tier inicial según la política versionada
	// (routing-policy.ts) — hereda la heurística de SIKU_SPEC.md §5 (primer turno → T2,
	// refine → T1). El escalado en fallo (Router v2 §6.1) vive dentro de runSikuLoop.
	const tier = decideInitialTier(surface, messages.length);

	// [Nivel 1, SIKU_LEARNING_SPEC.md §6.3] Modelo abierto OpenAI-compatible opcional:
	// solo cuenta con las 3 envs presentes Y SIKU_ROUTING_POLICY=v2 (selectModel exige
	// ambas). Sin ellas, openModel/policyVersion son inertes y el loop es el de siempre.
	// Se obtiene ANTES del guard de abajo porque también ES un proveedor: dejarlo fuera
	// del recuento hacía que un despliegue servido SOLO por el modelo abierto (vLLM
	// propio, Groq…) recibiera un 503 "falta NVIDIA_API_KEY" teniendo un proveedor sano.
	const openModel = getOpenModelSetup();
	const policyVersion = getRoutingPolicyVersion();

	// [2026-08-18] Ninguno es obligatorio por separado -- Nvidia es el proveedor base
	// (router.ts MODELS), Gemini y el modelo abierto son opcionales. Solo hace falta QUE
	// HAYA AL MENOS UNO: sin ninguno, 503 honesto en vez de exigir uno concreto.
	const geminiClient = getGeminiClient();
	const nvidiaClient = getNvidiaClient();
	if (!geminiClient && !nvidiaClient && !openModel) {
		return withCors(
			Response.json(
				{
					error:
						"SIKU no tiene ningún proveedor LLM configurado -- falta NVIDIA_API_KEY, GEMINI_API_KEY o la terna del modelo abierto (SIKU_OPEN_MODEL_BASE_URL + SIKU_OPEN_MODEL_ID_T1 + OPENAI_API_KEY) en apps/siku-service/.env.local",
				},
				{ status: 503 },
			),
			request,
		);
	}

	// [§9, SIKU_LEARNING_SPEC.md] Tools de lectura de datos reales: solo con
	// SIKU_APPAPI_BASE_URL configurada. El Bearer del usuario se reenvía verbatim al
	// AppApi; sin la env el contexto es null y los tools ni se registran en la surface.
	const appApi = getAppApiToolContext(auth);

	// [§9 ingesta] Contexto de datos PROPIOS de SIKU: registra el tool athlete.get_load
	// (lee la carga real del Postgres de SIKU). Canal separado del proxy AppApi; el lector
	// degrada a null sin BD (el handler responde "sin datos"). Se pasa siempre — el tool
	// solo se ofrece al modelo cuando este contexto está presente.
	const sikuData = { getLoad: () => getLatestAthleteLoad(auth.userId) };

	// Fetch configuracion de agente personalizada si está definida. El proveedor viaja
	// CON cada modelo (primary y cada fallback) — antes solo se guardaba el nombre y el
	// servicio siempre construía el turno contra Gemini, sin importar qué proveedor se
	// hubiera configurado en el backoffice (packages/siku/src/router.ts, selectModel).
	//
	// modelOverride (del harness) gana sobre el agentConfig del backoffice, pero SOLO si
	// el despliegue lo ha habilitado explícitamente (ver isModelOverrideAllowed). En un
	// despliegue normal el flag no está y el override se descarta aquí: manda el
	// backoffice, como debe ser.
	const overrideAllowed = modelOverride ? isModelOverrideAllowed() : false;
	if (modelOverride && !overrideAllowed) {
		console.warn(
			"[siku] stream: se recibió modelOverride pero SIKU_ALLOW_MODEL_OVERRIDE no está en 'true' — ignorado, manda la configuración del backoffice",
		);
	}
	const rawAgentConfig = await isAgentConfigSet();
	const agentConfig = overrideAllowed
		? {
				primary: modelOverride as NonNullable<typeof modelOverride>,
				fallbacks: [],
				maxTokens: 4096,
				priority: "harness-override",
			}
		: rawAgentConfig
			? {
					primary: rawAgentConfig.llm_primary,
					fallbacks: [
						rawAgentConfig.llm_fallback_1,
						rawAgentConfig.llm_fallback_2,
						rawAgentConfig.llm_fallback_3,
					].filter((x): x is NonNullable<typeof x> => !!x),
					maxTokens: rawAgentConfig.max_tokens_per_agent,
					priority: rawAgentConfig.priority,
				}
			: undefined;

	const response = createSseResponse(async (writer, signal) => {
		await runSikuLoop({
			geminiClient: geminiClient ?? undefined,
			nvidiaClient: nvidiaClient ?? undefined,
			openModel: openModel ?? undefined,
			policyVersion,
			agentConfig,
			appApi: appApi ?? undefined,
			sikuData,
			// El LLM ve el prompt CON memoria (si la hay), TROCEADO en prefijo estático
			// (cacheable) + volátil para el prompt caching de Anthropic. La persistencia de
			// abajo sigue usando el prompt base STRING para kb_version (bloque F4 arriba); el
			// troceado es byte-idéntico al string, así que kb_version/pattern_key no cambian.
			systemPrompt: buildSystemPromptParts(
				context,
				surface,
				memoryBlock ?? undefined,
			),
			context,
			messages,
			tier,
			writer,
			signal,
			// [F1, SIKU_LEARNING_SPEC.md §2.4] Telemetría del turno → siku_turns (incluye el
			// audit trail §12.3 en tool_calls) + usage_ledger (§11.1). Fire-and-forget:
			// persistTurn nunca lanza (catch+log interno) y sin SIKU_DATABASE_URL es no-op
			// — jamás bloquea ni rompe el stream.
			onTurnComplete: (summary) => {
				void persistTurn({
					userId: auth.userId,
					surface,
					context,
					messages,
					systemPrompt,
					summary,
				});
			},
		});
	});
	return withCors(response, request);
}
