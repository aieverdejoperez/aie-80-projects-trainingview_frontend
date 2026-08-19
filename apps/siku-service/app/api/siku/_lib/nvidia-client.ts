import OpenAI from "openai";

// [2026-08-19] Se elimina MissingNvidiaKeyError: nació para un getter que lanzaba, este
// nunca lanzó, y cero ficheros del árbol la usaban. Una clase de error muerta invita a
// escribir un `catch` que no puede dispararse jamás.

let nvidiaClient: OpenAI | null = null;

/**
 * Instancia el cliente de NVIDIA NIM utilizando su endpoint compatible con OpenAI.
 *
 * [2026-08-19] Nvidia es el proveedor BASE de los tres tiers (packages/siku/src/router.ts,
 * tabla MODELS), no solo una opción de `agentConfig` — el comentario anterior decía lo
 * contrario y se quedó obsoleto al cambiar el proveedor base.
 *
 * Aun así devuelve `null` en vez de lanzar, igual que getGeminiClient (que también dejó
 * de lanzar): quién puede faltar y qué hacer entonces lo decide la RUTA, que es la única
 * que ve todos los proveedores a la vez y puede responder un 503 honesto. Sin key, una
 * decisión de routing que pida nvidia falla con ProviderRequestError y el loop escala de
 * tier (providers/resolve.ts explica por qué NO se sustituye el proveedor en silencio).
 */
export function getNvidiaClient(): OpenAI | null {
	if (nvidiaClient) return nvidiaClient;

	const apiKey = process.env.NVIDIA_API_KEY;
	if (!apiKey) return null;

	nvidiaClient = new OpenAI({
		apiKey,
		baseURL: "https://integrate.api.nvidia.com/v1",
	});

	return nvidiaClient;
}
