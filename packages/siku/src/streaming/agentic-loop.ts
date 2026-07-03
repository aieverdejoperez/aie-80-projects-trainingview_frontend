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
import { type FailureKind, decideFallback, selectModel } from '../router';
import type { SikuMessage } from '../schemas/message.schema';
import type { SikuContext } from '../schemas/siku-context.schema';
import {
  PlatformInfoInputSchema,
  SessionGenerateInputSchema,
  SessionRefineInputSchema,
  SessionValidateInputSchema,
} from '../schemas/tool-input.schema';
import { handlePlatformInfo } from '../tools/platform-info';
import { getToolsForSurface, toAnthropicToolParam } from '../tools/registry';
import {
  handleSessionGenerate,
  handleSessionRefine,
  handleSessionValidate,
} from '../tools/session';
import type { SikuToolCallAudit, SikuToolDefinition, SikuTurnSummary, Tier } from '../types';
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
  /**
   * [F1, SIKU_LEARNING_SPEC.md §2.4] Callback opcional con el resumen del turno
   * (tokens, tool calls = audit trail §12.3, validador, blocks propuestos). El caller
   * (siku-service) persiste en Postgres fire-and-forget; este loop NUNCA espera ni
   * falla por él — un throw del callback se loggea y se traga.
   */
  onTurnComplete?: (summary: SikuTurnSummary) => void;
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
 * [F2, SIKU_LEARNING_SPEC.md §6.1] Error tipado para distinguir "el modelo emitió un
 * tool input que no pasa Zod" (señal de CAPACIDAD del tier → cuenta para el escalado)
 * de cualquier otro fallo de ejecución del tool (que no escala).
 */
class MalformedToolInputError extends Error {}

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
  throw new MalformedToolInputError(`Input inválido para "${name}": ${issues}`);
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
    case 'platform.info':
      // Determinista, sin LLM interno: sirve la sección del KB platform-guide.md.
      // Mismo patrón F1: Zod estricto antes de ejecutar; queda en telemetry.toolCalls
      // (audit trail §12.3) como cualquier otro tool del turno.
      return handlePlatformInfo(parseToolInput(name, PlatformInfoInputSchema, input));
    default:
      throw new Error(`Unknown server tool for surface "${context.surface}": ${name}`);
  }
}

/** Telemetría mutable que el loop rellena y el finally convierte en SikuTurnSummary. */
interface TurnTelemetry {
  turnId: string;
  startedAt: number;
  inputTokens: number;
  outputTokens: number;
  toolCalls: SikuToolCallAudit[];
  validatorErrors: number;
  validatorWarnings: number;
  outputBlocks: unknown[] | null;
  roundsCompleted: number;
  /** [F2, §6.1] true si Router v2 escaló de tier durante el turno. */
  escalated: boolean;
  /** Modelo de la última ronda ejecutada (tras escalado difiere del tier inicial). */
  finalModel: string;
}

/**
 * [F2, §6.1] ¿La salida de session.generate/refine dejó la propuesta en rojo? Cuenta
 * como fallo `validator_red` para el escalado (generate expone `is_compilable`; refine
 * no lo trae, así que se deriva de los warnings con severity 'error' en ambos casos).
 */
function sessionOutputHasValidatorErrors(name: string, output: unknown): boolean {
  if (name !== 'session.generate' && name !== 'session.refine') return false;
  if (!output || typeof output !== 'object') return false;
  const record = output as { warnings?: Array<{ severity?: string }> };
  return (
    Array.isArray(record.warnings) && record.warnings.some((w) => w?.severity === 'error')
  );
}

/**
 * Extrae señal de calidad de la salida de los server tools de sesión: counts del
 * validador (del ÚLTIMO generate/refine/validate — el estado de la propuesta final)
 * y el snapshot de blocks propuesto (SIKU_LEARNING_SPEC.md §2.4 `output_blocks`).
 */
function captureSessionToolOutput(name: string, output: unknown, telemetry: TurnTelemetry): void {
  if (!output || typeof output !== 'object') return;
  const record = output as {
    blocks?: unknown[];
    warnings?: Array<{ severity?: string }>;
    validations?: Array<{ severity?: string }>;
  };
  const validations = record.warnings ?? record.validations;
  if (Array.isArray(validations)) {
    telemetry.validatorErrors = validations.filter((v) => v?.severity === 'error').length;
    telemetry.validatorWarnings = validations.filter((v) => v?.severity === 'warning').length;
  }
  if ((name === 'session.generate' || name === 'session.refine') && Array.isArray(record.blocks)) {
    telemetry.outputBlocks = record.blocks;
  }
}

function toTurnSummary(telemetry: TurnTelemetry, tier: Tier): SikuTurnSummary {
  const toolNames = telemetry.toolCalls.map((t) => t.name);
  const requestKind = toolNames.includes('session.refine')
    ? 'refine'
    : toolNames.includes('session.generate')
      ? 'generate'
      : 'qa';
  return {
    turnId: telemetry.turnId,
    requestKind,
    // Tier INICIAL de la política + escalated: así la tasa de escalado por tier queda
    // consultable en siku_turns (§6.2); `model` es el modelo FINAL que respondió.
    tier,
    model: telemetry.finalModel,
    escalated: telemetry.escalated,
    inputTokens: telemetry.inputTokens,
    outputTokens: telemetry.outputTokens,
    latencyMs: Date.now() - telemetry.startedAt,
    toolCalls: telemetry.toolCalls,
    validatorErrors: telemetry.validatorErrors,
    validatorWarnings: telemetry.validatorWarnings,
    outputBlocks: telemetry.outputBlocks,
  };
}

export async function runSikuLoop(options: RunSikuLoopOptions): Promise<void> {
  const { tier, context } = options;
  const { model } = selectModel(tier, context.surface);
  const telemetry: TurnTelemetry = {
    // [F1] turnId por invocación del loop (un POST /stream = un turno). Viaja en cada
    // evento SSE `metadata` y ancla el feedback del cliente + la fila de siku_turns.
    turnId: globalThis.crypto.randomUUID(),
    startedAt: Date.now(),
    inputTokens: 0,
    outputTokens: 0,
    toolCalls: [],
    validatorErrors: 0,
    validatorWarnings: 0,
    outputBlocks: null,
    roundsCompleted: 0,
    escalated: false,
    finalModel: model,
  };

  try {
    await runSikuLoopRounds(options, telemetry);
  } finally {
    // Sin al menos una respuesta del modelo no hay turno que contabilizar (p. ej.
    // provider error inmediato con 0 tokens) — evita filas vacías en siku_turns.
    if (options.onTurnComplete && telemetry.roundsCompleted > 0) {
      try {
        options.onTurnComplete(toTurnSummary(telemetry, tier));
      } catch (err) {
        // La persistencia jamás rompe el stream (SIKU_LEARNING_SPEC.md §2.4).
        console.error('[siku] agentic-loop: onTurnComplete falló (ignorado)', err);
      }
    }
  }
}

async function runSikuLoopRounds(
  options: RunSikuLoopOptions,
  telemetry: TurnTelemetry,
): Promise<void> {
  const { anthropic, systemPrompt, context, writer, signal } = options;
  const toolDefs = getToolsForSurface(context.surface);
  const tools = toolDefs.map((tool) => toAnthropicToolParam(tool) as Anthropic.Tool);
  const toolDefsByName = new Map(toolDefs.map((t) => [t.name, t]));

  // [F2, SIKU_LEARNING_SPEC.md §6.1] Router v2: tier/model son MUTABLES dentro del
  // turno. El 1er fallo de un tipo se devuelve al modelo como tool_result is_error
  // (autocorrección en el mismo tier); al 2º fallo del mismo tipo, decideFallback
  // escala y la SIGUIENTE ronda rehace la llamada con el modelo del tier superior
  // (la conversación se conserva — solo cambia `model` del próximo messages.stream).
  let currentTier = options.tier;
  let { model, maxTokens } = selectModel(currentTier, context.surface);
  const failuresByKind: Record<FailureKind, number> = {
    malformed_tool_input: 0,
    validator_red: 0,
    provider_error: 0,
  };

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

    telemetry.roundsCompleted++;
    telemetry.inputTokens += finalMessage.usage.input_tokens;
    telemetry.outputTokens += finalMessage.usage.output_tokens;
    telemetry.finalModel = model;

    writer.send({
      type: 'metadata',
      model,
      tier: currentTier,
      inputTokens: finalMessage.usage.input_tokens,
      outputTokens: finalMessage.usage.output_tokens,
      turnId: telemetry.turnId,
      // [F2, §6.1] Solo se emite cuando el turno ya escaló — cambio aditivo.
      ...(telemetry.escalated ? { escalated: true } : {}),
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
      // Audit trail §12.3 (SIKU_SPEC.md): toda tool call del turno, server y frontend.
      telemetry.toolCalls.push({ name: block.name, ts: new Date().toISOString() });

      if (def?.executesOn === 'frontend') {
        writer.send({ type: 'tool_frontend', id: block.id, name: block.name, input: block.input });
        hitFrontendTool = true;
        continue;
      }

      try {
        const output = runServerTool(block.name, block.input, context, toolDefsByName);
        captureSessionToolOutput(block.name, output, telemetry);
        // [F2, §6.1] Propuesta en rojo (generate/refine con errores del validador):
        // cuenta como fallo de capacidad del tier aunque el tool ejecutara sin lanzar.
        if (sessionOutputHasValidatorErrors(block.name, output)) {
          failuresByKind.validator_red++;
        }
        writer.send({ type: 'tool_result', tool_call_id: block.id, output, isError: false });
        serverResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(output),
        });
      } catch (err) {
        // [F2, §6.1] Solo el input Zod inválido señala falta de capacidad del modelo;
        // otros errores de ejecución del tool no escalan.
        if (err instanceof MalformedToolInputError) {
          failuresByKind.malformed_tool_input++;
        }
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

    // [F2, §6.1] Escalado: al 2º fallo acumulado del mismo tipo en el tier actual,
    // decideFallback sube de tier y la siguiente ronda reintenta con el modelo nuevo.
    // El contador del tipo escalado se resetea para que el tier superior tenga sus
    // propios 2 intentos antes de volver a escalar (T2 → T3).
    for (const kind of ['malformed_tool_input', 'validator_red'] as const) {
      const nextTier = decideFallback(currentTier, kind, failuresByKind[kind]);
      if (nextTier) {
        currentTier = nextTier;
        ({ model, maxTokens } = selectModel(currentTier, context.surface));
        failuresByKind[kind] = 0;
        telemetry.escalated = true;
        break;
      }
    }
  }

  writer.send({
    type: 'error',
    code: 'MAX_TOOL_ROUNDTRIPS',
    message: `Se alcanzó el límite de ${MAX_TOOL_ROUNDTRIPS} llamadas a herramientas sin resolución.`,
  });
}
