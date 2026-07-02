'use client';

// useSikuStream — drives POST /api/siku/stream, parses the SSE protocol
// (SIKU_SPEC.md §6) and resumes the loop after a frontend tool resolves (§6 "Client
// reconnection", §9.2). Not a TanStack Query hook (no request/response caching makes
// sense for a stream), kept under api/queries/ anyway per this feature's network-hook
// convention.
//
// [Correctness note] When an assistant turn emits tool_use blocks, Anthropic requires
// ALL of them to have a matching tool_result in the immediately following turn — not
// just the frontend one we're waiting on. This hook tracks every `tool_call` +
// `tool_result` SSE event of a turn so the follow-up POST includes a complete batch,
// even if the model mixed server tools (already resolved) with a frontend tool
// (resolved after the user confirms).

import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import type { SSEEvent, SikuContentBlock, SikuContext, SikuMessage, SikuSurface } from '@tv/siku';
import { useCallback, useRef, useState } from 'react';

// [v1.2, SIKU_SPEC.md §2.1] El motor vive en apps/siku-service (cross-origin) desde que
// se extrajo de apps/web. Fallback a localhost:3300 solo en dev cuando la env var no
// está seteada (mismo puerto que apps/siku-service/package.json `dev`).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

export interface SikuFrontendToolCall {
  id: string;
  name: string;
  input: unknown;
}

/**
 * Carries enough structure (HTTP status / SSE error code) for
 * `friendlySikuErrorMessage` to map to a message the end user can act on —
 * `err.message` alone (e.g. "Siku stream falló: HTTP 503") is a debugging
 * string, never shown as-is in the chat UI.
 */
class SikuStreamError extends Error {
  constructor(
    message: string,
    public readonly httpStatus?: number,
    public readonly sseCode?: string,
  ) {
    super(message);
    this.name = 'SikuStreamError';
  }
}

/** User-facing (Spanish) translation of a failed SIKU turn — never a raw error string. */
function friendlySikuErrorMessage(err: unknown): string {
  if (err instanceof SikuStreamError) {
    if (err.httpStatus === 503) {
      return 'SIKU no está disponible en este momento. Inténtalo de nuevo en unos minutos.';
    }
    if (err.httpStatus === 401 || err.httpStatus === 403) {
      return 'Tu sesión no es válida. Vuelve a iniciar sesión para seguir usando SIKU.';
    }
    if (err.httpStatus === 429) {
      return 'Has enviado demasiados mensajes seguidos a SIKU. Espera un momento y vuelve a intentarlo.';
    }
    if (err.sseCode === 'MAX_TOOL_ROUNDTRIPS') {
      return 'SIKU no ha podido completar la respuesta. Prueba a reformular tu petición.';
    }
  }
  return 'No se pudo conectar con SIKU. Inténtalo de nuevo en unos minutos.';
}

export interface UseSikuStreamOptions {
  surface: SikuSurface;
  buildContext: () => SikuContext;
  onFrontendTool: (event: SikuFrontendToolCall) => Promise<unknown>;
}

async function* parseSseStream(response: Response): AsyncGenerator<SSEEvent> {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      const dataLine = frame.split('\n').find((line) => line.startsWith('data: '));
      if (!dataLine) continue; // keepalive comment or malformed frame
      try {
        yield JSON.parse(dataLine.slice('data: '.length)) as SSEEvent;
      } catch {
        // ignore malformed frame
      }
    }
  }
}

export function useSikuStream({ surface, buildContext, onFrontendTool }: UseSikuStreamOptions) {
  const [messages, setMessages] = useState<SikuMessage[]>([]);
  const [streamingText, setStreamingText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesRef = useRef<SikuMessage[]>([]);
  messagesRef.current = messages;

  const runTurn = useCallback(
    async (history: SikuMessage[]) => {
      setIsStreaming(true);
      setStreamingText('');
      setError(null);

      try {
        const token = getAccessToken();
        const response = await fetch(`${SIKU_SERVICE_URL}/api/siku/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ surface, messages: history, context: buildContext() }),
        });

        if (!response.ok || !response.body) {
          throw new SikuStreamError(`Siku stream falló: HTTP ${response.status}`, response.status);
        }

        let assistantText = '';
        const toolCalls: SikuFrontendToolCall[] = [];
        const serverResolvedResults = new Map<string, unknown>();
        let pendingFrontendCall: SikuFrontendToolCall | null = null;

        for await (const event of parseSseStream(response)) {
          switch (event.type) {
            case 'text_delta':
              assistantText += event.delta;
              setStreamingText((prev) => prev + event.delta);
              break;
            case 'text_done':
              assistantText = event.text;
              break;
            case 'tool_call':
              toolCalls.push({ id: event.id, name: event.name, input: event.input });
              break;
            case 'tool_result':
              serverResolvedResults.set(event.tool_call_id, event.output);
              break;
            case 'tool_frontend':
              pendingFrontendCall = { id: event.id, name: event.name, input: event.input };
              break;
            case 'error':
              throw new SikuStreamError(event.message, undefined, event.code);
            default:
              break;
          }
        }

        setStreamingText('');

        if (toolCalls.length === 0 && !assistantText) {
          // Stream ended with nothing to show (e.g. only server-tool rounds already
          // consumed internally) — nothing to append to history this turn.
          return;
        }

        const assistantContent: SikuContentBlock[] = [];
        if (assistantText) assistantContent.push({ type: 'text', text: assistantText });
        for (const call of toolCalls) {
          assistantContent.push({
            type: 'tool_use',
            id: call.id,
            name: call.name,
            input: call.input,
          });
        }

        const assistantMessage: SikuMessage = {
          role: 'assistant',
          content: assistantContent.length > 0 ? assistantContent : assistantText,
        };
        let nextHistory = [...history, assistantMessage];
        setMessages(nextHistory);

        if (!pendingFrontendCall) return;

        const frontendResult = await onFrontendTool(pendingFrontendCall);
        serverResolvedResults.set(pendingFrontendCall.id, frontendResult);

        const toolResultBlocks: SikuContentBlock[] = toolCalls.map((call) => ({
          type: 'tool_result',
          tool_use_id: call.id,
          content: JSON.stringify(serverResolvedResults.get(call.id) ?? null),
        }));

        const toolResultMessage: SikuMessage = { role: 'tool', content: toolResultBlocks };
        nextHistory = [...nextHistory, toolResultMessage];
        setMessages(nextHistory);

        await runTurn(nextHistory);
      } catch (err) {
        setError(friendlySikuErrorMessage(err));
      } finally {
        setIsStreaming(false);
      }
    },
    [surface, buildContext, onFrontendTool],
  );

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const userMessage: SikuMessage = { role: 'user', content: trimmed };
      const history = [...messagesRef.current, userMessage];
      setMessages(history);
      void runTurn(history);
    },
    [runTurn],
  );

  return { messages, streamingText, isStreaming, error, sendMessage };
}
