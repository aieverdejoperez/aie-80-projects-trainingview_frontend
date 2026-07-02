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

import type Anthropic from '@anthropic-ai/sdk';
import { selectModel } from '../router';
import type { SikuMessage } from '../schemas/message.schema';
import type { SikuContext } from '../schemas/siku-context.schema';
import { getToolsForSurface } from '../tools/registry';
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

function toAnthropicTools(context: SikuContext): Anthropic.Tool[] {
  return getToolsForSurface(context.surface).map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: tool.inputSchema as Anthropic.Tool.InputSchema,
  }));
}

// [v1.2, SIKU_SPEC.md §12.5.1 LLM06 Excessive Agency] Defense-in-depth: the Anthropic
// API already constrains which tool names the model can emit (only those in the
// `tools` array built from getToolsForSurface — see toAnthropicTools below), so this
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
      return handleSessionGenerate(input as Parameters<typeof handleSessionGenerate>[0]);
    case 'session.refine':
      return handleSessionRefine(input as Parameters<typeof handleSessionRefine>[0]);
    case 'session.validate':
      return handleSessionValidate(input as Parameters<typeof handleSessionValidate>[0]);
    default:
      throw new Error(`Unknown server tool for surface "${context.surface}": ${name}`);
  }
}

export async function runSikuLoop(options: RunSikuLoopOptions): Promise<void> {
  const { anthropic, systemPrompt, context, tier, writer, signal } = options;
  const { model, maxTokens, temperature } = selectModel(tier, context.surface);
  const tools = toAnthropicTools(context);
  const toolDefsByName = new Map(getToolsForSurface(context.surface).map((t) => [t.name, t]));

  let conversation = toAnthropicMessages(options.messages);

  for (let round = 0; round < MAX_TOOL_ROUNDTRIPS; round++) {
    if (signal.aborted) return;

    const stream = anthropic.messages.stream(
      {
        model,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: conversation,
        tools,
      },
      { signal },
    );

    stream.on('text', (delta) => writer.send({ type: 'text_delta', delta }));

    const finalMessage = await stream.finalMessage();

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
