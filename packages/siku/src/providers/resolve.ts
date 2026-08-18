import { ProviderRequestError } from "./errors";
import type { ProviderName } from "../types";
import type { SikuModelProvider } from "./types";

export interface ConfiguredProviders {
	/**
	 * [2026-08-18] Nvidia es el proveedor FIJO de SIKU (decisión de producto: "el modelo
	 * tiene que quedar fijado con el que el backoffice elige, y va a ser con Nvidia").
	 * Gemini deja de tener estatus especial de respaldo automático -- ya NO es
	 * obligatorio, y tampoco se usa en silencio para sustituir a Nvidia. Sigue
	 * disponible como opción explícita del backoffice (agentConfig, admin/siku), pero
	 * solo entra si de verdad se pidió a él, o como ÚLTIMO recurso si ni siquiera Nvidia
	 * está configurado.
	 */
	gemini: SikuModelProvider | null;
	nvidia?: SikuModelProvider | null;
	openaiCompatible?: SikuModelProvider | null;
}

/**
 * Traduce el `provider` de una RoutingDecision (router.ts) al adapter ya instanciado
 * que de verdad lo ejecuta. Punto único: antes esta traducción vivía duplicada e
 * incompleta en dos sitios (streaming/agentic-loop.ts y siku-service/daily/route.ts),
 * cada uno con su propio ternario de 2 vías que solo distinguía "openai-compatible" de
 * "todo lo demás" — con `agentConfig` fijado a un proveedor real (p. ej. nvidia),
 * "todo lo demás" caía siempre en Gemini sin importar qué modelo se hubiera
 * configurado, así que un fallback a otro proveedor rotaba el nombre del modelo pero
 * seguía golpeando el endpoint de Gemini con un id que no reconocía.
 *
 * [2026-08-18] Nvidia es el respaldo por defecto (es el proveedor fijo de SIKU); Gemini
 * SOLO entra si se pidió explícitamente a él, o si ni siquiera Nvidia está disponible.
 */
export function resolveConfiguredProvider(
	decisionProvider: ProviderName,
	available: ConfiguredProviders,
): SikuModelProvider {
	if (decisionProvider === "nvidia" && available.nvidia) {
		return available.nvidia;
	}
	if (decisionProvider === "openai-compatible" && available.openaiCompatible) {
		return available.openaiCompatible;
	}
	if (decisionProvider === "gemini" && available.gemini) {
		return available.gemini;
	}

	if (decisionProvider !== "nvidia" || !available.nvidia) {
		console.error(
			`[siku] provider '${decisionProvider}' configurado pero no disponible — usando Nvidia como respaldo`,
		);
	}
	return requireFallback(available);
}

/**
 * El caller (stream/route.ts, daily/route.ts, mcp/route.ts) ya garantiza con su propio
 * 503 / McpToolUnavailableError que hay AL MENOS un proveedor configurado antes de
 * llegar aquí. Nvidia es el respaldo preferente (proveedor fijo de SIKU); Gemini es el
 * ÚLTIMO recurso, solo si Nvidia tampoco está disponible. Si ninguno lo está, es un bug
 * del guard llamante, no un caso a degradar en silencio.
 */
function requireFallback(available: ConfiguredProviders): SikuModelProvider {
	if (available.nvidia) return available.nvidia;
	if (available.gemini) {
		console.error(
			"[siku] Nvidia no disponible — cayendo a Gemini como último recurso",
		);
		return available.gemini;
	}
	throw new ProviderRequestError(
		"other",
		"Ningún proveedor LLM disponible (ni Nvidia ni el respaldo Gemini) -- revisa el guard de 503 en la ruta llamante, no debería ser posible llegar aquí sin ninguno.",
	);
}
