// API contract — AJUSTES DE UN HILO (silenciar).
//
// ⚠️ BACKEND ⚠️
//   PUT messaging/threads/{threadId}/muted   → Thread (el hilo entero, ya actualizado)
//   Cuerpo: { "muted": true | false }
//   Códigos: 200 hecho · 401 sin sesión · 404 el hilo no existe O no es mío (nunca 403:
//            contestar 403 confirmaría que ese id existe en la bandeja de otra persona)
//   Nunca viene vacío: la respuesta es SIEMPRE el hilo. Un 204 obligaría al cliente a
//   reconstruir la fila a mano y su versión de la verdad se desviaría de la del servidor.
//
// POR QUÉ EXISTE ESTE FICHERO, QUE ES LO QUE IMPORTA
//
// `Thread.muted` se PINTA —la campana tachada de la fila de la bandeja,
// `messaging-view.tsx` (bloque `thread.muted`)— y hasta ahora NADIE lo escribía: venía
// del fixture (`fixtures/threads.json`, `thr-club`) y no existía ni endpoint, ni función
// tipada, ni acción en pantalla que lo cambiara. Es el peor tipo de hueco de los que se
// buscaban: un dato que se enseña como estado del usuario y que el usuario no puede
// tocar. Un club silenciado lo estaba para siempre.
//
// PUT Y NO DOS RUTAS (`POST /mute` + `DELETE /mute`)
//
// Silenciar y reactivar son el MISMO hecho con dos valores, y `PUT` de un valor booleano
// es idempotente por construcción: pulsar dos veces el botón deja el hilo silenciado una
// sola vez, y un reintento tras un timeout no lo alterna sin querer. Con dos rutas, el
// cliente tiene que saber en qué estado está para elegir el verbo — y justo cuando la red
// falla es cuando no lo sabe.
//
// LO QUE `muted` SIGNIFICA EN EL SERVIDOR (y hay que implementar, no sólo guardar):
// el hilo sigue recibiendo mensajes y sigue contando no leídos; lo que NO se manda es la
// notificación (push, correo, badge del sistema). Si sólo se guarda el booleano y las
// notificaciones siguen saliendo, esto es un interruptor que no apaga nada.
//
// 📘 Guía de integración: `apps/web/docs/specs/MESSAGING_BACKEND_ALIGNMENT.md`.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import { ThreadSchema } from './threads.contract';
import type { Thread } from './threads.contract';

/** Cuerpo de `PUT messaging/threads/{threadId}/muted`. */
export const SetThreadMutedRequestSchema = z
  .object({
    /** `true` = no me avises de este hilo. Ver la nota de arriba sobre qué implica. */
    muted: z.boolean(),
  })
  .strict();
export type SetThreadMutedRequest = z.infer<typeof SetThreadMutedRequestSchema>;

/**
 * PUT messaging/threads/{threadId}/muted → el hilo con `muted` ya cambiado.
 *
 * Devuelve el hilo ENTERO y no sólo el booleano, igual que `thread.updated` del canal en
 * vivo (`stream.contract.ts`): así la fila de la bandeja se sustituye con la verdad del
 * servidor en vez de parchearse con lo que el cliente cree que cambió.
 */
export async function setThreadMuted(threadId: string, muted: boolean): Promise<Thread> {
  const response = await apiClient
    .put(`messaging/threads/${threadId}/muted`, {
      json: SetThreadMutedRequestSchema.parse({ muted }),
    })
    .json();
  return ThreadSchema.parse(response);
}
