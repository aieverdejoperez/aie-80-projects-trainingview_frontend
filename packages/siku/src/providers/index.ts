// Barrel del adapter multi-proveedor (SIKU_LEARNING_SPEC.md §6.3). OJO: NO se
// re-exporta desde src/index.ts a propósito — `openai-compatible.ts` importa el SDK
// `openai` y este subpath solo debe cargarse server-side (agentic-loop solo importa
// `./anthropic`; el provider abierto lo inyecta apps/siku-service).

export { ProviderRequestError, type ProviderErrorKind } from './errors';
export { AnthropicProvider } from './anthropic';
export { OpenAiCompatibleProvider, toOpenAiMessages } from './openai-compatible';
export type {
  LoopContentBlock,
  LoopMessage,
  ProviderStopReason,
  ProviderStreamParams,
  ProviderToolCall,
  ProviderTurn,
  SikuModelProvider,
} from './types';
