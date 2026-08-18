// GET /api/siku/daily — S2 Daily Recommender (SIKU_SPEC.md §4.2, Fase 3).
// Recomendación diaria del atleta autenticado. Determinista per-day per-user: la
// primera request del día genera con T1 (fallback chain §5 en daily-recommender.ts);
// el resto del día se sirve de la caché diaria (memoria + Postgres, _lib/daily-cache.ts)
// con model_tier 'cached'.
//
// Node runtime (kb-loader lee ficheros) — NO añadir `export const runtime = 'edge'`.
//
// Degradaciones (decididas con el spec en la mano, ver Revision Log v1.11):
// - Sin ANTHROPIC_API_KEY → 503 tipado, MISMO patrón que /stream. No se sirve una
//   recomendación "de reglas": §4.2 solo contempla model_tier 'T1'|'cached' y A2
//   (PRODUCT_SPEC) prohíbe degradar calidad en silencio — mock-first se cumple en el
//   CLIENTE (MSW sirve el widget sin backend; el container cae al siku del dashboard).
// - Sin SIKU_DATABASE_URL → caché solo en memoria + telemetría no-op (patrón §11.1).
// - Sin SIKU_APPAPI_BASE_URL / AppApi caído → se genera sin snapshot (el prompt exige
//   honestidad: "sin datos de carga recientes") — jamás 500 por falta de datos.

import { selectModel } from "@tv/siku";
import {
	DailyGenerationError,
	buildDailySystemPrompt,
	dailyContextSignature,
	runDailyRecommendation,
} from "@tv/siku/daily";
import {
	GeminiProvider,
	NvidiaProvider,
	ProviderRequestError,
	resolveConfiguredProvider,
} from "@tv/siku/providers";
import type { SikuDailyResponse } from "@tv/siku/schemas";
import {
	handleAthleteGetProfile,
	handleCalendarGetUpcoming,
} from "@tv/siku/tools";
import { isAgentConfigSet, isKillSwitchOn } from "../_lib/admin-settings";
import { getAppApiToolContext } from "../_lib/app-api-proxy";
import { getLatestAthleteLoad } from "../_lib/athlete-load";
import {
	MissingJwtSecretError,
	SikuAuthError,
	requireSikuAuth,
} from "../_lib/auth";
import { handlePreflight, withCors } from "../_lib/cors";
import {
	type DailyCachePayload,
	getCachedDaily,
	getOrCreateDaily,
	saveDailyCache,
	todayUtc,
} from "../_lib/daily-cache";
import { getGeminiClient } from "../_lib/gemini-client";
import { getNvidiaClient } from "../_lib/nvidia-client";
import { getOpenModelSetup, getRoutingPolicyVersion } from "../_lib/open-model";
import {
	buildDailyPatternKey,
	findServableDailyPattern,
	persistCachedDailyTurn,
} from "../_lib/pattern-cache";
import { persistDailyTurn } from "../_lib/persistence";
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

export function OPTIONS(request: Request): Response {
	return handlePreflight(request);
}

function jsonWithCors(
	body: unknown,
	status: number,
	request: Request,
): Response {
	// La respuesta es per-usuario y va con Authorization: jamás cacheable por
	// intermediarios — la caché diaria es NUESTRA (servidor), no del navegador.
	return withCors(
		Response.json(body, {
			status,
			headers: { "Cache-Control": "private, no-store" },
		}),
		request,
	);
}

/** Deporte principal del snapshot podado de athlete.get_profile, si vino. */
function mainSportOf(profile: Record<string, unknown> | null): string | null {
	const sports = profile?.sports;
	if (!Array.isArray(sports)) return null;
	const main = sports.find((s) => (s as { main?: boolean }).main) ?? sports[0];
	const sport = (main as { sport?: unknown } | undefined)?.sport;
	return typeof sport === "string" ? sport : null;
}

export async function GET(request: Request): Promise<Response> {
	let auth: ReturnType<typeof requireSikuAuth>;
	try {
		auth = requireSikuAuth(request);
	} catch (err) {
		if (err instanceof SikuAuthError) {
			return jsonWithCors({ error: err.message }, 401, request);
		}
		if (err instanceof MissingJwtSecretError) {
			return jsonWithCors({ error: err.message }, 503, request);
		}
		throw err;
	}

	// §11: 20 requests/día por usuario — la caché hace que solo ~1 pague LLM. El hit de
	// cuota se registra antes de mirar la caché: el límite es de REQUESTS, no de tokens.
	const rateLimit = await checkRateLimit(
		rateLimitKey("daily", auth.userId),
		SIKU_RATE_LIMITS.daily.limit,
		SIKU_RATE_LIMITS.daily.windowMs,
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

	const day = todayUtc();

	// Caché diaria (memoria → Postgres): hit = 0 tokens, model_tier 'cached' (§4.2).
	const cached = await getCachedDaily(auth.userId, day);
	if (cached) {
		const response: SikuDailyResponse = { ...cached, model_tier: "cached" };
		return jsonWithCors(response, 200, request);
	}

	// Snapshot del atleta vía proxy AppApi (§9: Bearer del usuario VERBATIM, jamás la
	// BD de Pedro). Best-effort: cualquier fallo deja el campo a null y el modelo razona
	// "sin datos" — un AppApi caído no tumba la recomendación del día. Se obtiene ANTES
	// del single-flight porque el cortocircuito comunitario F5 necesita la firma; dos
	// requests concurrentes pueden pagar este GET dos veces (barato), el LLM sigue
	// protegido por el single-flight.
	const appApi = getAppApiToolContext(auth);
	const [profile, upcoming] = appApi
		? await Promise.all([
				handleAthleteGetProfile(appApi).catch(() => null),
				handleCalendarGetUpcoming(appApi, { days: 7 }).catch(() => null),
			])
		: [null, null];
	// [§9 ingesta] Carga real (forma/fatiga/TSB) del Postgres PROPIO de SIKU — el dato
	// que le faltaba a S2 para razonar de verdad. Independiente del AppApi (dominio de
	// SIKU, no de Pedro); null sin BD o sin ingesta → el prompt razona "sin datos".
	const load = await getLatestAthleteLoad(auth.userId);
	const athlete = { profile, upcoming, load };
	const signature = dailyContextSignature(athlete);
	const sport = mainSportOf(profile);
	const patternKey = buildDailyPatternKey(sport ?? "unknown", signature);

	// [F5] Cortocircuito comunitario: recomendación ya validada por la comunidad para
	// esta MISMA firma de contexto → se sirve a coste 0 (funciona incluso sin
	// ANTHROPIC_API_KEY, igual que el shortcut F3 de /stream) y alimenta la caché
	// per-user del día. model_tier 'cached' — semánticamente cierto y aditivo.
	const communityHit = await findServableDailyPattern({
		patternKey,
		systemPrompt: buildDailySystemPrompt(),
	});
	if (communityHit) {
		const turnId = globalThis.crypto.randomUUID();
		void persistCachedDailyTurn({
			userId: auth.userId,
			turnId,
			day,
			signature,
			hit: communityHit,
		});
		const payload: DailyCachePayload = {
			...communityHit.recommendation,
			generated_at: new Date().toISOString(),
			turn_id: turnId,
		};
		saveDailyCache(auth.userId, day, payload);
		const response: SikuDailyResponse = { ...payload, model_tier: "cached" };
		return jsonWithCors(response, 200, request);
	}

	// [§11] Presupuesto diario de tokens — tras las cachés (los hits son gratis) y
	// antes del proveedor. Mismo 429 + Retry-After a medianoche UTC que /stream.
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

	// [§13.5] Kill switch de administración (panel del back-office): apagado humano sin
	// redeploy — 503 antes de presupuestos/LLM. Fail-open (caché ~10s).
	if (await isKillSwitchOn()) {
		return jsonWithCors({ error: "SIKU_DISABLED_BY_ADMIN" }, 503, request);
	}

	// [§11] Circuit breaker de coste GLOBAL (todos los usuarios) — 503 si el servicio
	// agotó su presupuesto del día. Default OFF (SIKU_GLOBAL_DAILY_TOKEN_BUDGET).
	const globalBudget = await checkGlobalTokenBudget();
	if (!globalBudget.allowed) {
		return jsonWithCors(
			{ error: "SIKU no está disponible ahora mismo — reinténtalo más tarde" },
			503,
			request,
		);
	}

	// Fail-fast de configuración ANTES del single-flight (mismo 503 tipado que /stream).
	// [2026-08-18] Ninguno de los dos obligatorio por separado -- ver stream/route.ts.
	const geminiClient = getGeminiClient();
	const nvidiaClientForGate = getNvidiaClient();
	if (!geminiClient && !nvidiaClientForGate) {
		return jsonWithCors(
			{
				error:
					"SIKU no tiene ningún proveedor LLM configurado -- falta NVIDIA_API_KEY o GEMINI_API_KEY en apps/siku-service/.env.local",
			},
			503,
			request,
		);
	}

	try {
		const payload = await getOrCreateDaily(
			auth.userId,
			day,
			async (): Promise<DailyCachePayload> => {
				// T1 según router (§5: S2 daily siempre T1) — con policy v2 + envs del modelo
				// abierto, T1 resuelve al proveedor OpenAI-compatible, EXACTAMENTE como en S1.
				// T2 (destino del escalado §5) es siempre el proveedor base del tier, salvo que
				// agentConfig lo fije explícitamente (backoffice).
				const openModel = getOpenModelSetup();
				const geminiProvider = geminiClient ? new GeminiProvider(geminiClient) : null;
				const nvidiaClient = getNvidiaClient();
				const nvidiaProvider = nvidiaClient
					? new NvidiaProvider(nvidiaClient)
					: null;

				// El proveedor viaja CON cada modelo — antes solo se guardaba el nombre y
				// runDailyRecommendation siempre recibía geminiProvider a fuego (T2 ni
				// miraba t2Decision.provider), sin importar qué se hubiera configurado.
				const rawAgentConfig = await isAgentConfigSet();
				const agentConfig = rawAgentConfig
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

				const t1Decision = selectModel("T1", "daily_recommender", {
					policyVersion: getRoutingPolicyVersion(),
					openModelIds: openModel?.modelIds ?? null,
					agentConfig,
				});
				const t2Decision = selectModel("T2", "daily_recommender", {
					agentConfig,
				});

				const availableProviders = {
					gemini: geminiProvider,
					nvidia: nvidiaProvider,
					openaiCompatible: openModel?.provider ?? null,
				};

				const result = await runDailyRecommendation({
					t1: {
						provider: resolveConfiguredProvider(
							t1Decision.provider,
							availableProviders,
						),
						model: t1Decision.model,
						maxTokens: t1Decision.maxTokens,
					},
					t2: {
						provider: resolveConfiguredProvider(
							t2Decision.provider,
							availableProviders,
						),
						model: t2Decision.model,
						maxTokens: t2Decision.maxTokens,
					},
					today: day,
					athlete,
					signal: request.signal,
				});

				const turnId = globalThis.crypto.randomUUID();

				// Telemetría F1: siku_turns (surface propia) + usage_ledger. Fire-and-forget —
				// jamás bloquea ni rompe la respuesta (contrato de persistence.ts).
				void persistDailyTurn({
					userId: auth.userId,
					turnId,
					day,
					model: result.model,
					escalated: result.escalated,
					inputTokens: result.inputTokens,
					outputTokens: result.outputTokens,
					latencyMs: result.latencyMs,
					systemPrompt: result.systemPrompt,
					sport,
					recommendation: result.recommendation,
					// [F5] Firma + pattern_key comunitaria: lo que permite agregar señales
					// positivas de usuarios distintos POR PATRÓN en la promoción §3.2.
					contextSignature: signature,
					patternKey,
				});

				const fresh: DailyCachePayload = {
					...result.recommendation,
					generated_at: new Date().toISOString(),
					turn_id: turnId,
				};
				saveDailyCache(auth.userId, day, fresh);
				return fresh;
			},
		);

		const response: SikuDailyResponse = { ...payload, model_tier: "T1" };
		return jsonWithCors(response, 200, request);
	} catch (err) {
		if (err instanceof ProviderRequestError) {
			// Límite/sobrecarga del PROVEEDOR (no del usuario): temporalmente no disponible.
			const status = err.kind === "other" ? 502 : 503;
			console.error(
				"[siku] daily: fallo de proveedor —",
				err.kind,
				err.message,
			);
			return jsonWithCors(
				{
					error:
						"El modelo no está disponible ahora mismo — reinténtalo más tarde",
				},
				status,
				request,
			);
		}
		if (err instanceof DailyGenerationError) {
			console.error("[siku] daily:", err.message);
			return jsonWithCors(
				{ error: "No se pudo generar una recomendación válida hoy" },
				502,
				request,
			);
		}
		throw err;
	}
}
