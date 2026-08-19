// GET /api/siku/models — catálogo de modelos del proveedor + diagnóstico de credencial.
//
// [2026-08-18] Nace de un problema real: NVIDIA expone `GET /v1/models` de forma
// PÚBLICA (devuelve 200 sin ninguna Authorization — medido con curl), así que "puedo
// listar modelos" NO demuestra que la API key sirva. La única forma de saber si una key
// funciona de verdad para chat es INTENTAR una inferencia: NVIDIA devuelve exactamente
// el mismo `403 {"detail":"Authorization failed"}` para una key caducada, una revocada,
// una sin créditos y una inventada de cero — no hay endpoint de validación ni de saldo.
//
// Por eso esta ruta hace DOS cosas y no solo una:
//   1) lista el catálogo real del proveedor (para el selector de modelo del cliente), y
//   2) sondea la credencial con la inferencia más barata posible (1 token) y traduce el
//      resultado a un diagnóstico legible — de modo que la UI pueda decir "la key está
//      rechazada" en vez de dejar al usuario creyendo que funciona porque salen modelos.
//
// Node runtime (coherente con el resto de rutas del servicio) — NO edge.

import { selectModel } from "@tv/siku";
import { handlePreflight, withCors } from "../_lib/cors";
import {
	MissingJwtSecretError,
	SikuAuthError,
	requireSikuAuth,
} from "../_lib/auth";
import {
	SIKU_RATE_LIMITS,
	checkRateLimit,
	rateLimitKey,
} from "../_lib/rate-limit";

export const runtime = "nodejs";

const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";

/**
 * Modelo con el que se sondea la credencial: el T1 del router, NO una constante propia.
 *
 * [2026-08-19] Punto único a propósito, y nace de un fallo real mío: la primera versión
 * hardcodeaba `meta/llama-3.2-1b-instruct` "por ser el más pequeño" -- y resulta que trae
 * `Deprecation: 2026-08-26`, la MISMA fecha por la que en este mismo commit se sacaron
 * otros dos modelos de router.ts. Es decir: el endpoint cuyo trabajo es decir la verdad
 * sobre la credencial iba a empezar a mentir el 26/08, diagnosticando como rota una key
 * perfectamente válida. Atarlo a la tabla del router elimina la clase entera: mientras
 * los modelos del router estén vivos, la sonda también, y solo hay un sitio que mantener.
 */
function probeModel(): string {
	return selectModel("T1", "session_generator").model;
}

/**
 * El listado de NVIDIA solo trae `id/object/created/owned_by` — NO dice qué sabe hacer
 * cada modelo. Estos sufijos/infijos marcan familias que NO son de chat (embeddings,
 * rerankers, OCR/parsing, clasificadores de seguridad, CLIP…). No se OCULTA ninguno: se
 * devuelven los 102 y cada uno viaja con `likelyChat`, para que el cliente pueda ordenar
 * o filtrar sin que el servicio decida por él lo que puede ver.
 */
const NON_CHAT_MARKERS = [
	"embed",
	"embedqa",
	"embedcode",
	"rerank",
	"nvclip",
	"-parse",
	"nemoretriever",
	"content-safety",
	"topic-control",
	"safety-guard",
	"nemoguard",
	"llama-guard",
	"reward",
	"detector",
];

function looksLikeChatModel(id: string): boolean {
	const lower = id.toLowerCase();
	return !NON_CHAT_MARKERS.some((marker) => lower.includes(marker));
}

interface CredentialDiagnosis {
	/** true SOLO si una inferencia real completó — no si el listado respondió. */
	ok: boolean;
	/** Código HTTP crudo de la sonda, para que el diagnóstico sea auditable. */
	status: number | null;
	/** Explicación en español, ya interpretada, lista para enseñar en pantalla. */
	detail: string;
	/** Qué debe hacer una persona para arreglarlo, cuando aplique. */
	remedy: string | null;
}

/**
 * [2026-08-19] Caché de la sonda. Sin esto, CADA carga del panel disparaba una
 * inferencia real contra NVIDIA — el estado de una credencial no cambia de segundo a
 * segundo, así que martillear al proveedor para volver a oír lo mismo es gasto y ruido
 * gratis. Se cachea por key (no global): si alguien cambia la NVIDIA_API_KEY y reinicia,
 * la entrada vieja no aplica.
 */
const PROBE_CACHE_MS = 60_000;
let probeCache: { key: string; at: number; result: CredentialDiagnosis } | null =
	null;

/** Envoltura con caché de la sonda real (ver PROBE_CACHE_MS arriba). */
async function probeNvidiaCredential(
	apiKey: string | undefined,
): Promise<CredentialDiagnosis> {
	if (
		apiKey &&
		probeCache &&
		probeCache.key === apiKey &&
		Date.now() - probeCache.at < PROBE_CACHE_MS
	) {
		return probeCache.result;
	}
	const result = await probeNvidiaCredentialUncached(apiKey);
	// Solo se cachea con key presente: sin key el diagnóstico es instantáneo y además
	// interesa que se recalcule en cuanto alguien la configure.
	if (apiKey) probeCache = { key: apiKey, at: Date.now(), result };
	return result;
}

/**
 * Sondea la credencial con la inferencia más barata posible. NUNCA lanza: cualquier
 * fallo se traduce a un diagnóstico — esta ruta es de diagnóstico, sería absurdo que
 * fallara al diagnosticar.
 */
async function probeNvidiaCredentialUncached(
	apiKey: string | undefined,
): Promise<CredentialDiagnosis> {
	if (!apiKey) {
		return {
			ok: false,
			status: null,
			detail:
				"No hay NVIDIA_API_KEY configurada en apps/siku-service/.env.local.",
			remedy:
				"Añade NVIDIA_API_KEY=nvapi-... a apps/siku-service/.env.local y reinicia el servicio.",
		};
	}

	let response: Response;
	try {
		response = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${apiKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				model: probeModel(),
				messages: [{ role: "user", content: "ping" }],
				max_tokens: 1,
			}),
			signal: AbortSignal.timeout(15_000),
		});
	} catch (err) {
		return {
			ok: false,
			status: null,
			detail: `No se pudo contactar con NVIDIA (${err instanceof Error ? err.message : "error de red"}).`,
			remedy: "Comprueba la conexión a internet o si hay un proxy/firewall en medio.",
		};
	}

	if (response.ok) {
		return {
			ok: true,
			status: response.status,
			detail: "La key funciona: la inferencia de prueba completó correctamente.",
			remedy: null,
		};
	}

	// El cuerpo de NVIDIA es RFC 7807 (application/problem+json) y suele traer un
	// `detail` corto. Se incluye verbatim: es la única información real que da la API.
	const rawBody = await response.text().catch(() => "");

	if (response.status === 403) {
		// [2026-08-18] Causa raíz investigada, no adivinada. Un 403 aquí NO significa
		// "sin créditos" (eso es un 402 con mensaje propio: "Cloud credits expired") ni
		// "rate limit" (429). El patrón dominante, con decenas de hilos idénticos en los
		// foros de NVIDIA entre marzo y agosto de 2026, es que la key se acuñó SIN el
		// servicio "Public API Endpoints" — sin ese scope, la key es válida para otras
		// cosas pero no puede invocar los NIM alojados.
		return {
			ok: false,
			status: 403,
			detail:
				`NVIDIA rechaza la inferencia con esta key (403). Respuesta literal: ${rawBody || "(sin cuerpo)"}.\n\n` +
				"Qué significa: casi con seguridad a la key le falta el servicio " +
				'"Public API Endpoints" (en interfaces antiguas: "AI Foundation Models and ' +
				'Endpoints"). NO es falta de créditos — eso NVIDIA lo devuelve como 402 ' +
				'"Cloud credits expired" — ni rate limit, que sería un 429.\n\n' +
				"Aviso: este 403 es indistinguible del de una key inventada (verificado con " +
				"un caso de control), y NVIDIA no publica ningún endpoint para validar keys " +
				"ni consultar saldo, así que no se puede afinar más desde el servidor.",
			remedy:
				"1) Entra en https://org.ngc.nvidia.com/setup/api-keys (NGC, no build.nvidia.com).\n" +
				'2) "Generate Personal Key" y en "Services Included" marca "NGC Catalog" Y ' +
				'"Public API Endpoints". Caducidad: Never Expire.\n' +
				"3) Si esa casilla no aparece, a tu organización le falta el rol " +
				'"Public API Endpoints User": Organization > Users > tu usuario > Edit ' +
				"Membership > añadir ese rol, y DESPUÉS regenerar la key (una key existente " +
				"no gana permisos de forma retroactiva).\n" +
				"4) Sustituye NVIDIA_API_KEY en apps/siku-service/.env.local y reinicia.",
		};
	}
	if (response.status === 402) {
		return {
			ok: false,
			status: 402,
			detail: `Créditos agotados en la cuenta NVIDIA (402): ${rawBody || "(sin cuerpo)"}.`,
			remedy:
				"Pide más créditos desde el perfil de build.nvidia.com, o pasa la cuenta a un plan de pago.",
		};
	}
	if (response.status === 401) {
		return {
			ok: false,
			status: 401,
			detail: `NVIDIA no aceptó la cabecera de autenticación (401): ${rawBody || "(sin cuerpo)"}.`,
			remedy:
				"La key debe viajar como 'Authorization: Bearer nvapi-...'. Revisa que no tenga comillas ni espacios en el .env.local.",
		};
	}
	if (response.status === 429) {
		// Importante: un 429 significa que la key SÍ es válida (ha pasado el control de
		// acceso y ha llegado al limitador). Es un "funciona, pero ahora mismo saturada".
		return {
			ok: true,
			status: 429,
			detail:
				"La key es válida (NVIDIA respondió 429 = límite de peticiones, que solo se " +
				"aplica después de autenticar). Reintenta en unos segundos.",
			remedy: null,
		};
	}
	return {
		ok: false,
		status: response.status,
		detail: `NVIDIA respondió ${response.status}: ${rawBody || "(sin cuerpo)"}.`,
		remedy: null,
	};
}

export function OPTIONS(request: Request): Response {
	return handlePreflight(request);
}

export async function GET(request: Request): Promise<Response> {
	// Misma puerta que el resto del servicio: la identidad sale SIEMPRE del JWT
	// verificado server-side, nunca de nada que mande el cliente.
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
			return withCors(
				Response.json({ error: err.message }, { status: 503 }),
				request,
			);
		}
		throw err;
	}

	// Bucket PROPIO (no el de /stream): un endpoint de diagnóstico no puede comerse la
	// cuota de chat del usuario. Ver el comentario de `models` en _lib/rate-limit.ts.
	const rateLimit = await checkRateLimit(
		rateLimitKey("models", auth.userId),
		SIKU_RATE_LIMITS.models.limit,
		SIKU_RATE_LIMITS.models.windowMs,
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

	const apiKey = process.env.NVIDIA_API_KEY;

	// Catálogo y sonda van en paralelo: son independientes y así la respuesta tarda lo
	// que la más lenta, no la suma.
	const [catalogResult, credential] = await Promise.all([
		fetch(`${NVIDIA_BASE_URL}/models`, {
			headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
			signal: AbortSignal.timeout(15_000),
		})
			.then(async (res) =>
				res.ok
					? { ok: true as const, body: await res.json() }
					: { ok: false as const, status: res.status },
			)
			.catch((err: unknown) => ({
				ok: false as const,
				status: 0,
				message: err instanceof Error ? err.message : "error de red",
			})),
		probeNvidiaCredential(apiKey),
	]);

	if (!catalogResult.ok) {
		return withCors(
			Response.json(
				{
					error: "No se pudo leer el catálogo de modelos de NVIDIA",
					status: catalogResult.status,
					credential,
				},
				{ status: 502 },
			),
			request,
		);
	}

	const raw = (catalogResult.body as { data?: Array<{ id?: unknown; owned_by?: unknown }> })
		.data;
	const models = (Array.isArray(raw) ? raw : [])
		.map((m) => (typeof m.id === "string" ? { id: m.id, ownedBy: typeof m.owned_by === "string" ? m.owned_by : null } : null))
		.filter((m): m is { id: string; ownedBy: string | null } => m !== null)
		.map((m) => ({ ...m, likelyChat: looksLikeChatModel(m.id) }))
		.sort((a, b) => a.id.localeCompare(b.id));

	return withCors(
		Response.json(
			{
				provider: "nvidia",
				// El catálogo es público en NVIDIA: se sirve aunque la credencial esté
				// rechazada, porque sigue siendo útil para elegir modelo. `credential`
				// dice aparte si ese modelo se va a poder invocar de verdad.
				catalogIsPublic: true,
				models,
				credential,
			},
			{ status: 200, headers: { "Cache-Control": "private, no-store" } },
		),
		request,
	);
}
