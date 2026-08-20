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
// (resolved after the user confirms). That batch is appended to the history even when
// the turn does NOT end in a frontend tool: without it, the next POST would carry
// tool_use blocks sin tool_result y Anthropic respondería 400 (conversación rota).

import { sendSikuFeedback } from '@/features/siku/api/feedback';
import { refreshSession } from '@/lib/auth/refresh-session';
import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import type {
  SSEEvent,
  SikuContentBlock,
  SikuContext,
  SikuMessage,
  SikuSurface,
} from '@tv/siku-contracts';
import { useCallback, useEffect, useRef, useState } from 'react';

// [v1.2, SIKU_SPEC.md §2.1] El motor vive en apps/siku-service (cross-origin) desde que
// se extrajo de apps/web. Fallback a localhost:3300 solo en dev cuando la env var no
// está seteada (mismo puerto que apps/siku-service/package.json `dev`).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

// Stable empty array to avoid creating a new [] on every render when
// initialMessages is not provided — prevents infinite re-render loops
// in the useEffect that syncs messages on activeConversationId change.
const EMPTY_MESSAGES: SikuMessage[] = [];

// Tope de continuaciones (POSTs de seguimiento tras un tool frontend) por turno de
// usuario. Los tools auto-resueltos (session.select_node, nav.navigate) no requieren
// confirmación, así que sin tope un modelo que encadene tool_frontend sin parar
// generaría un bucle infinito de roundtrips.
const MAX_TOOL_ROUNDTRIPS = 5;

export interface SikuFrontendToolCall {
  id: string;
  name: string;
  input: unknown;
  extra_content?: unknown;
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
    if (err.sseCode === 'PROVIDER_RATE_LIMIT') {
      return 'El proveedor de IA está temporalmente saturado. Espera unos segundos y vuelve a intentarlo.';
    }
    if (err.sseCode === 'PROVIDER_OVERLOADED') {
      return 'El proveedor de IA está sobrecargado. Inténtalo de nuevo en unos minutos.';
    }
    if (err.sseCode === 'INTERNAL') {
      return 'SIKU ha tenido un error interno. Inténtalo de nuevo en unos minutos.';
    }
    if (err.sseCode === 'MAX_TOOL_ROUNDTRIPS') {
      return 'SIKU no ha podido completar la respuesta. Prueba a reformular tu petición.';
    }
  }
  return 'No se pudo conectar con SIKU. Inténtalo de nuevo en unos minutos.';
}

export interface UseSikuStreamOptions {
  surface: SikuSurface;
  activeConversationId?: string | null;
  initialMessages?: SikuMessage[];
  buildContext: () => SikuContext;
  onFrontendTool: (event: SikuFrontendToolCall) => Promise<unknown>;
  onConversationIdReceived?: (id: string) => void;
}

/**
 * Une TODAS las líneas `data:` de un frame SSE (la spec permite payload multilínea:
 * cada línea `data:` aporta un fragmento y se unen con \n). Devuelve null para
 * keepalives (`: comment`) y frames malformados.
 */
function parseSseFrame(frame: string): SSEEvent | null {
  const payload = frame
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    // La spec SSE descarta UN espacio inicial tras los dos puntos (si existe).
    .map((line) => line.slice('data:'.length).replace(/^ /, ''))
    .join('\n');
  if (!payload) return null; // keepalive comment o frame malformado
  try {
    return JSON.parse(payload) as SSEEvent;
  } catch {
    return null; // ignore malformed frame
  }
}

// Exportado solo para tests unitarios (no forma parte de la API pública del feature).
export async function* parseSseStream(response: Response): AsyncGenerator<SSEEvent> {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    // Normaliza \r\n → \n sobre TODO el buffer acumulado: el resto pendiente nunca
    // contiene un separador de frame ya emitido, así que re-normalizarlo es
    // idempotente y cubre un \r que quedó cortado al final del chunk anterior.
    buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, '\n');
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      const event = parseSseFrame(frame);
      if (event) yield event;
    }
  }

  // Frame residual: un stream que se cierra sin el \n\n final aún puede contener un
  // frame completo (p. ej. `data: {...}` justo antes del cierre) — no lo tiramos.
  buffer = (buffer + decoder.decode()).replace(/\r\n/g, '\n');
  if (buffer) {
    const event = parseSseFrame(buffer);
    if (event) yield event;
  }
}

export function useSikuStream({
  surface,
  activeConversationId,
  initialMessages = EMPTY_MESSAGES,
  buildContext,
  onFrontendTool,
  onConversationIdReceived,
}: UseSikuStreamOptions) {
  const [messages, setMessages] = useState<SikuMessage[]>(initialMessages);

  // Sync messages if activeConversationId changes — intentionally keyed ONLY on
  // activeConversationId so that a new `[]` default reference doesn't re-fire this
  // on every render (was causing "Maximum update depth exceeded" infinite loops).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setMessages(initialMessages);
  }, [activeConversationId]);

  const [streamingText, setStreamingText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesRef = useRef<SikuMessage[]>([]);
  messagesRef.current = messages;
  // Guard síncrono contra doble envío: isStreaming (estado React) puede quedarse
  // stale dentro del mismo tick; el ref refleja el valor real al instante.
  const isStreamingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  // [F1, SIKU_LEARNING_SPEC.md §2.1] turnId del último evento SSE `metadata` recibido
  // — ancla del feedback capture (accepted/rejected/rating usan este id vía el panel).
  const lastTurnIdRef = useRef<string | null>(null);
  // turnId de la última propuesta (session.apply_blocks) que el usuario NO llegó a
  // aplicar: si pide otra generación en el mismo hilo, eso ES el evento `regenerated`.
  const unappliedProposalTurnRef = useRef<string | null>(null);

  // Aborta el stream en curso al desmontar el componente que usa el hook (p. ej.
  // el tool nav.navigate desmonta el panel a mitad de roundtrip): cancela el fetch
  // pendiente y evita que se dispare el POST de continuación.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  /**
   * POST crudo al servicio SIKU. No pasa por `apiClient` (ky) porque es un stream
   * cross-origin, así que replica aquí su handshake de refresh: ante un 401 se
   * intenta `refreshSession()` (single-flight compartido con apiClient) y se
   * reintenta UNA sola vez; si el retry vuelve a 401, el error amigable de sesión
   * inválida sigue su curso en el caller.
   */
  const postStream = useCallback(
    async (history: SikuMessage[], signal: AbortSignal): Promise<Response> => {
      const doFetch = () => {
        const token = getAccessToken();
        return fetch(`${SIKU_SERVICE_URL}/api/siku/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            surface,
            conversationId: activeConversationId || undefined,
            messages: history,
            context: buildContext(),
          }),
          signal,
        });
      };

      let response = await doFetch();
      if (response.status === 401 && !signal.aborted) {
        const refreshed = await refreshSession();
        if (refreshed && !signal.aborted) {
          response = await doFetch();
        }
      }
      return response;
    },
    [surface, buildContext],
  );

  const runTurn = useCallback(
    async (history: SikuMessage[], roundtrip = 0): Promise<void> => {
      const signal = abortRef.current?.signal;
      setIsStreaming(true);
      isStreamingRef.current = true;
      setStreamingText('');
      setError(null);

      try {
        if (roundtrip > MAX_TOOL_ROUNDTRIPS) {
          throw new SikuStreamError(
            `Turno excedió el tope de ${MAX_TOOL_ROUNDTRIPS} continuaciones de tools`,
            undefined,
            'MAX_TOOL_ROUNDTRIPS',
          );
        }

        const response = await postStream(history, signal ?? new AbortController().signal);

        if (!response.ok || !response.body) {
          throw new SikuStreamError(`Siku stream falló: HTTP ${response.status}`, response.status);
        }

        let assistantText = '';
        const toolCalls: SikuFrontendToolCall[] = [];
        const serverResolvedResults = new Map<string, { output: unknown; isError: boolean }>();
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
              toolCalls.push({
                id: event.id,
                name: event.name,
                input: event.input,
                ...(event.extra_content ? { extra_content: event.extra_content } : {}),
              });
              break;
            case 'tool_result':
              serverResolvedResults.set(event.tool_call_id, {
                output: event.output,
                isError: event.isError,
              });
              break;
            case 'tool_frontend':
              pendingFrontendCall = {
                id: event.id,
                name: event.name,
                input: event.input,
                ...(event.extra_content ? { extra_content: event.extra_content } : {}),
              };
              // Propuesta de bloques en vuelo: si el usuario no la aplica y pide otra
              // generación, el próximo sendMessage emitirá `regenerated` (F1 §2.1).
              // El `metadata` del round llega ANTES que los eventos de tools, así que
              // lastTurnIdRef ya apunta al turno de esta propuesta.
              if (event.name === 'session.apply_blocks') {
                unappliedProposalTurnRef.current = lastTurnIdRef.current;
              }
              break;
            case 'metadata':
              lastTurnIdRef.current = event.turnId;
              if (event.conversationId && onConversationIdReceived) {
                onConversationIdReceived(event.conversationId);
              }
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
            ...(call.extra_content ? { extra_content: call.extra_content } : {}),
          });
        }

        const assistantMessage: SikuMessage = {
          role: 'assistant',
          content: assistantContent.length > 0 ? assistantContent : assistantText,
        };
        let nextHistory = [...history, assistantMessage];
        setMessages(nextHistory);

        // Todos los tool_results de un mismo assistant turn van en UN solo mensaje
        // tool (batching del contrato Anthropic — ver nota de cabecera). `is_error`
        // se propaga tal cual llegó en el evento SSE para que el modelo sepa que
        // ese tool falló (message.schema.ts lo soporta).
        const buildToolResultBlocks = (): SikuContentBlock[] =>
          toolCalls.map((call) => {
            const resolved = serverResolvedResults.get(call.id);
            return {
              type: 'tool_result',
              tool_use_id: call.id,
              content: JSON.stringify(resolved?.output ?? null),
              ...(resolved?.isError ? { is_error: true } : {}),
            };
          });

        if (!pendingFrontendCall) {
          // Turno con server-tools pero SIN tool frontend: el mensaje assistant ya
          // lleva bloques tool_use, así que el historial DEBE incluir también sus
          // tool_results (resueltos por el server durante el stream). Sin esto, el
          // siguiente POST violaría el contrato de Anthropic (tool_use sin
          // tool_result → 400) y la conversación quedaría rota para siempre.
          if (toolCalls.length > 0) {
            const toolResultMessage: SikuMessage = {
              role: 'tool',
              content: buildToolResultBlocks(),
            };
            setMessages([...nextHistory, toolResultMessage]);
          }
          return;
        }

        const frontendResult = await onFrontendTool(pendingFrontendCall);
        // Propuesta aplicada → ya no hay "propuesta sin aplicar" que convertir en
        // `regenerated` en el siguiente mensaje. (Si el usuario canceló, el ref se
        // conserva: un rechazo seguido de nueva petición ES un regenerated — §2.1.)
        if (
          pendingFrontendCall.name === 'session.apply_blocks' &&
          typeof frontendResult === 'object' &&
          frontendResult !== null &&
          (frontendResult as { applied?: boolean }).applied === true
        ) {
          unappliedProposalTurnRef.current = null;
        }
        // El tool frontend puede haber desmontado el panel (nav.navigate) — si el
        // stream fue abortado, no disparamos el POST de continuación.
        if (signal?.aborted) return;
        serverResolvedResults.set(pendingFrontendCall.id, {
          output: frontendResult,
          isError: false,
        });

        const toolResultMessage: SikuMessage = {
          role: 'tool',
          content: buildToolResultBlocks(),
        };
        nextHistory = [...nextHistory, toolResultMessage];
        setMessages(nextHistory);

        await runTurn(nextHistory, roundtrip + 1);
      } catch (err) {
        // Abort (desmontaje del panel / navegación): salida silenciosa — pintar
        // "No se pudo conectar con SIKU" en un panel que se está desmontando sería
        // un falso error para el usuario.
        if ((err instanceof Error && err.name === 'AbortError') || signal?.aborted) return;
        setError(friendlySikuErrorMessage(err));
      } finally {
        setIsStreaming(false);
        isStreamingRef.current = false;
      }
    },
    [postStream, onFrontendTool],
  );

  const sendMessage = useCallback(
    (text: string) => {
      // Guard de doble envío: un turno en curso (stream o roundtrip de tools) no
      // admite otro POST en paralelo — rompería el historial intercalado.
      if (isStreamingRef.current) return;
      const trimmed = text.trim();
      if (!trimmed) return;
      // [F1 §2.1] Nueva petición con una propuesta previa sin aplicar en el mismo
      // hilo → evento `regenerated` sobre el turno de aquella propuesta. Fire-and-
      // forget: jamás bloquea el envío del mensaje.
      if (unappliedProposalTurnRef.current) {
        sendSikuFeedback({
          turn_id: unappliedProposalTurnRef.current,
          surface,
          kind: 'regenerated',
        });
        unappliedProposalTurnRef.current = null;
      }
      abortRef.current = new AbortController();
      const userMessage: SikuMessage = { role: 'user', content: trimmed };
      const history = [...messagesRef.current, userMessage];
      setMessages(history);
      void runTurn(history, 0);
    },
    [runTurn, surface],
  );

  const getLastTurnId = useCallback(() => lastTurnIdRef.current, []);

  const stop = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    
    // Si hay texto parcial generado, guardarlo como un mensaje final
    setStreamingText((currentStreamingText) => {
      if (currentStreamingText) {
        const partialMessage: SikuMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: currentStreamingText + ' [Detenido por el usuario]',
        };
        setMessages((prev) => [...prev, partialMessage]);
      }
      return '';
    });

    setIsStreaming(false);
    isStreamingRef.current = false;
  }, []);

  return {
    messages,
    streamingText,
    isStreaming,
    error,
    sendMessage,
    stop,
    getLastTurnId,
  };
}
