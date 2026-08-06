// MSW handlers — MESSAGING (mensajería coach ↔ atleta, R010).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy endpoints de mensajería.
// El contrato Zod (.strict()) + estos mocks SON la spec ejecutable que permite
// desarrollar /messages sin backend (NEXT_PUBLIC_MOCK_API=true).
//
// 📘 Guía de integración: `apps/web/docs/specs/MESSAGING_BACKEND_ALIGNMENT.md`.
//
// Este mock NO es un devolvedor de JSON fijo: implementa de verdad la semántica que
// el backend tendrá que implementar —paginación por cursor, idempotencia por
// clientMessageId y recibos de lectura— porque es la única forma de que el cliente
// que se desarrolla encima sea el mismo que funcionará contra el backend real. Un
// mock que se traga los envíos esconde justo los fallos que hay que ver.
//
// Cubre los 5 endpoints HTTP declarados en features/messaging/api/contracts/.
// El canal en vivo (SSE, stream.contract.ts) NO se mockea: MSW no sirve
// text/event-stream de forma fiable en Service Worker, y el cliente ya cae a
// polling cuando el canal está apagado. Ver el doc para probarlo contra backend.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import messagesFx from './fixtures/messages.json';
import threadsFx from './fixtures/threads.json';

const API = getApiBaseUrl();

/** Tamaño de página por defecto si la petición no manda `limit`. */
const DEFAULT_LIMIT = 40;

/** Tras cuántos segundos el "otro" da por leídos mis mensajes (simulación). */
const PEER_READ_AFTER_SEC = 4;

interface MockMessage {
  id: string;
  threadId: string;
  senderId: string;
  clientMessageId?: string | null;
  authorKind: string;
  authorName: string | null;
  authorInitials: string | null;
  kind: string;
  text: string;
  sentAtUtc: string;
  readAtUtc?: string;
  [key: string]: unknown;
}

type MessagesByThread = Record<string, { currentUserId: string; messages: MockMessage[] }>;
const messagesByThread = messagesFx as unknown as MessagesByThread;

/**
 * Las fechas del fixture son fijas (junio de 2026): servidas tal cual, la pantalla
 * enseña "5/6" donde debería decir "Hoy" y el hilo parece muerto. Se desplazan todas
 * por el mismo delta para que la conversación más reciente caiga en el ahora,
 * conservando las distancias entre mensajes ("Ayer", "Lun", horas).
 */
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const anchorMs = Math.max(
  ...(threadsFx as Array<{ updatedAtUtc: string }>).map((t) => Date.parse(t.updatedAtUtc)),
);

function shiftDates<T>(value: T, deltaMs: number): T {
  if (typeof value === 'string') {
    return (ISO_RE.test(value)
      ? new Date(Date.parse(value) + deltaMs).toISOString()
      : value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((v) => shiftDates(v, deltaMs)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, shiftDates(v, deltaMs)]),
    ) as unknown as T;
  }
  return value;
}

/**
 * El desfase se congela al arrancar, NO por petición. Recalculándolo cada vez, los
 * mensajes del fixture se movían a "ahora" en cada refetch y adelantaban a los que
 * el usuario acababa de enviar, que sí llevan hora real.
 */
const DELTA_MS = Date.now() - anchorMs;
const rebase = <T>(payload: T): T => shiftDates(payload, DELTA_MS);

/**
 * Mensajes enviados durante la sesión, en memoria. No se rebasan las fechas: ya nacen
 * con la hora real. Se pierde al recargar, como corresponde a un mock.
 */
const sentByThread: Record<string, MockMessage[]> = {};

/**
 * Índice de idempotencia: clientMessageId → mensaje ya creado. Es LO MISMO que el
 * backend necesitará (índice único por threadId + clientMessageId); replicarlo aquí
 * es lo que permite probar el botón "Reintentar" sin duplicar la conversación.
 */
const byClientMessageId: Record<string, MockMessage> = {};

/** Histórico completo de un hilo, ascendente. Fixture rebasado + lo enviado en sesión. */
function fullHistory(threadId: string): { currentUserId: string; messages: MockMessage[] } | null {
  const bucket = messagesByThread[threadId];
  if (!bucket) return null;
  const base = rebase(bucket);
  const merged = [...base.messages, ...(sentByThread[threadId] ?? [])];
  merged.sort((a, b) => a.sentAtUtc.localeCompare(b.sentAtUtc));
  return { currentUserId: base.currentUserId, messages: merged };
}

/**
 * Recibo de lectura simulado: pasados PEER_READ_AFTER_SEC, el otro "ha leído" lo mío.
 * Sin esto el doble check nunca se marca y esa rama de la UI queda sin probar.
 */
function applyPeerReads(messages: MockMessage[]): MockMessage[] {
  const cutoff = Date.now() - PEER_READ_AFTER_SEC * 1000;
  return messages.map((m) => {
    if (m.authorKind !== 'me' || m.readAtUtc) return m;
    const sentMs = Date.parse(m.sentAtUtc);
    if (sentMs > cutoff) return m;
    return { ...m, readAtUtc: new Date(sentMs + PEER_READ_AFTER_SEC * 1000).toISOString() };
  });
}

export const messagingHandlers = [
  // GET messaging/threads → Thread[]
  http.get(`${API}/messaging/threads`, () => HttpResponse.json(rebase(threadsFx))),

  // GET messaging/threads/:threadId/messages?limit&before → página del histórico
  http.get(`${API}/messaging/threads/:threadId/messages`, ({ params, request }) => {
    const threadId = params.threadId as string;
    const history = fullHistory(threadId);
    if (!history) {
      return HttpResponse.json({ message: 'Thread not found' }, { status: 404 });
    }

    const url = new URL(request.url);
    const limit = Number(url.searchParams.get('limit')) || DEFAULT_LIMIT;
    const before = url.searchParams.get('before');

    const all = applyPeerReads(history.messages);

    // `before` = id del mensaje más antiguo que YA tiene el cliente: se sirve lo
    // estrictamente anterior. Un cursor que ya no existe se trata como "desde el
    // final", que es el comportamiento seguro (nunca un 500 por un cursor viejo).
    const beforeIndex = before ? all.findIndex((m) => m.id === before) : -1;
    const end = beforeIndex >= 0 ? beforeIndex : all.length;
    const start = Math.max(0, end - limit);
    const page = all.slice(start, end);

    return HttpResponse.json({
      currentUserId: history.currentUserId,
      messages: page,
      // Cursor hacia atrás = el más antiguo de esta página.
      nextCursor: start > 0 && page.length > 0 ? page[0]?.id : null,
      hasMore: start > 0,
    });
  }),

  // POST messaging/threads/:threadId/messages → el mensaje creado (201) o el ya
  // existente si el clientMessageId se repite (200, reintento idempotente).
  http.post(`${API}/messaging/threads/:threadId/messages`, async ({ params, request }) => {
    const threadId = params.threadId as string;
    const body = (await request.json()) as {
      clientMessageId?: string;
      text?: string;
      attachment?: Parameters<typeof attachmentPayload>[0] | null;
    };

    const idemKey = `${threadId}::${body.clientMessageId ?? ''}`;
    const existing = body.clientMessageId ? byClientMessageId[idemKey] : undefined;
    if (existing) {
      // Mismo mensaje, no uno nuevo. 200, no 201: el recurso ya existía.
      return HttpResponse.json(existing, { status: 200 });
    }

    const att = body.attachment ? attachmentPayload(body.attachment) : null;
    const created: MockMessage = {
      id: `msg-${threadId}-${Date.now()}`,
      threadId,
      senderId: 'usr-me',
      clientMessageId: body.clientMessageId ?? null,
      authorKind: 'me',
      authorName: null,
      authorInitials: null,
      kind: att ? att.kind : 'text',
      text: body.text ?? '',
      sentAtUtc: new Date().toISOString(),
      ...(att && 'voice' in att ? { voice: att.voice } : {}),
      ...(att && 'image' in att ? { image: att.image } : {}),
      ...(att && 'file' in att ? { file: att.file } : {}),
    };

    sentByThread[threadId] = [...(sentByThread[threadId] ?? []), created];
    if (body.clientMessageId) byClientMessageId[idemKey] = created;

    return HttpResponse.json(created, { status: 201 });
  }),

  // POST messaging/threads/:threadId/read → { ok: true }
  http.post(`${API}/messaging/threads/:threadId/read`, () => HttpResponse.json({ ok: true })),

  // POST messaging/threads/:threadId/typing → 204. Señal efímera, sin cuerpo.
  http.post(
    `${API}/messaging/threads/:threadId/typing`,
    () => new HttpResponse(null, { status: 204 }),
  ),
];

/** Mapea el descriptor de adjunto del envío al payload que devuelve el servidor. */
function attachmentPayload(att: {
  kind: 'image' | 'file' | 'voice';
  name: string;
  metaLabel: string;
  durationSec?: number;
  waveform?: number[];
}) {
  if (att.kind === 'voice') {
    const sec = att.durationSec ?? 1;
    return {
      kind: 'voice' as const,
      voice: {
        durationLabel: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`,
        durationSec: sec,
        waveform: att.waveform?.length ? att.waveform : [40, 70, 30, 90, 55, 75, 35],
      },
    };
  }
  if (att.kind === 'image') {
    return { kind: 'image' as const, image: { url: null, aspect: 2 } };
  }
  return {
    kind: 'file' as const,
    file: { name: att.name, metaLabel: att.metaLabel, url: null },
  };
}
