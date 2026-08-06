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

/**
 * Naturaleza del hilo. Decide el avatar y el encabezado: `assistant` es SIKU (no
 * tiene presencia ni "responde en X"), `group` es un club o equipo (sin punto de
 * conexión), `dm` es una persona.
 */
export const ThreadKindSchema = z.enum(['dm', 'group', 'assistant']);
export type ThreadKind = z.infer<typeof ThreadKindSchema>;

/** Otro participante del hilo (desde la perspectiva del usuario actual). */
export const ThreadParticipantSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** Iniciales para el avatar cuando no hay foto. El backend las manda ya calculadas. */
    initials: z.string().min(1).max(3),
    avatarUrl: z.string().url().nullable().optional(),
    /** Etiqueta de rol de la cabecera ("Coach", "Club", "Médico"). */
    roleLabel: z.string().nullable(),
    /** Insignia de verificación ("Coach verificada") o null si no la tiene. */
    verifiedLabel: z.string().nullable(),
    /** Punto verde de conexión. Los grupos y SIKU van siempre en false. */
    online: z.boolean(),
    /** Línea de estado de la cabecera ("En línea hace 2 min · Responde en ~15 min"). */
    presenceLabel: z.string().nullable(),
  })
  .strict();
export type ThreadParticipant = z.infer<typeof ThreadParticipantSchema>;

/**
 * Tipo del último mensaje: la lista no puede enseñar "…" para una foto o un audio,
 * necesita saber qué icono poner delante del texto de vista previa.
 */
export const ThreadPreviewKindSchema = z.enum(['text', 'image', 'voice', 'file', 'plan']);
export type ThreadPreviewKind = z.infer<typeof ThreadPreviewKindSchema>;

/** Resumen del último mensaje del hilo (para la fila de la lista). */
export const ThreadLastMessageSchema = z
  .object({
    text: z.string(),
    sentAtUtc: isoDateTime,
    senderId: z.string().min(1),
    kind: ThreadPreviewKindSchema,
    /** true si lo escribí yo → la fila pinta el doble check de entrega. */
    fromMe: z.boolean(),
    /** Solo con `fromMe`: si el otro ya lo leyó (doble check marcado). */
    readByPeer: z.boolean(),
  })
  .strict();
export type ThreadLastMessage = z.infer<typeof ThreadLastMessageSchema>;

/** Hilo de conversación (fila de la lista de /messages). */
export const ThreadSchema = z
  .object({
    id: z.string().min(1),
    kind: ThreadKindSchema,
    participant: ThreadParticipantSchema,
    lastMessage: ThreadLastMessageSchema,
    unreadCount: z.number().int().min(0),
    /** Notificaciones silenciadas → campana tachada en la fila. */
    muted: z.boolean(),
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
