// SSE writer + response helper for the Siku agentic endpoint (SIKU_SPEC.md §6).
// Runtime-agnostic (Web Streams API — works in Next.js Node and Edge runtimes alike).

import type { SSEEvent } from '../types';

const encoder = new TextEncoder();

export class SSEWriter {
  constructor(private readonly controller: ReadableStreamDefaultController<Uint8Array>) {}

  send(event: SSEEvent): void {
    this.controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
  }

  /** Comment-line ping so intermediary proxies don't time out a long-idle stream. */
  keepalive(): void {
    this.controller.enqueue(encoder.encode(': keepalive\n\n'));
  }

  close(): void {
    this.controller.close();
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

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const writer = new SSEWriter(controller);
      keepaliveTimer = setInterval(() => writer.keepalive(), KEEPALIVE_INTERVAL_MS);

      produce(writer, abortController.signal)
        .catch((err) => {
          writer.send({
            type: 'error',
            code: 'INTERNAL',
            message: err instanceof Error ? err.message : 'Unknown error',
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
      // Client disconnected mid-stream — stop the keepalive and signal the agentic
      // loop to stop making further LLM/tool calls.
      if (keepaliveTimer) clearInterval(keepaliveTimer);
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
