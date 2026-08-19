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
	const resolved =
		decisionProvider === "nvidia"
			? available.nvidia
			: decisionProvider === "openai-compatible"
				? available.openaiCompatible
				: available.gemini;
	if (resolved) return resolved;

	// [2026-08-19] NO se sustituye por otro proveedor en silencio, y esto CORRIGE un
	// fallo mío anterior. El (modelo, proveedor) de una RoutingDecision es un PAR:
	// `decision.model` es un id que solo entiende `decision.provider`. Las versiones
	// previas de esta función devolvían "el proveedor que hubiera" cuando faltaba el
	// pedido, pero el llamante seguía usando el model id del proveedor ORIGINAL — así que
	// con agentConfig={gemini-3.5-flash, gemini} y sin GEMINI_API_KEY se acababa mandando
	// "gemini-3.5-flash" al endpoint de NVIDIA, que no lo reconoce. Es EXACTAMENTE la
	// clase de bug que este fichero se creó para eliminar, con el destino invertido:
	// se arregló el caso y quedó viva la familia.
	//
	// Fallar aquí es además el camino de recuperación BUENO: agentic-loop.ts captura
	// ProviderRequestError y escala de tier, lo que produce una decisión NUEVA con un par
	// (modelo, proveedor) coherente, en vez de un híbrido que no puede funcionar nunca.
	const configured = [
		available.nvidia ? "nvidia" : null,
		available.gemini ? "gemini" : null,
		available.openaiCompatible ? "openai-compatible" : null,
	].filter(Boolean);
	throw new ProviderRequestError(
		"other",
		`El proveedor '${decisionProvider}' que pide la decisión de routing no tiene cliente inyectado ` +
			`(configurados: ${configured.length ? configured.join(", ") : "ninguno"}). No se sustituye por ` +
			"otro a propósito: el model id pertenece al proveedor pedido, y mandárselo a otro produce un " +
			"error incomprensible. Revisa las API keys del entorno o la configuración del agente en el backoffice.",
	);
}
