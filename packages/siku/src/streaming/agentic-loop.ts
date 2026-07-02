// Drives the LLM ↔ tool round-trip loop and streams SSE events. SIKU_SPEC.md §5/§6/§7.
//
// Frontend tools (executesOn: 'frontend') stop the loop after emitting a
// `tool_frontend` event — the client executes them (store mutation + user
// confirmation) and POSTs back with the full message history + the tool result
// appended (§6 "Client reconnection"/§9.2). This function does NOT poll or wait for
// that; it returns, and the Next.js route is called again for the next turn.
//
// Server tools (session.generate/refine/validate) run inline and the loop continues
// automatically without a network round-trip to the client.

import Anthropic from '@anthropic-ai/sdk';
import type { z } from 'zod';
import { selectModel } from '../router';
import type { SikuMessage } from '../schemas/message.schema';
import type { SikuContext } from '../schemas/siku-context.schema';
import {
  SessionGenerateInputSchema,
  SessionRefineInputSchema,
  SessionValidateInputSchema,
} from '../schemas/tool-input.schema';
import { getToolsForSurface, toAnthropicToolParam } from '../tools/registry';
import {
  handleSessionGenerate,
  handleSessionRefine,
  handleSessionValidate,
} from '../tools/session';
import type { SikuToolDefinition, Tier } from '../types';
import type { SSEWriter } from './sse';

const MAX_TOOL_ROUNDTRIPS = 8;

export interface RunSikuLoopOptions {
  anthropic: Anthropic;
  systemPrompt: string;
  context: SikuContext;
  messages: SikuMessage[];
  tier: Tier;
  writer: SSEWriter;
  signal: AbortSignal;
}

function toAnthropicMessages(messages: SikuMessage[]): Anthropic.MessageParam[] {
  return messages.map((m) => ({
    // Anthropic has no 'tool' role — tool results travel as user-role messages
    // containing tool_result content blocks (SikuContentBlock mirrors that shape).
    role: m.role === 'tool' ? 'user' : m.role,
    content: m.content as Anthropic.MessageParam['content'],
  }));
}

/**
 * Valida el input de un server tool contra su schema Zod (registry.ts promete que la
 * validación estricta ocurre aquí, no en los JSON Schema que solo guían al modelo).
 * Si falla, lanza con un mensaje compacto de issues — el catch del loop lo convierte
 * en un tool_result con is_error para que el modelo se autocorrija.
 */
function parseToolInput<T>(name: string, schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;
  const issues = parsed.error.issues
    .slice(0, 8)
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('; ');
  throw new Error(`Input inválido para "${name}": ${issues}`);
}

// [v1.2, SIKU_SPEC.md §12.5.1 LLM06 Excessive Agency] Defense-in-depth: the Anthropic
// API already constrains which tool names the model can emit (only those in the
// `tools` array built from getToolsForSurface — see runSikuLoop below), so this
// second check is redundant in normal operation. It exists so a future bug (registry.ts
// and this switch drifting out of sync, a new surface added without updating one of
// them) fails closed with a clear error instead of silently executing a tool the
// surface was never meant to expose.
function runServerTool(
  name: string,
  input: unknown,
  context: SikuContext,
  toolDefsByName: Map<string, SikuToolDefinition>,
): unknown {
  const def = toolDefsByName.get(name);
  if (!def || def.executesOn !== 'server') {
    throw new Error(
      `Tool "${name}" is not a registered server tool for surface "${context.surface}"`,
    );
  }

  switch (name) {
    case 'session.generate':
      return handleSessionGenerate(parseToolInput(name, SessionGenerateInputSchema, input));
    case 'session.refine':
      return handleSessionRefine(parseToolInput(name, SessionRefineInputSchema, input));
    case 'session.validate':
      return handleSessionValidate(parseToolInput(name, SessionValidateInputSchema, input));
    default:
      throw new Error(`Unknown server tool for surface "${context.surface}": ${name}`);
  }
}

export async function runSikuLoop(options: RunSikuLoopOptions): Promise<void> {
  const { anthropic, systemPrompt, context, tier, writer, signal } = options;
  const { model, maxTokens } = selectModel(tier, context.surface);
  const toolDefs = getToolsForSurface(context.surface);
  const tools = toolDefs.map((tool) => toAnthropicToolParam(tool) as Anthropic.Tool);
  const toolDefsByName = new Map(toolDefs.map((t) => [t.name, t]));

  let conversation = toAnthropicMessages(options.messages);

  for (let round = 0; round < MAX_TOOL_ROUNDTRIPS; round++) {
    if (signal.aborted) return;

    let finalMessage: Anthropic.Message;
    try {
      const stream = anthropic.messages.stream(
        {
          model,
          max_tokens: maxTokens,
          // Sin `temperature`/`top_p`/`top_k`: Opus 4.7+ y la familia Claude 5 los
          // eliminaron (la API devuelve 400 si se envían) — ver router.ts.
          system: systemPrompt,
          messages: conversation,
          tools,
        },
        { signal },
      );

      stream.on('text', (delta) => writer.send({ type: 'text_delta', delta }));

      finalMessage = await stream.finalMessage();
    } catch (err) {
      // Cliente desconectado (abort) — nadie escucha, no emitir nada.
      if (signal.aborted) return;
      if (err instanceof Anthropic.APIError) {
        if (err.status === 429) {
          writer.send({
            type: 'error',
            code: 'PROVIDER_RATE_LIMIT',
            message: 'El proveedor LLM devolvió rate limit. Inténtalo de nuevo en unos segundos.',
          });
          return;
        }
        if (err.status === 529 || err.status === 503) {
          writer.send({
            type: 'error',
            code: 'PROVIDER_OVERLOADED',
            message: 'El proveedor LLM está sobrecargado temporalmente. Inténtalo más tarde.',
          });
          return;
        }
      }
      // Resto: no filtrar err.message crudo al cliente — detalle solo en logs.
      console.error('[siku] agentic-loop: fallo en la llamada al modelo', err);
      writer.send({
        type: 'error',
        code: 'INTERNAL',
        message: 'Error interno del servicio Siku.',
      });
      return;
    }

    const text = finalMessage.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    if (text) writer.send({ type: 'text_done', text });

    writer.send({
      type: 'metadata',
      model,
      tier,
      inputTokens: finalMessage.usage.input_tokens,
      outputTokens: finalMessage.usage.output_tokens,
    });

    if (finalMessage.stop_reason === 'max_tokens') {
      // Respuesta truncada por el límite de tokens: los bloques/tool calls estarían
      // incompletos — es un error terminal, nunca un `done` "exitoso".
      writer.send({
        type: 'error',
        code: 'MAX_TOKENS',
        message:
          'La respuesta del modelo se truncó por el límite de tokens y quedó incompleta. Prueba con una petición más acotada.',
      });
      return;
    }

    if (finalMessage.stop_reason !== 'tool_use') {
      writer.send({ type: 'done' });
      return;
    }

    conversation = [...conversation, { role: 'assistant', content: finalMessage.content }];

    const toolUseBlocks = finalMessage.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use',
    );
    const serverResults: Anthropic.ToolResultBlockParam[] = [];
    let hitFrontendTool = false;

    for (const block of toolUseBlocks) {
      const def = toolDefsByName.get(block.name);
      writer.send({ type: 'tool_call', id: block.id, name: block.name, input: block.input });

      if (def?.executesOn === 'frontend') {
        writer.send({ type: 'tool_frontend', id: block.id, name: block.name, input: block.input });
        hitFrontendTool = true;
        continue;
      }

      try {
        const output = runServerTool(block.name, block.input, context, toolDefsByName);
        writer.send({ type: 'tool_result', tool_call_id: block.id, output, isError: false });
        serverResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(output),
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown tool error';
        writer.send({
          type: 'tool_result',
          tool_call_id: block.id,
          output: { error: message },
          isError: true,
        });
        serverResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify({ error: message }),
          is_error: true,
        });
      }
    }

    if (hitFrontendTool) {
      // Client must execute the frontend tool(s) and POST back to continue — §9.2/§6.
      return;
    }

    conversation = [...conversation, { role: 'user', content: serverResults }];
  }

  writer.send({
    type: 'error',
    code: 'MAX_TOOL_ROUNDTRIPS',
    message: `Se alcanzó el límite de ${MAX_TOOL_ROUNDTRIPS} llamadas a herramientas sin resolución.`,
  });
}
