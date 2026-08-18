// API contract — hilos de conversación (messaging/threads)
//
// Mensajería coach ↔ atleta de TrainingView (pantalla /messages, R010): listado
// de hilos de conversación ordenados por actividad reciente, con el último mensaje
// y el contador de no leídos por hilo.
//
// Rutas de este recurso (el prefijo /api/v1 lo añade apiClient):
//   GET  messaging/threads  → bandeja: los hilos del usuario autenticado
//   POST messaging/threads  → ABRIR la conversación con alguien (buscar-o-crear)
//
// El POST existe porque hasta ahora sólo se sabía RESPONDER a hilos que ya
// existían: la lista los daba y el histórico se pedía por `threadId`. No había
// forma de contestar «¿cuál es el hilo con esta persona?», así que un botón
// "Mensaje" en la ficha de un atleta no tenía a dónde ir. Ver `openThread`.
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
    /**
     * Último mensaje, o `null` si el hilo está VACÍO.
     *
     * Vacío es un estado real desde que existe `POST messaging/threads`: abrir la
     * conversación con alguien crea el hilo antes de que nadie haya escrito nada.
     * Se modela como `null` y no como un mensaje con el texto en blanco porque un
     * mensaje inventado obliga a rellenar `senderId` y `sentAtUtc` con datos que no
     * existen, y esos datos acaban pintándose (la fila enseñaría una hora de envío
     * de un mensaje que nadie mandó). `null` se pinta como "sin mensajes todavía".
     */
    lastMessage: ThreadLastMessageSchema.nullable(),
    /**
     * Grupo AL QUE ESTÁ LIGADO el hilo, o `null` si es una conversación con una persona.
     *
     * Es el campo que convierte "un chat con varias personas" en "el chat DEL grupo", y
     * es la razón por la que los hilos de grupo estuvieron sin cablear hasta ahora: sin
     * él, la lista de destinatarios sería una foto congelada del día en que se creó la
     * conversación, y quien entrara en el club después no vería nada mientras que quien
     * se fuera seguiría leyéndolo todo.
     *
     * Con `groupId`, la membresía del hilo NO se almacena en el hilo: se DERIVA del
     * grupo en cada envío. Las altas y las bajas cambian solas quién lo recibe.
     *
     * Siempre acompaña a `kind: 'group'` (y sólo a él). `.default(null)` para que un
     * backend v1 que aún no lo mande no tire el parseo de la bandeja entera.
     */
    groupId: z.string().min(1).nullable().default(null),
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

// ─── POST messaging/threads — abrir la conversación con alguien ───────────────

/**
 * Cuerpo de `POST messaging/threads`. UNA de las dos formas, nunca las dos.
 *
 * `participantId` es el id de LA OTRA PERSONA, no el del hilo: quien pulsa "Mensaje"
 * en la ficha de un atleta sabe a quién quiere escribir y no puede saber si ya hay
 * una conversación abierta con él. Es el id con el que el frontend conoce a esa
 * persona — el `id` que devuelve `GET athletes` — y el backend lo resuelve contra su
 * propio directorio de usuarios; si prefiere exigir el id de usuario, tendrá que
 * exponerlo en el roster (anotado en MESSAGING_BACKEND_ALIGNMENT.md).
 *
 * `groupId` es el id del grupo (`GET athletes/groups`) y abre EL HILO DEL GRUPO. Es
 * una unión y no un objeto con los dos campos opcionales a propósito: `{}` y
 * `{participantId, groupId}` son peticiones sin sentido, y con `.optional()` las dos
 * pasarían la validación y llegarían al servidor para que decidiera él.
 *
 * NO se manda el nombre ni el avatar del destinatario: el servidor los conoce, y
 * dejar que el cliente los declare sería dejarle escribir la identidad del otro. Vale
 * igual para el grupo: el nombre del hilo lo pone el grupo, no quien lo abre.
 */
export const OpenThreadRequestSchema = z.union([
  z.object({ participantId: z.string().min(1) }).strict(),
  z.object({ groupId: z.string().min(1) }).strict(),
]);
export type OpenThreadRequest = z.infer<typeof OpenThreadRequestSchema>;

/** Resultado de abrir una conversación: el hilo y si hubo que crearlo. */
export interface OpenThreadResult {
  thread: Thread;
  /** `true` sólo cuando el servidor respondió 201 (no existía y lo ha creado). */
  created: boolean;
}

/**
 * POST messaging/threads → abre la conversación con `participantId`.
 *
 * BUSCAR-O-CREAR, no "crear". La respuesta es el hilo en los dos casos y se
 * distinguen por el código:
 *
 *   · **200** — ya existía una conversación con esa persona → devuelve ESA, sin
 *     tocar nada (ni `updatedAtUtc`, ni los no leídos: abrir una conversación no
 *     es actividad, y subirla en la bandeja al mirarla desordenaría la lista).
 *   · **201** — no existía → la crea vacía (`lastMessage: null`) y la devuelve.
 *
 * IDEMPOTENCIA POR PARTICIPANTE, y es el punto que hay que implementar bien: índice
 * único por (usuario autenticado, participante). Sin él, pulsar "Mensaje" dos veces
 * —doble clic, volver atrás y repetir, dos pestañas— abre dos conversaciones con la
 * misma persona, la bandeja enseña dos filas idénticas y los mensajes se reparten
 * entre las dos sin que nadie pueda unirlas después. Es exactamente el mismo
 * problema que resuelve `clientMessageId` en el envío, un nivel más arriba.
 *
 * CON `groupId` VALE LO MISMO, cambiando el índice: único por grupo, y esta vez ni
 * siquiera por usuario — el hilo del grupo es UNO SOLO y lo comparten todos sus
 * miembros. Dos entrenadores del mismo club que pulsen "Mensaje al grupo" tienen que
 * caer en la misma conversación; si cada uno abriera la suya, el grupo tendría dos
 * muros y la mitad de la gente leería sólo uno.
 *
 * El hilo devuelto lleva `kind: 'group'` y `groupId`; sus destinatarios NO se
 * almacenan en el hilo, se derivan del grupo en cada envío (ver `ThreadSchema.groupId`).
 * Quien entra en el club empieza a recibirlo y quien se va deja de recibirlo sin que
 * nadie toque la conversación.
 *
 * El cliente NO necesita el código para funcionar (navega al hilo igual), pero se
 * devuelve en `created` porque es lo que permite que el test distinga "lo encontró"
 * de "lo creó" — que es toda la semántica que hay que verificar aquí.
 */
export async function openThread(body: OpenThreadRequest): Promise<OpenThreadResult> {
  const response = await apiClient.post('messaging/threads', {
    json: OpenThreadRequestSchema.parse(body),
  });
  const thread = ThreadSchema.parse(await response.json());
  return { thread, created: response.status === 201 };
}
