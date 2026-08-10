import OpenAI from 'openai';

export class MissingGeminiKeyError extends Error {
  constructor() {
    super('SIKU requiere la variable GEMINI_API_KEY para funcionar');
    this.name = 'MissingGeminiKeyError';
  }
}

let geminiClient: OpenAI | null = null;

/**
 * Instancia el cliente de Gemini utilizando el endpoint compatible con OpenAI.
 * Si GEMINI_API_KEY no está presente, lanza MissingGeminiKeyError.
 * El fallo por falta de key se captura en las rutas y se convierte en un 503 "honesto".
 */
export function getGeminiClient(): OpenAI {
  if (geminiClient) return geminiClient;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new MissingGeminiKeyError();
  }

  geminiClient = new OpenAI({
    apiKey,
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
  });

  return geminiClient;
}
