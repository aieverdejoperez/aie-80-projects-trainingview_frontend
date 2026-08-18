// API contract — mensajes dentro de un hilo (messaging/threads/{threadId}/...)
//
// Mensajería coach ↔ atleta de TrainingView (pantalla /messages, R010): histórico
// paginado de un hilo, envío idempotente, marcado de leído y señal de "escribiendo".
// Sub-recursos de un hilo (ver threads.contract.ts para la lista).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy ningún endpoint de
// mensajería. Estos contratos `.strict()` + su mock MSW SON la SPEC EJECUTABLE que
// el backend deberá cumplir. Rutas previstas (el prefijo /api/v1 lo añade apiClient):
//   GET  messaging/threads/{threadId}/messages?limit&before → página del histórico
//   POST messaging/threads/{threadId}/messages              → crea un mensaje
//   POST messaging/threads/{threadId}/read                  → marca el hilo leído
//   POST messaging/threads/{threadId}/typing                → "estoy escribiendo"
// El canal en vivo va aparte, en `stream.contract.ts`.
//
// 📘 GUÍA DE INTEGRACIÓN COMPLETA (orden, cursores, idempotencia, errores, tiempo
// real y checklist de conexión): `apps/web/docs/specs/MESSAGING_BACKEND_ALIGNMENT.md`.
// Ese documento manda; este archivo es su versión ejecutable.
//
// Hasta que existan las rutas, la respuesta la sirve MSW; el flip a backend real es
// añadir `messaging` a NEXT_PUBLIC_REAL_APP_MODULES (ver shared/auth/real-app-modules.ts).
//
// Casing: camelCase (el host .NET serializa camelCase por defecto). Todos los
// objetos de respuesta `.strict()`: un campo inesperado fallará ruidoso.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

const isoDateTime = z.string().datetime({ offset: true });

/**
 * Tipo de mensaje. Un hilo real no es solo texto: hay fotos de una sesión, notas de
 * voz, informes en PDF, planes compartidos y avisos del sistema. Cada uno se pinta
 * distinto, así que el tipo viaja explícito en vez de inferirse de qué campo llega.
 */
export const MessageKindSchema = z.enum(['text', 'image', 'voice', 'file', 'plan', 'system']);
export type MessageKind = z.infer<typeof MessageKindSchema>;

/** Quién habla, ya resuelto por el servidor: evita que la vista compare ids a mano. */
export const MessageAuthorKindSchema = z.enum(['me', 'peer', 'assistant', 'system']);
export type MessageAuthorKind = z.infer<typeof MessageAuthorKindSchema>;

/** Adjunto de imagen. `text` del mensaje hace de pie de foto. */
export const MessageImageSchema = z
  .object({
    url: z.string().nullable(),
    /** Ratio ancho/alto para reservar el hueco sin salto de layout. */
    aspect: z.number().positive(),
  })
  .strict();

/** Nota de voz. */
export const MessageVoiceSchema = z
  .object({
    durationLabel: z.string().min(1),
    durationSec: z.number().int().positive(),
    /**
     * Amplitudes 0–100 de la onda, ya submuestreadas por el servidor. Longitud libre:
     * la vista dibuja las que lleguen.
     */
    waveform: z.array(z.number().min(0).max(100)).min(1),
  })
  .strict();

/** Fichero adjunto (PDF, csv, .fit…). */
export const MessageFileSchema = z
  .object({
    name: z.string().min(1),
    /** "PDF · 1,2 MB" — ya formateado. */
    metaLabel: z.string().min(1),
    url: z.string().nullable(),
  })
  .strict();

/** Plan de entrenamiento compartido dentro del chat. */
export const MessagePlanSchema = z
  .object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string(),
    ctaLabel: z.string().min(1),
    /** Nombre de icono del sistema (NUNCA un emoji: el chat no pinta emojis de UI). */
    icon: z.string().min(1),
    href: z.string().nullable(),
  })
  .strict();

/** Un mensaje individual dentro de un hilo. */
export const MessageSchema = z
  .object({
    id: z.string().min(1),
    threadId: z.string().min(1),
    senderId: z.string().min(1),
    /**
     * Eco del `clientMessageId` que mandó quien lo escribió (ver SendMessageRequest).
     *
     * Es la pieza que hace que el envío optimista NO parpadee: la burbuja se pinta
     * al instante con ese id y, cuando el mensaje real llega (por la respuesta del
     * POST o por el canal en vivo), el cliente lo reconoce como el MISMO mensaje y
     * lo sustituye en su sitio en vez de duplicarlo.
     *
     * null en mensajes de otros o creados por el servidor (system/assistant).
     * El backend debe persistirlo y devolverlo SIEMPRE que exista.
     */
    clientMessageId: z.string().nullable().default(null),
    authorKind: MessageAuthorKindSchema,
    /** Nombre e iniciales del autor: los hilos de grupo necesitan mostrarlos. */
    authorName: z.string().nullable(),
    authorInitials: z.string().max(3).nullable(),
    kind: MessageKindSchema,
    /** Cuerpo del mensaje; en `image` es el pie de foto y en `system` el aviso. */
    text: z.string(),
    sentAtUtc: isoDateTime,
    /** Presente sólo si el mensaje ya fue leído por el destinatario. */
    readAtUtc: isoDateTime.optional(),
    image: MessageImageSchema.nullable().optional(),
    voice: MessageVoiceSchema.nullable().optional(),
    file: MessageFileSchema.nullable().optional(),
    plan: MessagePlanSchema.nullable().optional(),
  })
  .strict();
export type Message = z.infer<typeof MessageSchema>;

/**
 * GET messaging/threads/{threadId}/messages → UNA PÁGINA del histórico.
 *
 * Paginación hacia ATRÁS, que es como se lee un chat: la primera llamada (sin
 * `before`) devuelve los mensajes MÁS RECIENTES, y cada llamada siguiente pide los
 * anteriores. Un hilo de dos años no se sirve entero nunca.
 *
 * Contrato de orden: `messages` viene SIEMPRE ascendente (el más antiguo primero)
 * dentro de la página. La vista igualmente reordena por `sentAtUtc` — es defensa,
 * no permiso para mandarlo desordenado.
 */
export const ThreadMessagesResponseSchema = z
  .object({
    /** Id del usuario autenticado: ancla la alineación izquierda/derecha. */
    currentUserId: z.string().min(1),
    messages: z.array(MessageSchema),
    /**
     * Cursor OPACO para pedir la página anterior: se reenvía tal cual en `?before=`.
     * null cuando ya no queda histórico. El cliente NO lo interpreta: puede ser un id,
     * un timestamp o un token firmado, es cosa del backend.
     */
    nextCursor: z.string().nullable().default(null),
    /** ¿Queda histórico por encima? Gobierna el botón "Cargar mensajes anteriores". */
    hasMore: z.boolean().default(false),
    /** El otro está escribiendo ahora mismo (lo llena el canal en vivo). */
    peerTypingLabel: z.string().nullable().optional(),
  })
  .strict();
export type ThreadMessagesResponse = z.infer<typeof ThreadMessagesResponseSchema>;

/** Tamaño de página del histórico. Un hilo abierto entra de una en pantalla normal. */
export const MESSAGES_PAGE_SIZE = 40;

/** Parámetros de la página del histórico. */
export interface ThreadMessagesPageParams {
  /** Cursor devuelto por la página anterior (`nextCursor`). Ausente = página más reciente. */
  before?: string | null;
  limit?: number;
}

/**
 * Descriptor de adjunto en el envío.
 *
 * ⚠️ La SUBIDA del binario es un endpoint aparte que tampoco existe todavía
 * (`POST messaging/uploads` → { id, url }). Aquí solo viaja el descriptor de lo ya
 * subido; el UI de adjuntar/grabar funciona contra el mock mientras tanto.
 */
export const SendAttachmentSchema = z
  .object({
    kind: z.enum(['image', 'file', 'voice']),
    name: z.string().min(1),
    metaLabel: z.string(),
    uploadId: z.string().nullable(),
    durationSec: z.number().int().positive().optional(),
    waveform: z.array(z.number().min(0).max(100)).optional(),
  })
  .strict();
export type SendAttachment = z.infer<typeof SendAttachmentSchema>;

/**
 * POST messaging/threads/{threadId}/messages — body de envío.
 *
 * IDEMPOTENCIA (requisito de backend, no un extra): `clientMessageId` lo genera el
 * cliente ANTES de mandar. Si el POST se reintenta —red intermitente, botón
 * "Reintentar", doble tap— el backend debe reconocer el id ya visto y devolver el
 * mensaje EXISTENTE con 200 en vez de crear un duplicado. Sin esto, cualquier
 * reintento escribe dos veces en la conversación y no hay forma de arreglarlo desde
 * el cliente. Índice único por (threadId, clientMessageId).
 */
export const SendMessageRequestSchema = z
  .object({
    /** UUID v4 generado por el cliente. Ver `newClientMessageId()`. */
    clientMessageId: z.string().min(1),
    text: z.string().max(4000).default(''),
    attachment: SendAttachmentSchema.nullable().optional(),
  })
  .strict()
  // Un mensaje vacío sin adjunto no es un mensaje.
  .refine((v) => v.text.trim().length > 0 || Boolean(v.attachment), {
    message: 'Un mensaje necesita texto o un adjunto',
    path: ['text'],
  });
export type SendMessageRequest = z.infer<typeof SendMessageRequestSchema>;

/**
 * Id de cliente para un envío. `crypto.randomUUID` existe en todo navegador que
 * soportamos; el fallback cubre contextos no seguros (http:// en LAN) donde no está.
 */
export function newClientMessageId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `cmid-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** POST messaging/threads/{threadId}/read → confirmación de marcado. */
export const MarkThreadReadResponseSchema = z
  .object({
    ok: z.literal(true),
  })
  .strict();
export type MarkThreadReadResponse = z.infer<typeof MarkThreadReadResponseSchema>;

/** GET messaging/threads/{threadId}/messages → una página del histórico. */
export async function getThreadMessages(
  threadId: string,
  params: ThreadMessagesPageParams = {},
): Promise<ThreadMessagesResponse> {
  const searchParams: Record<string, string> = {
    limit: String(params.limit ?? MESSAGES_PAGE_SIZE),
  };
  if (params.before) searchParams.before = params.before;

  const response = await apiClient
    .get(`messaging/threads/${threadId}/messages`, { searchParams })
    .json();
  return ThreadMessagesResponseSchema.parse(response);
}

/**
 * POST messaging/threads/{threadId}/messages → el mensaje creado.
 *
 * 201 si se creó · 200 si `clientMessageId` ya existía (reintento idempotente).
 * Ambos devuelven el mismo shape, así que el cliente no distingue: es justo lo que
 * queremos, un reintento tiene que ser indistinguible de un envío que fue a la primera.
 */
export async function postMessage(threadId: string, body: SendMessageRequest): Promise<Message> {
  const response = await apiClient
    .post(`messaging/threads/${threadId}/messages`, {
      json: SendMessageRequestSchema.parse(body),
    })
    .json();
  return MessageSchema.parse(response);
}

/** POST messaging/threads/{threadId}/read → marca el hilo como leído. */
export async function postThreadRead(threadId: string): Promise<MarkThreadReadResponse> {
  const response = await apiClient.post(`messaging/threads/${threadId}/read`).json();
  return MarkThreadReadResponseSchema.parse(response);
}

/**
 * POST messaging/threads/{threadId}/typing → avisa de que estoy escribiendo.
 *
 * Fire-and-forget deliberado: es una señal efímera, y si se pierde no pasa nada.
 * NUNCA debe romper el envío ni pintar un error — por eso se traga el fallo aquí y
 * no en cada llamador. El cliente lo manda con throttle (ver TYPING_PING_MS), no en
 * cada tecla; el backend le pone un TTL corto (~6 s) y lo reemite por el canal vivo.
 */
export async function postThreadTyping(threadId: string): Promise<void> {
  try {
    await apiClient.post(`messaging/threads/${threadId}/typing`);
  } catch {
    // Señal de cortesía: su fallo no es un error de la pantalla.
  }
}

/** Cada cuánto se reenvía la señal de "escribiendo" mientras el usuario teclea. */
export const TYPING_PING_MS = 3000;
