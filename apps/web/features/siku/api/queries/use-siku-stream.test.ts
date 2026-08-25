// Tests de useSikuStream — cubren los dos puntos frágiles del protocolo:
// 1) parsing SSE robusto (frame residual sin \n\n final, data: multilínea, \r\n,
//    keepalives) — parseSseStream se exporta solo para esto.
// 2) integridad del historial cuando un turno usa server-tools pero NO acaba en
//    tool frontend: el hook debe appendear el mensaje `role:'tool'` con TODOS los
//    tool_results del turno en UN solo mensaje (contrato Anthropic: tool_use sin
//    tool_result → 400), propagando `is_error` cuando el server lo reportó.

import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/env', () => ({
  env: { NEXT_PUBLIC_SIKU_SERVICE_URL: 'http://siku.test' },
}));

vi.mock('@/lib/auth/session', () => ({
  getAccessToken: () => 'test-token',
}));

vi.mock('@/lib/auth/refresh-session', () => ({
  refreshSession: vi.fn(async () => false),
}));

import { parseSseStream, useSikuStream } from './use-siku-stream';

/** Respuesta SSE construida a partir de chunks crudos (control total del framing). */
function sseResponse(chunks: string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

async function collectEvents(chunks: string[]) {
  const events = [];
  for await (const event of parseSseStream(sseResponse(chunks))) {
    events.push(event);
  }
  return events;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('parseSseStream', () => {
  it('procesa el frame residual cuando el stream se cierra sin \\n\\n final', async () => {
    const events = await collectEvents([
      'data: {"type":"text_delta","delta":"ho"}\n\n',
      // Último frame completo pero SIN el separador final — no debe perderse.
      'data: {"type":"text_done","text":"hola"}',
    ]);
    expect(events).toEqual([
      { type: 'text_delta', delta: 'ho' },
      { type: 'text_done', text: 'hola' },
    ]);
  });

  it('une todas las líneas data: de un frame multilínea', async () => {
    // Payload JSON repartido en dos líneas data: del mismo frame (spec SSE: se
    // unen con \n). Con el antiguo .find() solo se leía la primera y el frame
    // se descartaba como malformado.
    const events = await collectEvents(['data: {"type":"text_done",\ndata: "text":"hola"}\n\n']);
    expect(events).toEqual([{ type: 'text_done', text: 'hola' }]);
  });

  it('tolera separadores \\r\\n, incluso cortados entre chunks', async () => {
    const events = await collectEvents([
      // El \r queda al final del chunk y el \n llega en el siguiente.
      'data: {"type":"text_delta","delta":"a"}\r',
      '\n\r\ndata: {"type":"done"}\r\n\r\n',
    ]);
    expect(events).toEqual([{ type: 'text_delta', delta: 'a' }, { type: 'done' }]);
  });

  it('ignora keepalives (: comment) y frames malformados', async () => {
    const events = await collectEvents([
      ': keepalive\n\n',
      'no-es-un-frame\n\n',
      'data: {json roto\n\n',
      'data: {"type":"done"}\n\n',
    ]);
    expect(events).toEqual([{ type: 'done' }]);
  });
});

describe('useSikuStream — historial con server-tools sin tool frontend', () => {
  const frame = (event: object) => `data: ${JSON.stringify(event)}\n\n`;

  it('appendea el mensaje tool con TODOS los resultados server-resueltos (batch único) y propaga is_error', async () => {
    const fetchMock = vi.fn(async () =>
      sseResponse([
        frame({
          type: 'tool_call',
          id: 't1',
          name: 'session.generate',
          input: { a: 1 },
        }),
        frame({
          type: 'tool_result',
          tool_call_id: 't1',
          output: { ok: true },
          isError: false,
        }),
        frame({
          type: 'tool_call',
          id: 't2',
          name: 'session.validate',
          input: {},
        }),
        frame({
          type: 'tool_result',
          tool_call_id: 't2',
          output: 'boom',
          isError: true,
        }),
        frame({ type: 'text_done', text: 'Listo, sesión generada.' }),
        frame({ type: 'done' }),
      ]),
    );
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() =>
      useSikuStream({
        surface: 'session_generator',
        buildContext: () => ({
          surface: 'session_generator',
          userId: 'u1',
          sport: 'swimming',
          currentRoute: '/es/planning',
          activeSessionBlocks: [],
        }),
        onFrontendTool: vi.fn(async () => null),
      }),
    );

    act(() => {
      result.current.sendMessage('genera una sesión');
    });

    await waitFor(() => expect(result.current.messages).toHaveLength(3));
    await waitFor(() => expect(result.current.isStreaming).toBe(false));

    expect(result.current.messages[0]).toEqual({
      role: 'user',
      content: 'genera una sesión',
    });

    // El assistant lleva el texto + los dos tool_use del turno.
    expect(result.current.messages[1]).toEqual({
      role: 'assistant',
      content: [
        { type: 'text', text: 'Listo, sesión generada.' },
        {
          type: 'tool_use',
          id: 't1',
          name: 'session.generate',
          input: { a: 1 },
        },
        { type: 'tool_use', id: 't2', name: 'session.validate', input: {} },
      ],
    });

    // UN solo mensaje tool con el batch completo de tool_results; el fallido
    // marca is_error: true, el resto ni siquiera incluye la clave.
    expect(result.current.messages[2]).toEqual({
      role: 'tool',
      content: [
        {
          type: 'tool_result',
          tool_use_id: 't1',
          content: JSON.stringify({ ok: true }),
        },
        {
          type: 'tool_result',
          tool_use_id: 't2',
          content: JSON.stringify('boom'),
          is_error: true,
        },
      ],
    });

    // Sin tool frontend NO hay POST de continuación: el server ya resolvió todo.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBeNull();
  });

  it('no envía un segundo turno mientras hay un stream en curso (guard doble envío)', async () => {
    let releaseStream: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      releaseStream = resolve;
    });
    const encoder = new TextEncoder();
    const fetchMock = vi.fn(
      async () =>
        new Response(
          new ReadableStream<Uint8Array>({
            async start(controller) {
              await gate; // mantiene el primer stream abierto hasta liberar
              controller.enqueue(encoder.encode(frame({ type: 'text_done', text: 'ok' })));
              controller.close();
            },
          }),
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() =>
      useSikuStream({
        surface: 'session_generator',
        buildContext: () => ({
          surface: 'session_generator',
          userId: 'u1',
          sport: 'swimming',
          currentRoute: '/es/planning',
          activeSessionBlocks: [],
        }),
        onFrontendTool: vi.fn(async () => null),
      }),
    );

    act(() => {
      result.current.sendMessage('primero');
      result.current.sendMessage('segundo'); // debe ignorarse
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    // Solo el primer mensaje user entró al historial.
    expect(result.current.messages).toEqual([{ role: 'user', content: 'primero' }]);

    releaseStream?.();
    await waitFor(() => expect(result.current.isStreaming).toBe(false));
  });
});

