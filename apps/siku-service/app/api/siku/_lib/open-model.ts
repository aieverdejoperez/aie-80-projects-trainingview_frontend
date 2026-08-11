// [Nivel 1, SIKU_LEARNING_SPEC.md §6.3] Configuración lazy del modelo abierto
// OpenAI-compatible (Groq / Together / DeepInfra / vLLM self-hosted). Mismo patrón que
// anthropic-client.ts: nada crashea al boot; sin las 3 envs esto devuelve null y el
// routing es Anthropic puro, idéntico al de siempre.
//
// Las 3 envs (todas server-only, nunca NEXT_PUBLIC_*):
// - SIKU_OPEN_MODEL_BASE_URL — p. ej. https://api.groq.com/openai/v1 o el vLLM propio
// - SIKU_OPEN_MODEL_ID      — p. ej. llama-3.3-70b-versatile / qwen2.5-72b-instruct
// - OPENAI_API_KEY          — api key del proveedor (en vLLM propio, cualquier valor)
//
// Además, el modelo abierto solo entra en juego con SIKU_ROUTING_POLICY=v2 (la policy
// versionada de routing-policy.ts): envs presentes + policy v1 = tampoco se usa.

import { type RoutingPolicyVersion, parseRoutingPolicyVersion } from '@tv/siku';
import { OpenAiCompatibleProvider, type SikuModelProvider } from '@tv/siku/providers';
import OpenAI from 'openai';

export interface OpenModelSetup {
  modelIds: { T1: string; T2: string };
  provider: SikuModelProvider;
}

let cached: { key: string; setup: OpenModelSetup } | null = null;

export function getOpenModelSetup(): OpenModelSetup | null {
  const baseURL = process.env.SIKU_OPEN_MODEL_BASE_URL;
  const modelIdT1 = process.env.SIKU_OPEN_MODEL_ID_T1 || process.env.SIKU_OPEN_MODEL_ID;
  const modelIdT2 = process.env.SIKU_OPEN_MODEL_ID_T2 || '';
  const apiKey = process.env.OPENAI_API_KEY;
  
  // Si falta T1 o las credenciales, se aborta y se usa la lógica nativa (Anthropic puro)
  if (!baseURL || !modelIdT1 || !apiKey) return null;

  const key = `${baseURL}::${modelIdT1}::${modelIdT2}`;
  if (cached?.key !== key) {
    cached = {
      key,
      setup: {
        modelIds: { T1: modelIdT1, T2: modelIdT2 },
        provider: new OpenAiCompatibleProvider(new OpenAI({ apiKey, baseURL })),
      },
    };
  }
  return cached.setup;
}

/** Versión activa de la routing policy según `SIKU_ROUTING_POLICY` (default v1). */
export function getRoutingPolicyVersion(): RoutingPolicyVersion {
  return parseRoutingPolicyVersion(process.env.SIKU_ROUTING_POLICY);
}
