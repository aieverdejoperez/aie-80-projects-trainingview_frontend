// POST /api/siku/mcp — S5 MCP Server (SIKU_SPEC.md §13). Expone SIKU como tool-server
// JSON-RPC 2.0 para la plataforma de monitoring / app externa. Service-to-service:
// autenticado con SIKU_MCP_SECRET (§13.2), NO con el JWT per-usuario del resto de rutas.
//
// Node runtime (los tools reutilizan el motor que lee KB por fs) — NO edge.
//
// Los 3 tools (§13.3) ENVUELVEN lógica ya existente, sin reimplementar:
//   - siku_athlete_load_summary → getLatestAthleteLoad (athlete_load, dominio propio).
//   - siku_daily_recommendation → cortocircuito comunitario F5 + runDailyRecommendation.
//   - siku_session_generate     → runSikuLoop drenado a resultado (outputBlocks del turno).
// Honestidad (misma degradación que /stream y /daily): sin NVIDIA_API_KEY ni
// GEMINI_API_KEY los dos tools de LLM devuelven un error JSON-RPC de "no disponible",
// no un resultado fingido.
//
// [Poll §13.4] MCP contempla poll para respuestas >30s. Hoy operamos en modo SÍNCRONO:
// load_summary es instantáneo; los tools de LLM completan en <30s o fallan rápido. El
// endpoint GET /api/siku/mcp/poll/{token} queda como fase posterior (Phase 6) — NO se
// implementa un stub que finja; cuando haga falta, se añade con un store de jobs real.

import { decideInitialTier, selectModel } from "@tv/siku";
import {
	DailyGenerationError,
	buildDailySystemPrompt,
	dailyContextSignature,
	runDailyRecommendation,
} from "@tv/siku/daily";
import { buildSystemPrompt } from "@tv/siku/prompt";
import {
	GeminiProvider,
	NvidiaProvider,
	ProviderRequestError,
	resolveConfiguredProvider,
} from "@tv/siku/providers";
import { type SikuContext, SportSlugSchema } from "@tv/siku/schemas";
import { SSEWriter, runSikuLoop } from "@tv/siku/streaming";
import type OpenAI from "openai";
import { isKillSwitchOn } from "../_lib/admin-settings";
import { getLatestAthleteLoad } from "../_lib/athlete-load";
import { handlePreflight, withCors } from "../_lib/cors";
import { getGeminiClient } from "../_lib/gemini-client";
import { getNvidiaClient } from "../_lib/nvidia-client";
import { getOpenModelSetup, getRoutingPolicyVersion } from "../_lib/open-model";
import {
	buildDailyPatternKey,
	findServableDailyPattern,
} from "../_lib/pattern-cache";
import { SIKU_RATE_LIMITS, checkRateLimit } from "../_lib/rate-limit";
import { checkMcpAuth } from "./auth";
import { buildLoadSummary } from "./load-summary";
import {
	JSON_RPC_ERRORS,
	type McpToolHandlers,
	McpToolUnavailableError,
	dispatchMcp,
	jsonRpcError,
	parseJsonRpcRequest,
} from "./protocol";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 1_000_000;
// Clave de rate-limit service-level (§11: el límite MCP es del servicio, no per-usuario).
const MCP_RATE_KEY = "siku:mcp:service";

export function OPTIONS(request: Request): Response {
	return handlePreflight(request);
}

/** SSEWriter desechable: drena runSikuLoop sin emitir a ningún cliente (modo síncrono). */
function discardingWriter(): SSEWriter {
	const noop = {
		enqueue() {},
		close() {},
		error() {},
	} as unknown as ReadableStreamDefaultController<Uint8Array>;
	return new SSEWriter(noop);
}

/**
 * [2026-08-18] Traduce la ausencia TOTAL de clientes LLM a un error MCP honesto — mismo
 * criterio que /stream y /daily (SIKU_LEARNING_SPEC.md §6.3): Nvidia y Gemini son cada
 * uno opcional por separado, pero hace falta que haya AL MENOS uno configurado.
 */
function requireAnyMcpClient(
	geminiClient: OpenAI | null,
	nvidiaClient: OpenAI | null,
): void {
	if (!geminiClient && !nvidiaClient) {
		throw new McpToolUnavailableError(
			"SIKU no está configurado para generar (falta NVIDIA_API_KEY o GEMINI_API_KEY).",
		);
	}
}

function buildHandlers(signal: AbortSignal): McpToolHandlers {
	return {
		// ── athlete_load_summary: lectura pura del Postgres propio (funciona sin key) ──
		siku_athlete_load_summary: async ({ user_id }) => {
			const load = await getLatestAthleteLoad(user_id);
			return buildLoadSummary(load);
		},

		// ── daily_recommendation: F5 comunitario (0 tokens) → si no, requiere key ──
		siku_daily_recommendation: async ({ user_id }) => {
			// [§13.5] Kill switch admin: apaga la generación también vía MCP (los tools de
			// LLM; load_summary es lectura pura y sigue funcionando).
			if (await isKillSwitchOn()) {
				throw new McpToolUnavailableError(
					"SIKU está desactivado por administración.",
				);
			}
			// MCP no porta Bearer de usuario → sin proxy AppApi (profile/upcoming null); la
			// carga propia sí se lee por user_id. El prompt razona "sin datos" donde falte.
			const load = await getLatestAthleteLoad(user_id);
			const athlete = { profile: null, upcoming: null, load };
			const signature = dailyContextSignature(athlete);
			const patternKey = buildDailyPatternKey("unknown", signature);

			const communityHit = await findServableDailyPattern({
				patternKey,
				systemPrompt: buildDailySystemPrompt(),
			});
			if (communityHit) {
				return { ...communityHit.recommendation, model_tier: "cached" };
			}

			const geminiClient = getGeminiClient();
			const nvidiaClient = getNvidiaClient();
			requireAnyMcpClient(geminiClient, nvidiaClient);
			const openModel = getOpenModelSetup();
			// El proveedor viaja CON cada modelo (mismo criterio que /daily) — antes T2
			// recibía geminiProvider a fuego sin mirar qué se hubiera decidido/configurado.
			const providers = {
				gemini: geminiClient ? new GeminiProvider(geminiClient) : null,
				nvidia: nvidiaClient ? new NvidiaProvider(nvidiaClient) : null,
				openaiCompatible: openModel?.provider ?? null,
			};
			const t1 = selectModel("T1", "daily_recommender", {
				policyVersion: getRoutingPolicyVersion(),
				openModelIds: openModel?.modelIds ?? null,
			});
			const t2 = selectModel("T2", "daily_recommender");
			try {
				const result = await runDailyRecommendation({
					t1: {
						provider: resolveConfiguredProvider(t1.provider, providers),
						model: t1.model,
						maxTokens: t1.maxTokens,
					},
					t2: {
						provider: resolveConfiguredProvider(t2.provider, providers),
						model: t2.model,
						maxTokens: t2.maxTokens,
					},
					today: new Date().toISOString().slice(0, 10),
					athlete,
					signal,
				});
				return { ...result.recommendation, model_tier: "T1" };
			} catch (err) {
				if (
					err instanceof ProviderRequestError ||
					err instanceof DailyGenerationError
				) {
					throw new McpToolUnavailableError(
						"El modelo no está disponible ahora mismo.",
					);
				}
				throw err;
			}
		},

		// ── session_generate: drena runSikuLoop → outputBlocks (IR). Requiere key ──
		siku_session_generate: async ({ prompt, sport, pool_length_m }) => {
			// [§13.5] Kill switch admin — mismo corte que en /stream y /daily.
			if (await isKillSwitchOn()) {
				throw new McpToolUnavailableError(
					"SIKU está desactivado por administración.",
				);
			}
			const geminiClient = getGeminiClient();
			const nvidiaClient = getNvidiaClient();
			requireAnyMcpClient(geminiClient, nvidiaClient);
			const sportSlug = SportSlugSchema.safeParse(sport);
			const context: SikuContext = {
				surface: "session_generator",
				userId: "mcp-service",
				sport: sportSlug.success ? sportSlug.data : "running",
				currentRoute: "",
			};
			const userText = pool_length_m
				? `${prompt}\n(piscina de ${pool_length_m} m)`
				: prompt;
			const systemPrompt = buildSystemPrompt(context, "session_generator");

			let outputBlocks: unknown[] | null = null;
			const openModel = getOpenModelSetup();
			await runSikuLoop({
				geminiClient: geminiClient ?? undefined,
				nvidiaClient: nvidiaClient ?? undefined,
				openModel: openModel ?? undefined,
				policyVersion: getRoutingPolicyVersion(),
				systemPrompt,
				context,
				messages: [{ role: "user", content: userText }],
				tier: decideInitialTier("session_generator", 1),
				writer: discardingWriter(),
				signal,
				onTurnComplete: (summary) => {
					if (summary.outputBlocks) outputBlocks = summary.outputBlocks;
				},
			});
			return { blocks: outputBlocks ?? [] };
		},
	};
}

export async function POST(request: Request): Promise<Response> {
	// 1) Auth service-to-service (fail-closed: sin secreto → 501).
	const auth = checkMcpAuth(
		request.headers.get("authorization"),
		process.env.SIKU_MCP_SECRET,
	);
	if (!auth.ok) {
		return withCors(
			Response.json({ error: auth.message }, { status: auth.status }),
			request,
		);
	}

	// 2) Rate-limit service-level (§11: 60/min para el servicio, no per-usuario).
	const rateLimit = await checkRateLimit(
		MCP_RATE_KEY,
		SIKU_RATE_LIMITS.mcp.limit,
		SIKU_RATE_LIMITS.mcp.windowMs,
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

	// 3) Body.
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
	let rawBody: unknown;
	try {
		rawBody = await request.json();
	} catch {
		return withCors(
			Response.json(
				jsonRpcError(
					null,
					JSON_RPC_ERRORS.PARSE_ERROR,
					"Body no es JSON válido",
				),
				{
					status: 200,
				},
			),
			request,
		);
	}

	// 4) Sobre JSON-RPC 2.0.
	const parsed = parseJsonRpcRequest(rawBody);
	if (!parsed.ok) {
		return withCors(
			Response.json(
				jsonRpcError(null, parsed.error.code, parsed.error.message),
				{ status: 200 },
			),
			request,
		);
	}

	// 5) Despacho. Los errores de tool viajan DENTRO del sobre JSON-RPC (HTTP 200), como
	// marca el protocolo — el status HTTP se reserva para fallos de transporte/auth.
	const response = await dispatchMcp(
		parsed.request,
		buildHandlers(request.signal),
	);
	return withCors(Response.json(response, { status: 200 }), request);
}
