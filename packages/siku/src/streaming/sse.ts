// SSE writer + response helper for the Siku agentic endpoint (SIKU_SPEC.md §6).
// Runtime-agnostic (Web Streams API — works in Next.js Node and Edge runtimes alike).

import type { SSEEvent } from '../types';

const encoder = new TextEncoder();

export class SSEWriter {
  // Tras cancel()/close() el controller está cerrado y cualquier enqueue lanza; ese
  // throw dentro de un .catch produciría una promesa rechazada sin handler (Node 20
  // tumba el proceso). Con el flag, send()/keepalive() pasan a ser no-ops silenciosos.
  private closed = false;

  constructor(private readonly controller: ReadableStreamDefaultController<Uint8Array>) {}

  /** El cliente se desconectó (cancel del ReadableStream) — no volver a escribir. */
  markClosed(): void {
    this.closed = true;
  }

  send(event: SSEEvent): void {
    if (this.closed) return;
    try {
      this.controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
    } catch {
      // Controller cerrado entre el check y el enqueue (carrera con cancel) — no-op.
      this.closed = true;
    }
  }

  /** Comment-line ping so intermediary proxies don't time out a long-idle stream. */
  keepalive(): void {
    if (this.closed) return;
    try {
      this.controller.enqueue(encoder.encode(': keepalive\n\n'));
    } catch {
      this.closed = true;
    }
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    try {
      this.controller.close();
    } catch {
      // Carrera con cancel() del stream — ya estaba cerrado, no-op.
    }
  }
}

const KEEPALIVE_INTERVAL_MS = 20_000;

/**
 * Builds a `text/event-stream` Response and runs `produce` against an SSEWriter,
 * sending a keepalive comment every 20s (SIKU_SPEC.md §6) until the writer closes.
 * `produce` is responsible for calling `writer.send({ type: 'done' })` (or `'error'`)
 * and `writer.close()` when the agentic loop finishes.
 */
export function createSseResponse(
  produce: (writer: SSEWriter, signal: AbortSignal) => Promise<void>,
): Response {
  const abortController = new AbortController();
  let keepaliveTimer: ReturnType<typeof setInterval> | undefined;
  let writer: SSEWriter | undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      writer = new SSEWriter(controller);
      const w = writer;
      keepaliveTimer = setInterval(() => w.keepalive(), KEEPALIVE_INTERVAL_MS);

      produce(w, abortController.signal)
        .catch((err) => {
          // Cliente desconectado: no hay a quién emitirle el error (y el intento de
          // enqueue sobre el controller cerrado sería otro throw en cadena).
          if (abortController.signal.aborted) return;
          // No filtrar err.message crudo al cliente — detalle solo server-side.
          console.error('[siku] createSseResponse: produce() failed', err);
          w.send({
            type: 'error',
            code: 'INTERNAL',
            message: 'Error interno del servicio Siku.',
          });
        })
        .finally(() => {
          if (keepaliveTimer) clearInterval(keepaliveTimer);
          try {
            controller.close();
          } catch {
            // already closed by produce() itself — fine.
          }
        });
    },
    cancel() {
      // Client disconnected mid-stream — stop the keepalive, mark the writer so no
      // further send() touches the closed controller, and signal the agentic loop to
      // stop making further LLM/tool calls.
      if (keepaliveTimer) clearInterval(keepaliveTimer);
      writer?.markClosed();
      abortController.abort();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no', // disable nginx-style buffering if this ever sits behind one
    },
  });
}
