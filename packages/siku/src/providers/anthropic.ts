// Adapter Anthropic (SIKU_LEARNING_SPEC.md §6.3). Envuelve `anthropic.messages.stream`
// EXACTAMENTE como lo llamaba agentic-loop.ts antes del adapter — mismos params, mismo
// `on('text')`, mismo `finalMessage()` — para que el camino Anthropic sea bit-a-bit el
// de siempre (los modelos claude-* de router.ts no se tocan). Lo único que cambia es
// dónde vive el código.

import Anthropic from '@anthropic-ai/sdk';
import { toAnthropicToolParam } from '../tools/registry';
import { ProviderRequestError } from './errors';
import type {
  LoopContentBlock,
  ProviderStreamParams,
  ProviderTurn,
  SikuModelProvider,
} from './types';

/**
 * Mapea el error del SDK a ProviderRequestError conservando el original en `cause`
 * (el loop lo loggea server-side). El criterio es EL MISMO que aplicaba el loop:
 * APIError 429 → rate_limit; 529/503 → overloaded; resto → other.
 */
function toProviderError(err: unknown): ProviderRequestError {
  if (err instanceof Anthropic.APIError) {
    if (err.status === 429) {
      return new ProviderRequestError('rate_limit', 'Anthropic devolvió 429', err);
    }
    if (err.status === 529 || err.status === 503) {
      return new ProviderRequestError('overloaded', `Anthropic devolvió ${err.status}`, err);
    }
  }
  return new ProviderRequestError('other', 'Fallo en la llamada al modelo (Anthropic)', err);
}

export class AnthropicProvider implements SikuModelProvider {
  readonly name = 'anthropic' as const;

  constructor(private readonly client: Anthropic) {}

  async streamTurn(params: ProviderStreamParams): Promise<ProviderTurn> {
    // [Prompt caching, gap #2 SIKU_SELF_IMPROVEMENT_STRATEGY.md] Si el system llega
    // troceado, se marca el PREFIJO ESTÁTICO (identity+notation+KB) con cache_control
    // ephemeral → Anthropic cachea ese prefijo (y las tools, que van antes en el orden
    // de caché) y descuenta el 90% de su input en las siguientes llamadas de la ventana.
    // El bloque volátil (contexto del atleta + memoria) va después SIN cache_control. Con
    // system como string se mantiene el comportamiento de siempre (sin caché).
    const system: string | Anthropic.TextBlockParam[] =
      typeof params.system === 'string'
        ? params.system
        : [
            {
              type: 'text',
              text: params.system.staticPrefix,
              cache_control: { type: 'ephemeral' },
            },
            ...(params.system.volatile
              ? [{ type: 'text' as const, text: params.system.volatile }]
              : []),
          ];

    let finalMessage: Anthropic.Message;
    try {
      const stream = this.client.messages.stream(
        {
          model: params.model,
          max_tokens: params.maxTokens,
          // Sin `temperature`/`top_p`/`top_k`: Opus 4.7+ y la familia Claude 5 los
          // eliminaron (la API devuelve 400 si se envían) — ver router.ts.
          system,
          // La conversación neutra sigue el shape de la Messages API (ver types.ts):
          // los bloques de rondas Anthropic previas van VERBATIM, cero transformación.
          messages: params.messages as unknown as Anthropic.MessageParam[],
          tools: params.tools.map((tool) => toAnthropicToolParam(tool) as Anthropic.Tool),
        },
        { signal: params.signal },
      );

      stream.on('text', (delta) => params.onTextDelta(delta));

      finalMessage = await stream.finalMessage();
    } catch (err) {
      throw toProviderError(err);
    }

    const text = finalMessage.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    const toolCalls = finalMessage.content
      .filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
      .map((b) => ({ id: b.id, name: b.name, input: b.input }));

    return {
      stopReason:
        finalMessage.stop_reason === 'max_tokens'
          ? 'max_tokens'
          : finalMessage.stop_reason === 'tool_use'
            ? 'tool_use'
            : 'end_turn',
      text,
      toolCalls,
      // Verbatim (cast, no copia): la próxima ronda Anthropic recibe los bloques
      // exactos que produjo la API — idéntico al comportamiento pre-adapter.
      assistantContent: finalMessage.content as unknown as LoopContentBlock[],
      usage: {
        inputTokens: finalMessage.usage.input_tokens,
        outputTokens: finalMessage.usage.output_tokens,
      },
    };
  }
}
