// API contract — mensajes dentro de un hilo (messaging/threads/{threadId}/...)
//
// Mensajería coach ↔ atleta de TrainingView (pantalla /messages, R010): lectura
// del histórico de mensajes de un hilo, envío de un mensaje nuevo y marcado del
// hilo como leído. Sub-recursos de un hilo (ver threads.contract.ts para la lista).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy ningún endpoint de
// mensajería. Estos contratos `.strict()` + su mock MSW SON la SPEC EJECUTABLE que
// el backend (Pedro) deberá cumplir. Rutas previstas (el prefijo /api/v1 lo añade
// apiClient):
//   GET  messaging/threads/{threadId}/messages → histórico del hilo
//   POST messaging/threads/{threadId}/messages → crea un mensaje (body { text })
//   POST messaging/threads/{threadId}/read     → marca el hilo como leído
// Hasta que existan, la respuesta la sirve MSW; flip NEXT_PUBLIC_MOCK_API=false al wirear.
//
// ⚠️ Shape PRELIMINAR FE-first: validar con el diseño de Laurent (R010) antes de
// congelar. Se mantiene LEAN a propósito (id, autor, texto, timestamps); estados de
// entrega, adjuntos o reacciones se añadirán cuando el diseño los pida.
//
// Casing: camelCase (el host .NET serializa camelCase por defecto). Todos los
// objetos de respuesta `.strict()`: un campo inesperado fallará ruidoso.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

const isoDateTime = z.string().datetime({ offset: true });

/** Un mensaje individual dentro de un hilo. */
export const MessageSchema = z
  .object({
    id: z.string().min(1),
    threadId: z.string().min(1),
    senderId: z.string().min(1),
    text: z.string(),
    sentAtUtc: isoDateTime,
    /** Presente sólo si el mensaje ya fue leído por el destinatario. */
    readAtUtc: isoDateTime.optional(),
  })
  .strict();
export type Message = z.infer<typeof MessageSchema>;

/** GET messaging/threads/{threadId}/messages → histórico del hilo. */
export const ThreadMessagesResponseSchema = z
  .object({
    messages: z.array(MessageSchema),
  })
  .strict();
export type ThreadMessagesResponse = z.infer<typeof ThreadMessagesResponseSchema>;

/** POST messaging/threads/{threadId}/messages — body de envío. */
export const SendMessageRequestSchema = z
  .object({
    text: z.string().min(1).max(4000),
  })
  .strict();
export type SendMessageRequest = z.infer<typeof SendMessageRequestSchema>;

/** POST messaging/threads/{threadId}/read → confirmación de marcado. */
export const MarkThreadReadResponseSchema = z
  .object({
    ok: z.literal(true),
  })
  .strict();
export type MarkThreadReadResponse = z.infer<typeof MarkThreadReadResponseSchema>;

/** GET messaging/threads/{threadId}/messages → histórico del hilo. */
export async function getThreadMessages(threadId: string): Promise<ThreadMessagesResponse> {
  const response = await apiClient.get(`messaging/threads/${threadId}/messages`).json();
  return ThreadMessagesResponseSchema.parse(response);
}

/** POST messaging/threads/{threadId}/messages → el mensaje creado. */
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
