// API contract — GET messaging/threads
//
// Mensajería coach ↔ atleta de TrainingView (pantalla /messages, R010): listado
// de hilos de conversación ordenados por actividad reciente, con el último mensaje
// y el contador de no leídos por hilo.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy ningún endpoint de
// mensajería. Este contrato `.strict()` + su mock MSW SON la SPEC EJECUTABLE que
// el backend (Pedro) deberá cumplir cuando implemente la ruta `GET /api/v1/
// messaging/threads`. Hasta entonces la respuesta la sirve MSW desde el fixture
// local; cuando exista la ruta real basta flip de NEXT_PUBLIC_MOCK_API=false.
//
// ⚠️ Shape PRELIMINAR FE-first: validar con el diseño de Laurent (R010) antes de
// congelar. Se mantiene LEAN a propósito (lo justo para pintar la lista de hilos);
// campos extra (typing, presencia, adjuntos…) se añadirán cuando el diseño los pida.
//
// Casing: camelCase (el host .NET serializa camelCase por defecto). Todos los
// objetos `.strict()`: un campo inesperado en la respuesta real fallará ruidoso.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

const isoDateTime = z.string().datetime({ offset: true });

/** Otro participante del hilo (desde la perspectiva del usuario actual). */
export const ThreadParticipantSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable().optional(),
  })
  .strict();
export type ThreadParticipant = z.infer<typeof ThreadParticipantSchema>;

/** Resumen del último mensaje del hilo (para la fila de la lista). */
export const ThreadLastMessageSchema = z
  .object({
    text: z.string(),
    sentAtUtc: isoDateTime,
    senderId: z.string().min(1),
  })
  .strict();
export type ThreadLastMessage = z.infer<typeof ThreadLastMessageSchema>;

/** Hilo de conversación (fila de la lista de /messages). */
export const ThreadSchema = z
  .object({
    id: z.string().min(1),
    participant: ThreadParticipantSchema,
    lastMessage: ThreadLastMessageSchema,
    unreadCount: z.number().int().min(0),
    updatedAtUtc: isoDateTime,
  })
  .strict();
export type Thread = z.infer<typeof ThreadSchema>;

/** La respuesta del listado es un array directo de hilos. */
export const ThreadsResponseSchema = z.array(ThreadSchema);
export type ThreadsResponse = z.infer<typeof ThreadsResponseSchema>;

/** GET messaging/threads → lista de hilos del usuario actual. */
export async function getThreads(): Promise<ThreadsResponse> {
  const response = await apiClient.get('messaging/threads').json();
  return ThreadsResponseSchema.parse(response);
}

export const OpenThreadRequestSchema = z
  .object({
    participantId: z.string().optional(),
    groupId: z.string().optional(),
  })
  .strict();

export type OpenThreadRequest = z.infer<typeof OpenThreadRequestSchema>;

export async function postThread(req: OpenThreadRequest): Promise<{ thread: Thread }> {
  const response = await apiClient.post('messaging/threads', { json: req }).json();
  return { thread: ThreadSchema.parse((response as any).thread || response) };
}
