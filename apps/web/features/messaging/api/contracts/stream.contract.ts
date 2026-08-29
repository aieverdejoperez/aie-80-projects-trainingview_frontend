// API contract — canal en vivo de mensajería (GET messaging/stream, SSE).
//
// Un chat sin canal vivo no es un chat: es un formulario que hay que recargar. Este
// archivo declara QUÉ eventos empuja el servidor y con qué forma, para que el
// cliente sepa aplicarlos a la caché sin volver a pedir el hilo entero.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El endpoint NO existe todavía. Mientras no
// exista, el cliente cae al POLLING (ver use-messaging-stream.ts): la pantalla
// funciona igual, solo con más latencia y más tráfico. Encender el canal real es
// poner NEXT_PUBLIC_MESSAGING_STREAM=true; NO hay que tocar componentes.
//
// 📘 Guía de integración: `apps/web/docs/specs/MESSAGING_BACKEND_ALIGNMENT.md`.
//
// ── POR QUÉ SSE Y NO WEBSOCKET ──────────────────────────────────────────────
// El tráfico aquí es casi todo servidor → cliente (mensajes nuevos, recibos de
// lectura, "está escribiendo"). Lo que sube el cliente ya tiene su POST y quiere ser
// idempotente y reintentable, cosa que un socket complica. SSE es HTTP normal: pasa
// por Cloudflare y por el proxy sin configuración especial, reconecta solo y se
// depura con curl. Si algún día hace falta full-duplex (llamadas, presencia fina),
// el reemplazo es este mismo archivo — los componentes no se enteran.
//
// ── FORMATO DE EVENTO ───────────────────────────────────────────────────────
// Un solo tipo de evento SSE sin nombre (`data:` a secas) que lleva un JSON con
// discriminador `type`. Deliberado: los `event:` con nombre obligan a registrar un
// listener por tipo y se rompen en silencio cuando el backend añade uno nuevo. Con
// discriminador, un tipo desconocido se ignora y ya.
//
//   data: {"type":"message.created","threadId":"thr-1","message":{…}}\n\n
//
// El backend manda un comentario de heartbeat (`: ping\n\n`) cada ~15 s para que los
// proxies no maten la conexión por inactividad.

import { getAccessToken } from '@/lib/auth/session';
import { z } from 'zod';

import { getApiBaseUrl } from '@/lib/api/base-url';
import { MessageSchema } from './messages.contract';
import { ThreadSchema } from './threads.contract';

const isoDateTime = z.string().datetime({ offset: true });

/** Mensaje nuevo en un hilo (mío desde otro dispositivo, o del otro). */
export const MessageCreatedEventSchema = z
  .object({
    type: z.literal('message.created'),
    threadId: z.string().min(1),
    message: MessageSchema,
  })
  .strict();

/**
 * El otro leyó mis mensajes. Llega la lista de ids afectados y el instante, para
 * marcar el recibo sin refetch del hilo.
 */
export const MessageReadEventSchema = z
  .object({
    type: z.literal('message.read'),
    threadId: z.string().min(1),
    messageIds: z.array(z.string().min(1)),
    readAtUtc: isoDateTime,
  })
  .strict();

/**
 * "Ana está escribiendo…". Efímero: el cliente lo borra solo al llegar `expiresAtUtc`
 * (no hace falta un evento de "ha dejado de escribir", que es justo el que se pierde).
 */
export const ThreadTypingEventSchema = z
  .object({
    type: z.literal('thread.typing'),
    threadId: z.string().min(1),
    actorId: z.string().min(1),
    /** Ya formateado por el servidor: "Ana está escribiendo…". */
    label: z.string().min(1),
    expiresAtUtc: isoDateTime,
  })
  .strict();

/**
 * La fila del hilo cambió (último mensaje, no leídos, silenciado, presencia). Manda
 * el hilo ENTERO, no un parche: un parche parcial obliga a los dos lados a acordar
 * reglas de merge y se desincroniza a la primera.
 */
export const ThreadUpdatedEventSchema = z
  .object({
    type: z.literal('thread.updated'),
    thread: ThreadSchema,
  })
  .strict();

export const StreamEventSchema = z.discriminatedUnion('type', [
  MessageCreatedEventSchema,
  MessageReadEventSchema,
  ThreadTypingEventSchema,
  ThreadUpdatedEventSchema,
]);
export type StreamEvent = z.infer<typeof StreamEventSchema>;
export type MessageCreatedEvent = z.infer<typeof MessageCreatedEventSchema>;
export type MessageReadEvent = z.infer<typeof MessageReadEventSchema>;
export type ThreadTypingEvent = z.infer<typeof ThreadTypingEventSchema>;
export type ThreadUpdatedEvent = z.infer<typeof ThreadUpdatedEventSchema>;

/**
 * ¿Hay canal en vivo? Apagado por defecto: sin el endpoint en backend, encenderlo
 * solo consigue un EventSource reintentando contra un 404 para siempre.
 */
export function isMessagingStreamEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MESSAGING_STREAM === 'true';
}

export interface MessagingStreamHandlers {
  onEvent: (event: StreamEvent) => void;
  /** Cambio de estado de la conexión, para poder pintar "reconectando…" si se quiere. */
  onStatus?: (status: 'open' | 'closed') => void;
}

/** Backoff de reconexión: 1s, 2s, 4s… con techo de 30s. */
const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 30000;

/**
 * Abre el canal y devuelve la función de cierre.
 *
 * ⚠️ AUTENTICACIÓN — el punto que hay que acordar con backend: `EventSource` no
 * permite cabeceras, así que el `Authorization: Bearer` que usa el resto de la app
 * NO se puede mandar. Las dos únicas salidas:
 *   a) cookie de sesión `HttpOnly` válida para el endpoint del stream (preferido), o
 *   b) token de vida corta en query string (`?access_token=`), aceptado SOLO en esta
 *      ruta y nunca registrado en los logs de acceso.
 * Aquí va (b) porque es lo que encaja con el almacenamiento de sesión actual; si
 * backend prefiere (a), se borra el parámetro y no cambia nada más.
 */
export function subscribeToMessagingStream(handlers: MessagingStreamHandlers): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    // En el servidor no hay stream que abrir, así que la función de baja no tiene nada que
    // cerrar. Se devuelve una vacía para que quien llama pueda invocarla sin comprobar nada.
    return () => {
      /* no hay suscripción que cancelar */
    };
  }

  let source: EventSource | null = null;
  let retries = 0;
  let reconnectTimer: number | null = null;
  let closed = false;

  const open = () => {
    if (closed) return;

    const token = getAccessToken();
    const url = new URL(`${getApiBaseUrl()}/messaging/stream`, window.location.origin);
    if (token) url.searchParams.set('access_token', token);

    source = new EventSource(url.toString(), { withCredentials: true });

    source.onopen = () => {
      retries = 0;
      handlers.onStatus?.('open');
    };

    source.onmessage = (event) => {
      // Un evento con forma inesperada no puede tumbar el canal: se descarta y el
      // resto sigue llegando. El parse estricto ya avisa en desarrollo.
      const parsed = StreamEventSchema.safeParse(safeJson(event.data));
      if (parsed.success) handlers.onEvent(parsed.data);
    };

    source.onerror = () => {
      source?.close();
      source = null;
      handlers.onStatus?.('closed');
      if (closed) return;
      const delay = Math.min(RECONNECT_BASE_MS * 2 ** retries, RECONNECT_MAX_MS);
      retries += 1;
      reconnectTimer = window.setTimeout(open, delay);
    };
  };

  open();

  return () => {
    closed = true;
    if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
    source?.close();
    source = null;
  };
}

function safeJson(raw: unknown): unknown {
  if (typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
