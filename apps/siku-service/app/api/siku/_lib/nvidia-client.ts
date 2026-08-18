import OpenAI from "openai";

export class MissingNvidiaKeyError extends Error {
	constructor() {
		super("SIKU requiere la variable NVIDIA_API_KEY para usar el proveedor nvidia");
		this.name = "MissingNvidiaKeyError";
	}
}

let nvidiaClient: OpenAI | null = null;

/**
 * Instancia el cliente de NVIDIA NIM utilizando su endpoint compatible con OpenAI.
 * A diferencia de getGeminiClient, la ausencia de NVIDIA_API_KEY NO es fatal aquí: el
 * proveedor nvidia solo se usa cuando `agentConfig` (backoffice) lo pide explícitamente
 * para un slot — sin key, ese slot cae a Gemini (providers/resolve.ts), el servicio no
 * se rompe. Por eso este helper devuelve `null` en vez de lanzar; el caller decide.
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
