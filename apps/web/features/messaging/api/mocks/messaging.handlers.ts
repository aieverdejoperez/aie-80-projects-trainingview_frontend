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
    (openedThreads.some((t) => t.id === threadId)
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
    return { ...m, readAtUtc: new Date(sentMs + PEER_READ_AFTER_SEC * 1000).toISOString() };
  });
}

// ─── Abrir conversación (POST messaging/threads) ─────────────────────────────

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
  lastMessage: unknown;
  /** Grupo al que está ligado el hilo (sólo en `kind: 'group'`). Ver ThreadSchema. */
  groupId?: string | null;
  unreadCount: number;
  muted: boolean;
  updatedAtUtc: string;
}

const fixtureThreads = threadsFx as unknown as MockThread[];

/**
 * Hilos abiertos durante la sesión con `POST messaging/threads`. En memoria y se
 * pierden al recargar, como corresponde a un mock; lo que NO se pierde dentro de la
 * sesión es la asociación participante → hilo, que es justo lo que hace que pulsar
 * "Mensaje" dos veces devuelva la misma conversación en vez de abrir otra.
 */
const openedThreads: MockThread[] = [];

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
 * Todos los hilos que el mock conoce ahora mismo: fixture (rebasada) + abiertos en
 * esta sesión, ordenados por `updatedAtUtc` descendente como manda el contrato.
 */
function allThreads(): MockThread[] {
  return [...openedThreads, ...rebase(fixtureThreads)].sort((a, b) =>
    b.updatedAtUtc.localeCompare(a.updatedAtUtc),
  );
}

export const messagingHandlers = [
  // GET messaging/threads → Thread[]
  http.get(`${API}/messaging/threads`, () => HttpResponse.json(allThreads())),

  // POST messaging/threads → abrir la conversación con alguien (BUSCAR-O-CREAR).
  // 200 con el hilo existente · 201 con el recién creado. Es la semántica de verdad,
  // no un 201 fijo: un 201 siempre haría pasar por bueno un backend que abre una
  // conversación nueva cada vez que se pulsa el botón.
  http.post(`${API}/messaging/threads`, async ({ request }) => {
    const body = (await request.json()) as { participantId?: string; groupId?: string };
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
      openedThreads.unshift(createdGroup);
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
    openedThreads.unshift(created);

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
