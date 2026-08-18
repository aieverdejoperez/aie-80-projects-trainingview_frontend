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
  // Un hilo abierto con `POST messaging/threads` no está en la fixture y su histórico
  // es legítimamente VACÍO. No se escribe en `messagesByThread` (es el módulo JSON
  // importado, y mutarlo filtraría estado de un test a otro): se resuelve aquí.
  const bucket =
    messagesByThread[threadId] ??
    (threadState.some((t) => t.id === threadId)
      ? { currentUserId: 'usr-me', messages: [] as MockMessage[] }
      : undefined);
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
    return {
      ...m,
      readAtUtc: new Date(sentMs + PEER_READ_AFTER_SEC * 1000).toISOString(),
    };
  });
}

// ─── Abrir conversación (POST messaging/threads) ─────────────────────────────

/** Resumen del último mensaje, tal y como lo pinta la fila de la bandeja. */
interface MockLastMessage {
  text: string;
  sentAtUtc: string;
  senderId: string;
  kind: string;
  fromMe: boolean;
  readByPeer: boolean;
}

interface MockThread {
  id: string;
  kind: string;
  participant: {
    id: string;
    name: string;
    initials: string;
    avatarUrl?: string | null;
    roleLabel: string | null;
    verifiedLabel: string | null;
    online: boolean;
    presenceLabel: string | null;
  };
  lastMessage: MockLastMessage | null;
  /** Grupo al que está ligado el hilo (sólo en `kind: 'group'`). Ver ThreadSchema. */
  groupId?: string | null;
  unreadCount: number;
  muted: boolean;
  updatedAtUtc: string;
}

/**
 * LA BANDEJA, MUTABLE. Antes era el fixture servido tal cual en cada `GET`, y por eso
 * la mitad de las acciones de la pantalla devolvían 200 sin cambiar nada:
 *
 *   · marcar leído no bajaba el contador (el badge se quedaba en 5 para siempre);
 *   · enviar un mensaje no tocaba `lastMessage` ni `updatedAtUtc`, así que la fila de la
 *     izquierda seguía enseñando la vista previa vieja después de escribir;
 *   · y como `updatedAtUtc` nunca cambiaba, el disparador de sincronización en vivo
 *     (`use-messaging-stream.ts`) NO SE ACTIVABA NUNCA: no había ningún camino por el que
 *     un mensaje apareciera solo.
 *
 * Se clona en profundidad al arrancar (participante y último mensaje incluidos): con un
 * `[...threads]` cada fila seguiría siendo la del módulo JSON importado y mutarla
 * contaminaría el estado inicial entre tests.
 *
 * Aquí viven también los hilos abiertos con `POST messaging/threads`: son la misma cosa
 * —filas de la bandeja— y separarlos obligaba a mirar en dos sitios en cada consulta. Lo
 * que importa es que la asociación participante → hilo se conserve dentro de la sesión,
 * que es lo que hace que pulsar "Mensaje" dos veces devuelva la misma conversación.
 */
const threadState: MockThread[] = rebase(threadsFx as unknown as MockThread[]).map((t) => ({
  ...t,
  participant: { ...t.participant },
  lastMessage: t.lastMessage ? { ...t.lastMessage } : null,
}));

function findThread(threadId: string): MockThread | undefined {
  return threadState.find((t) => t.id === threadId);
}

/**
 * Vista previa de un mensaje recién enviado, para la fila de la bandeja.
 *
 * `readByPeer` nace en `false` a propósito: el doble check tiene que empezar sin marcar y
 * marcarse después (lo hace `applyPeerReadToRow`), que es la secuencia que el usuario ve.
 */
function previewOf(message: MockMessage): MockLastMessage {
  return {
    text: message.text,
    sentAtUtc: message.sentAtUtc,
    senderId: message.senderId,
    kind: message.kind,
    fromMe: message.authorKind === 'me',
    readByPeer: false,
  };
}

/**
 * El mismo recibo de lectura simulado que `applyPeerReads`, aplicado a la FILA.
 *
 * Sin esto, `lastMessage.readByPeer` era un campo sin productor: sólo existía en el
 * fixture y ningún flujo lo escribía, así que el doble check marcado de la bandeja era
 * decoración. Se calcula al leer y no se guarda: es una función del tiempo, y guardarlo
 * obligaría a un temporizador dentro del mock.
 */
function applyPeerReadToRow(thread: MockThread): MockThread {
  const last = thread.lastMessage;
  if (!last || !last.fromMe || last.readByPeer) return thread;
  const cutoff = Date.now() - PEER_READ_AFTER_SEC * 1000;
  if (Date.parse(last.sentAtUtc) > cutoff) return thread;
  return { ...thread, lastMessage: { ...last, readByPeer: true } };
}

/**
 * Directorio mínimo del mock: id de atleta del roster → id de usuario de mensajería.
 *
 * En el backend real esta traducción no existe como tabla aparte: el servidor sabe
 * qué usuario hay detrás de un atleta. Aquí hace falta porque las dos fixtures son
 * independientes (y tienen que serlo: `features/messaging` no puede importar de
 * `features/athletes`, guard B1). Con dos entradas basta para poder probar LAS DOS
 * ramas del endpoint: Ana y Javier ya tienen hilo → 200; cualquier otro atleta →
 * 201 y hilo nuevo.
 */
const PARTICIPANT_ALIAS: Record<string, string> = {
  'ath-ana-serrano': 'usr-ana',
  'ath-javier-martinez': 'usr-javier',
};

/**
 * Lo mismo para los GRUPOS: id del grupo en el roster (`GET athletes/groups`) → id del
 * grupo tal y como lo conoce la fixture de mensajería.
 *
 * Existe por el mismo motivo que `PARTICIPANT_ALIAS` —las dos fixtures son independientes
 * y tienen que serlo (guard B1)— y basta con una entrada para poder probar LAS DOS ramas:
 * "Triatlón Élite" ya tiene muro → 200 con `thr-equipo`; cualquier otro grupo → 201 y
 * hilo nuevo ligado a él. En el backend real no hay traducción: el grupo es el grupo.
 */
const GROUP_ALIAS: Record<string, string> = {
  'grp-triatlon-elite': 'grp-triatlon',
};

/**
 * Nombre a partir del id (`ath-marta-ruiz` → "Marta Ruiz").
 *
 * Es una muleta DEL MOCK y sólo del mock: el cliente no manda el nombre a propósito
 * (ver `OpenThreadRequestSchema`), así que sin directorio no hay de dónde sacarlo.
 * El backend real lo lee de su tabla de usuarios y esta función desaparece.
 */
function humanizeParticipantId(participantId: string): string {
  const words = participantId
    .replace(/^(ath|usr|grp)-/, '')
    .split('-')
    .filter(Boolean);
  if (words.length === 0) return participantId;
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join('')
    .toUpperCase();
}

/**
 * La bandeja tal y como se sirve: ordenada por `updatedAtUtc` descendente, como manda el
 * contrato, y con el recibo de lectura del último mensaje ya aplicado.
 *
 * El orden se calcula al leer y no se mantiene al escribir a propósito: así una mutación
 * que se olvide de reordenar no puede dejar la bandeja mintiendo.
 */
function allThreads(): MockThread[] {
  return [...threadState]
    .sort((a, b) => b.updatedAtUtc.localeCompare(a.updatedAtUtc))
    .map(applyPeerReadToRow);
}

export const messagingHandlers = [
  // GET messaging/threads → Thread[]
  http.get(`${API}/messaging/threads`, () => HttpResponse.json(allThreads())),

  // POST messaging/threads → abrir la conversación con alguien (BUSCAR-O-CREAR).
  // 200 con el hilo existente · 201 con el recién creado. Es la semántica de verdad,
  // no un 201 fijo: un 201 siempre haría pasar por bueno un backend que abre una
  // conversación nueva cada vez que se pulsa el botón.
  http.post(`${API}/messaging/threads`, async ({ request }) => {
    const body = (await request.json()) as {
      participantId?: string;
      groupId?: string;
    };
    const rawGroup = body.groupId?.trim();
    const raw = body.participantId?.trim();
    if (!raw && !rawGroup) {
      // Sin destinatario no hay conversación que abrir. 400, no 500.
      return HttpResponse.json(
        { message: 'participantId or groupId is required' },
        { status: 400 },
      );
    }

    // ── Hilo DE GRUPO ──────────────────────────────────────────────────────
    // Se resuelve por `groupId` y no por el participante: el hilo del grupo es UNO
    // SOLO y lo comparten todos sus miembros, así que la idempotencia es por grupo.
    if (rawGroup) {
      const groupId = GROUP_ALIAS[rawGroup] ?? rawGroup;
      const existingGroup = allThreads().find((t) => t.groupId === groupId);
      if (existingGroup) return HttpResponse.json(existingGroup, { status: 200 });

      const groupName = humanizeParticipantId(groupId);
      const createdGroup: MockThread = {
        id: `thr-${groupId}`,
        kind: 'group',
        participant: {
          id: groupId,
          name: groupName,
          initials: initialsOf(groupName),
          avatarUrl: null,
          // Un grupo no tiene presencia: ni punto verde ni "responde en ~15 min".
          roleLabel: null,
          verifiedLabel: null,
          online: false,
          presenceLabel: null,
        },
        groupId,
        lastMessage: null,
        unreadCount: 0,
        muted: false,
        updatedAtUtc: new Date().toISOString(),
      };
      threadState.unshift(createdGroup);
      return HttpResponse.json(createdGroup, { status: 201 });
    }

    // Aquí `raw` ya existe (la guarda de arriba cubre el cuerpo vacío), pero el
    // narrowing de TS no lo sabe con dos ramas: se reafirma en vez de silenciarlo.
    if (!raw) return HttpResponse.json({ message: 'participantId is required' }, { status: 400 });

    // El servidor resuelve el id recibido a la persona que conoce (ver el comentario
    // de PARTICIPANT_ALIAS): el cliente manda el id con el que la conoce él.
    const participantId = PARTICIPANT_ALIAS[raw] ?? raw;

    const existing = allThreads().find((t) => t.participant.id === participantId);
    if (existing) {
      // 200 y el hilo TAL CUAL: abrir una conversación no la marca como actividad,
      // así que ni se toca `updatedAtUtc` ni se resetean los no leídos (para eso
      // está POST .../read, que es una acción distinta y explícita).
      return HttpResponse.json(existing, { status: 200 });
    }

    const name = humanizeParticipantId(participantId);
    const created: MockThread = {
      id: `thr-${participantId}`,
      kind: 'dm',
      participant: {
        id: participantId,
        name,
        initials: initialsOf(name),
        avatarUrl: null,
        roleLabel: null,
        verifiedLabel: null,
        online: false,
        presenceLabel: null,
      },
      // Hilo vacío: nadie ha escrito todavía. Ver el porqué de `null` en el contrato.
      lastMessage: null,
      unreadCount: 0,
      muted: false,
      updatedAtUtc: new Date().toISOString(),
    };
    // Su histórico existe y está VACÍO desde este momento (lo resuelve
    // `fullHistory`): sin eso, entrar en la conversación recién abierta devolvería
    // 404 y parecería rota justo después de crearla.
    threadState.unshift(created);

    return HttpResponse.json(created, { status: 201 });
  }),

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

    // ENVIAR TOCA LA BANDEJA, y esto es lo que faltaba. Sin ello el mensaje entraba en
    // la conversación pero la fila de la izquierda seguía enseñando la vista previa
    // anterior y su hora vieja, así que la pantalla se contradecía a sí misma. Y como
    // `updatedAtUtc` no se movía, la sincronización en vivo —que se dispara justamente
    // al ver cambiar esa fecha— no llegaba a activarse NUNCA.
    const thread = findThread(threadId);
    if (thread) {
      thread.lastMessage = previewOf(created);
      thread.updatedAtUtc = created.sentAtUtc;
      // Escribir en un hilo es haberlo leído: dejar los no leídos donde estaban haría
      // que la bandeja avisara de mensajes que acabas de contestar.
      thread.unreadCount = 0;
    }

    return HttpResponse.json(created, { status: 201 });
  }),

  // POST messaging/threads/:threadId/read → { ok: true }
  //
  // AHORA BAJA EL CONTADOR. Antes devolvía `{ ok: true }` y nada más: el container
  // invalidaba la bandeja, el `GET` volvía a servir el fixture intacto y el globo de
  // "5 sin leer" seguía ahí después de leer la conversación entera. Un 200 que no cambia
  // nada es indistinguible de una operación que no se ha implementado.
  http.post(`${API}/messaging/threads/:threadId/read`, ({ params }) => {
    const thread = findThread(params.threadId as string);
    if (!thread) return HttpResponse.json({ message: 'Thread not found' }, { status: 404 });
    thread.unreadCount = 0;
    return HttpResponse.json({ ok: true });
  }),

  // PUT messaging/threads/:threadId/muted → el hilo con `muted` ya cambiado.
  //
  // Es el productor que le faltaba a `Thread.muted`: el campo se pintaba (campana
  // tachada) y sólo lo escribía el fixture, así que un hilo silenciado lo estaba para
  // siempre y uno con sonido no se podía silenciar. Ver thread-settings.contract.ts.
  http.put(`${API}/messaging/threads/:threadId/muted`, async ({ params, request }) => {
    const thread = findThread(params.threadId as string);
    if (!thread) return HttpResponse.json({ message: 'Thread not found' }, { status: 404 });
    const body = (await request.json()) as { muted?: boolean };
    thread.muted = Boolean(body.muted);
    // Silenciar NO es actividad: no toca `updatedAtUtc`. Si lo tocara, silenciar un hilo
    // lo subiría al principio de la bandeja, que es justo lo contrario de lo que se pide.
    return HttpResponse.json(applyPeerReadToRow(thread));
  }),

  // POST messaging/uploads → el binario subido, con su `uploadId`.
  //
  // Cierra el hueco de los adjuntos: hasta ahora el cliente componía el descriptor a
  // mano y mandaba `uploadId: null` SIEMPRE, así que el fichero no viajaba a ninguna
  // parte. El mock no guarda bytes —no puede— pero sí devuelve la forma exacta que el
  // backend tendrá que devolver, incluidas las decisiones que son suyas y no del
  // cliente: `kind`, `metaLabel` y el `aspect` de las imágenes.
  http.post(`${API}/messaging/uploads`, async ({ request }) => {
    const parsed = await parseSingleUpload(request);
    if (!parsed) return HttpResponse.json({ message: 'file is required' }, { status: 400 });

    const kind = parsed.type.startsWith('image/')
      ? 'image'
      : parsed.type.startsWith('audio/')
        ? 'voice'
        : 'file';

    return HttpResponse.json(
      {
        uploadId: `upl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        // El mock no tiene almacén: `null` es la respuesta honesta, y el contrato la
        // admite porque el backend real también puede diferir el enlace firmado.
        url: null,
        name: parsed.name,
        metaLabel: uploadMetaLabel(parsed.name, parsed.sizeBytes),
        kind,
        sizeBytes: parsed.sizeBytes,
        // El ratio real exige decodificar la imagen; 4:3 es un valor de mock declarado
        // como tal. Lo mide quien tiene el binario delante, que es el servidor.
        ...(kind === 'image' ? { aspect: 4 / 3 } : {}),
      },
      { status: 201 },
    );
  }),

  // POST messaging/threads/:threadId/typing → 204. Señal efímera, sin cuerpo.
  http.post(
    `${API}/messaging/threads/:threadId/typing`,
    () => new HttpResponse(null, { status: 204 }),
  ),
];

/**
 * Lee el ÚNICO fichero de un `multipart/form-data`, sin `request.formData()`.
 *
 * POR QUÉ A MANO Y NO CON LA API DEL NAVEGADOR. `request.formData()` no se puede usar
 * aquí: en el entorno de pruebas (jsdom + undici) el parser devuelve un `File` de undici
 * y el `FormData` de jsdom lo rechaza —realms distintos—, así que el handler reventaba
 * con un 500 que NO era un fallo del handler sino del entorno. Medido: un `Request` con
 * un multipart correcto y `await req.formData()` lanza
 * `assert(... webidl.is.File(value))`. Con `arrayBuffer()` funciona en los dos sitios.
 *
 * Se decodifica en latin1 a propósito: es la única codificación en la que UN byte es UN
 * carácter, así que los índices de la cadena SON desplazamientos de byte y el tamaño que
 * se calcula es el real. Con UTF-8, un binario cualquiera se re-interpreta y el número
 * sale mal —y saldría mal en silencio, que es lo peor.
 *
 * ⚠️ Esto es código DE MOCK. Un backend real usa el parser multipart de su plataforma y
 * no mira ni una expresión regular.
 */
async function parseSingleUpload(
  request: Request,
): Promise<{ name: string; type: string; sizeBytes: number } | null> {
  const contentType = request.headers.get('content-type') ?? '';
  const boundary = /boundary=("?)([^;"]+)/i.exec(contentType)?.[2]?.replace(/"$/, '');
  if (!boundary) return null;

  const bytes = new Uint8Array(await request.arrayBuffer());
  const raw = new TextDecoder('latin1').decode(bytes);

  const CRLF = String.fromCharCode(13, 10);
  const SEPARATOR = CRLF + CRLF;
  const headerEnd = raw.indexOf(SEPARATOR);
  const closing = raw.lastIndexOf(`${CRLF}--${boundary}`);
  if (headerEnd === -1 || closing === -1 || closing <= headerEnd) return null;

  const headers = raw.slice(0, headerEnd);
  const name = /filename="([^"]*)"/.exec(headers)?.[1];
  if (!name) return null;

  const typeLine = headers
    .split(CRLF)
    .find((line) => line.toLowerCase().startsWith('content-type:'));

  return {
    name,
    type: typeLine ? typeLine.slice('content-type:'.length).trim() : '',
    sizeBytes: closing - (headerEnd + SEPARATOR.length),
  };
}

/**
 * "PDF · 1,2 MB" — la etiqueta del adjunto, escrita POR EL SERVIDOR.
 *
 * Estaba en el cliente (`formatBytes` del container) y de ahí se ha retirado: dos
 * clientes formateando el mismo peso por su cuenta escriben dos etiquetas distintas para
 * el mismo fichero, y la que se guarda en el mensaje es la del que lo subió.
 */
function uploadMetaLabel(name: string, bytes: number): string {
  const ext = (name.split('.').pop() ?? '').toUpperCase();
  const size =
    bytes < 1024
      ? `${bytes} B`
      : bytes < 1024 * 1024
        ? `${Math.round(bytes / 1024)} KB`
        : `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  return ext ? `${ext} · ${size}` : size;
}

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
