import type { ProviderName } from "../types";
import type { SikuModelProvider } from "./types";

export interface ConfiguredProviders {
	/** Siempre presente — es el respaldo garantizado de todo el sistema. */
	gemini: SikuModelProvider;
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
 * Gemini es SIEMPRE el respaldo: si el proveedor pedido no tiene cliente inyectado
 * (falta la API key en el entorno), se avisa por log y se cae a Gemini en vez de
 * reventar el turno — mismo principio fail-safe que ya regía aquí.
 */
export function resolveConfiguredProvider(
	decisionProvider: ProviderName,
	available: ConfiguredProviders,
): SikuModelProvider {
	if (decisionProvider === "nvidia") {
		if (available.nvidia) return available.nvidia;
		console.error(
			"[siku] provider 'nvidia' configurado pero NVIDIA_API_KEY no está disponible — usando Gemini como respaldo",
		);
		return available.gemini;
	}
	if (decisionProvider === "openai-compatible") {
		if (available.openaiCompatible) return available.openaiCompatible;
		console.error(
			"[siku] provider 'openai-compatible' configurado pero el modelo abierto no está inyectado (SIKU_OPEN_MODEL_BASE_URL/ID/OPENAI_API_KEY) — usando Gemini como respaldo",
		);
		return available.gemini;
	}
	return available.gemini;
}
