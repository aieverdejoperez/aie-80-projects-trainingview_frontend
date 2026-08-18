import OpenAI from "openai";

/**
 * [2026-08-18] Gemini deja de ser obligatorio. Nvidia es ahora el proveedor base
 * (router.ts MODELS) y no tiene por qué haber una clave Gemini configurada nunca. Este
 * getter pasa a ser opcional (como getNvidiaClient) en vez de lanzar — el 503 "sin
 * proveedor" se decide en la ruta mirando TODOS los clientes disponibles, no solo este.
 */
let geminiClient: OpenAI | null = null;

export function getGeminiClient(): OpenAI | null {
	if (geminiClient) return geminiClient;

	const apiKey = process.env.GEMINI_API_KEY;
	if (!apiKey) return null;

	geminiClient = new OpenAI({
		apiKey,
		baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
	});

	return geminiClient;
}
