'use client';

// useMessagingLiveSync — la costura de TIEMPO REAL de la mensajería.
//
// Toda la app consume mensajería a través de la caché de react-query. Este hook es
// el ÚNICO sitio que decide cómo se entera esa caché de que hay algo nuevo. Hay dos
// implementaciones y se elige sola:
//
//   ① CANAL EN VIVO (NEXT_PUBLIC_MESSAGING_STREAM=true)
//      SSE contra `GET messaging/stream`. El servidor empuja; la caché se parchea en
//      sitio, sin refetch. Latencia ~0. Es el destino.
//
//   ② SONDEO (por defecto, hoy)
//      El endpoint SSE todavía no existe. En vez de sondear el histórico —caro y
//      creciente—, se sondea SÓLO la lista de hilos, que es plana y barata, y se
//      usa `updatedAtUtc` del hilo abierto como disparador: si cambia, hay algo
//      nuevo dentro y se revalida ESE hilo. Una petición ligera cada 5 s mantiene
//      viva toda la pantalla.
//
// Encender el canal real NO toca ningún componente: es la variable de entorno. Por
// eso vive todo aquí y no repartido por la vista.
//
// 📘 Guía de integración: `apps/web/docs/specs/MESSAGING_BACKEND_ALIGNMENT.md`.

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import type { Thread, ThreadsResponse } from '../contracts';
import { isMessagingStreamEnabled, subscribeToMessagingStream } from '../contracts/stream.contract';
import { messagingKeys } from './query-keys';
import { markMessagesReadInCache, upsertMessageInCache } from './use-messaging';

interface TypingSignal {
  threadId: string;
  label: string;
  expiresAtMs: number;
}

export interface UseMessagingLiveSyncParams {
  threads: readonly Thread[];
  activeThreadId: string | null;
}

export interface MessagingLiveSync {
  /** "Ana está escribiendo…" para el hilo abierto, o null. */
  typingLabel: string | null;
  /** Estado del canal. `polling` cuando no hay SSE — útil para depurar, no se pinta. */
  status: 'polling' | 'live' | 'reconnecting';
}

export function useMessagingLiveSync({
  threads,
  activeThreadId,
}: UseMessagingLiveSyncParams): MessagingLiveSync {
  const queryClient = useQueryClient();
  const streamEnabled = isMessagingStreamEnabled();

  const [typing, setTyping] = useState<TypingSignal | null>(null);
  const [connected, setConnected] = useState(false);

  // ── ① Canal en vivo ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!streamEnabled) return;

    return subscribeToMessagingStream({
      onStatus: (status) => setConnected(status === 'open'),
      onEvent: (event) => {
        switch (event.type) {
          case 'message.created':
            upsertMessageInCache(queryClient, event.threadId, event.message);
            // La fila de la bandeja (última línea, no leídos) la recalcula el servidor.
            queryClient.invalidateQueries({
              queryKey: messagingKeys.threads(),
            });
            break;

          case 'message.read':
            markMessagesReadInCache(queryClient, event.threadId, event.messageIds, event.readAtUtc);
            break;

          case 'thread.typing':
            setTyping({
              threadId: event.threadId,
              label: event.label,
              expiresAtMs: Date.parse(event.expiresAtUtc),
            });
            break;

          case 'thread.updated':
            queryClient.setQueryData<ThreadsResponse>(messagingKeys.threads(), (current) =>
              current ? current.map((t) => (t.id === event.thread.id ? event.thread : t)) : current,
            );
            break;
        }
      },
    });
  }, [queryClient, streamEnabled]);

  // El aviso de "escribiendo" caduca solo: el evento de "ha dejado de escribir" es
  // justo el que se pierde cuando se cae la conexión, y dejaría el indicador colgado.
  useEffect(() => {
    if (!typing) return;
    const ms = typing.expiresAtMs - Date.now();
    if (ms <= 0) {
      setTyping(null);
      return;
    }
    const timer = window.setTimeout(() => setTyping(null), ms);
    return () => window.clearTimeout(timer);
  }, [typing]);

  // ── ② Sondeo: `updatedAtUtc` del hilo abierto como disparador ──────────────
  const activeUpdatedAt = activeThreadId
    ? (threads.find((t) => t.id === activeThreadId)?.updatedAtUtc ?? null)
    : null;
  const seen = useRef<{ threadId: string; updatedAt: string } | null>(null);

  useEffect(() => {
    if (streamEnabled) return;
    if (!activeThreadId || !activeUpdatedAt) return;

    const previous = seen.current;
    seen.current = { threadId: activeThreadId, updatedAt: activeUpdatedAt };

    // Primera lectura de este hilo: la query ya está trayendo su histórico, revalidar
    // ahora sería pedir dos veces lo mismo.
    if (!previous || previous.threadId !== activeThreadId) return;
    if (previous.updatedAt === activeUpdatedAt) return;

    queryClient.invalidateQueries({
      queryKey: messagingKeys.messages(activeThreadId),
    });
  }, [activeThreadId, activeUpdatedAt, queryClient, streamEnabled]);

  const typingLabel = typing && typing.threadId === activeThreadId ? typing.label : null;

  return {
    typingLabel,
    status: streamEnabled ? (connected ? 'live' : 'reconnecting') : 'polling',
  };
}
