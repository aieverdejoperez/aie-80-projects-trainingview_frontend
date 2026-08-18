'use client';

// Query hooks del feature MESSAGING (mensajería coach ↔ atleta, R010).
//
// Queries: lista de hilos + histórico PAGINADO de un hilo. Mutaciones: enviar,
// marcar leído y avisar de que estoy escribiendo. Envuelven las funciones tipadas
// del contrato; los side effects de UI (scroll, tracking) viven en el container.
//
// 📘 Guía de integración: `apps/web/docs/specs/MESSAGING_BACKEND_ALIGNMENT.md`.

import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import {
  MESSAGES_PAGE_SIZE,
  type MarkThreadReadResponse,
  type Message,
  type OpenThreadRequest,
  type OpenThreadResult,
  type SendMessageRequest,
  type Thread,
  type ThreadMessagesResponse,
  type ThreadsResponse,
  type UploadedAttachment,
  getThreadMessages,
  getThreads,
  openThread,
  postMessage,
  postThreadRead,
  postThreadTyping,
  setThreadMuted,
  uploadMessagingAttachment,
} from '../contracts';
import { isMessagingStreamEnabled } from '../contracts/stream.contract';
import { messagingKeys } from './query-keys';

/**
 * Cadencia del sondeo cuando NO hay canal en vivo (que es hoy: el endpoint SSE no
 * existe todavía). 5 s es el punto en el que un chat sigue sintiéndose vivo sin
 * castigar al backend. Con NEXT_PUBLIC_MESSAGING_STREAM=true el sondeo se apaga solo
 * y los mensajes llegan empujados.
 */
export const LIVE_POLL_MS = 5000;

/** Sólo se sondea si no hay canal en vivo: con SSE, sondear además sería tráfico tirado. */
function pollInterval(): number | false {
  return isMessagingStreamEnabled() ? false : LIVE_POLL_MS;
}

/**
 * Lista de hilos. Es la query barata y es la que MANDA en el sondeo: un cambio en
 * `updatedAtUtc` de un hilo es la señal de que hay algo nuevo dentro (ver
 * use-messaging-stream.ts). Así se sondea una sola cosa ligera en vez del histórico.
 */
export function useThreadsQuery() {
  return useQuery<ThreadsResponse>({
    queryKey: messagingKeys.threads(),
    queryFn: getThreads,
    staleTime: 15 * 1000,
    refetchInterval: pollInterval(),
    refetchOnWindowFocus: true,
  });
}

/**
 * Histórico de un hilo, paginado hacia atrás.
 *
 * La página 0 es la MÁS RECIENTE y cada página siguiente es más antigua; por eso al
 * aplanar se invierte el orden de páginas. `maxPages` acota memoria y, sobre todo,
 * el coste de un refetch: react-query revalida TODAS las páginas cargadas, así que
 * sin tope un hilo muy scrolleado dispararía diez peticiones por refresco.
 */
export function useThreadMessagesQuery(threadId: string) {
  return useInfiniteQuery<
    ThreadMessagesResponse,
    Error,
    InfiniteData<ThreadMessagesResponse>,
    ReturnType<typeof messagingKeys.messages>,
    string | null
  >({
    queryKey: messagingKeys.messages(threadId),
    queryFn: ({ pageParam }) =>
      getThreadMessages(threadId, {
        before: pageParam,
        limit: MESSAGES_PAGE_SIZE,
      }),
    initialPageParam: null,
    getNextPageParam: (last) => (last.hasMore ? (last.nextCursor ?? undefined) : undefined),
    enabled: Boolean(threadId),
    staleTime: 15 * 1000,
    maxPages: 6,
    refetchOnWindowFocus: true,
  });
}

/** Aplana las páginas a un histórico ascendente (más antiguo primero). */
export function flattenMessages(data: InfiniteData<ThreadMessagesResponse> | undefined): Message[] {
  if (!data) return [];
  // pages[0] es la más reciente → se invierte para que el resultado sea cronológico.
  return [...data.pages].reverse().flatMap((page) => page.messages);
}

/** `currentUserId` viaja en cada página; cualquiera sirve. */
export function currentUserIdOf(
  data: InfiniteData<ThreadMessagesResponse> | undefined,
): string | null {
  return data?.pages[0]?.currentUserId ?? null;
}

/** Etiqueta de "está escribiendo" servida por la última página cargada. */
export function peerTypingLabelOf(
  data: InfiniteData<ThreadMessagesResponse> | undefined,
): string | null {
  return data?.pages[0]?.peerTypingLabel ?? null;
}

/**
 * Inserta (o sustituye) un mensaje en la caché del hilo SIN refetch.
 *
 * Es lo que permite que un envío confirmado, o uno que llega por el canal en vivo,
 * aparezca al momento y sin parpadeo. Deduplica por `id` y por `clientMessageId`:
 * el mismo mensaje puede llegar dos veces (respuesta del POST + eco del stream) y
 * sólo puede pintarse una.
 */
export function upsertMessageInCache(
  queryClient: QueryClient,
  threadId: string,
  message: Message,
): void {
  queryClient.setQueryData<InfiniteData<ThreadMessagesResponse>>(
    messagingKeys.messages(threadId),
    (current) => {
      if (!current || current.pages.length === 0) return current;

      const matches = (m: Message) =>
        m.id === message.id ||
        (Boolean(message.clientMessageId) && m.clientMessageId === message.clientMessageId);

      const existsSomewhere = current.pages.some((page) => page.messages.some(matches));

      // Ya está: se reemplaza en su sitio (p. ej. el recibo de lectura ha cambiado).
      if (existsSomewhere) {
        return {
          ...current,
          pages: current.pages.map((page) => ({
            ...page,
            messages: page.messages.map((m) => (matches(m) ? message : m)),
          })),
        };
      }

      // Nuevo: va a la página MÁS RECIENTE, que es la 0.
      const [newest, ...rest] = current.pages;
      if (!newest) return current;
      return {
        ...current,
        pages: [{ ...newest, messages: [...newest.messages, message] }, ...rest],
      };
    },
  );
}

/** Marca como leídos los mensajes indicados dentro de la caché de un hilo. */
export function markMessagesReadInCache(
  queryClient: QueryClient,
  threadId: string,
  messageIds: readonly string[],
  readAtUtc: string,
): void {
  const ids = new Set(messageIds);
  queryClient.setQueryData<InfiniteData<ThreadMessagesResponse>>(
    messagingKeys.messages(threadId),
    (current) =>
      current
        ? {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              messages: page.messages.map((m) => (ids.has(m.id) ? { ...m, readAtUtc } : m)),
            })),
          }
        : current,
  );
}

export interface UseSendMessageMutationOptions {
  onSuccess?: (data: Message, variables: { threadId: string; body: SendMessageRequest }) => void;
  onError?: (error: unknown, variables: { threadId: string; body: SendMessageRequest }) => void;
}

/**
 * Envío.
 *
 * No hace update optimista sobre la caché a propósito: la burbuja provisional la
 * aporta la bandeja de salida del container (features/messaging/lib/outbox.ts), que
 * es donde puede vivir un estado "fallido" con reintento. Aquí sólo se escribe el
 * mensaje YA CONFIRMADO en la caché, para no depender de un refetch.
 *
 * `retry: false`: el reintento es una decisión del usuario (botón "Reintentar"), no
 * algo que la librería deba hacer a su aire. El backend es idempotente por
 * `clientMessageId`, así que reintentar es seguro cuando se decida hacerlo.
 */
export function useSendMessageMutation(options: UseSendMessageMutationOptions = {}) {
  return useMutation<Message, unknown, { threadId: string; body: SendMessageRequest }>({
    mutationFn: ({ threadId, body }) => postMessage(threadId, body),
    retry: false,
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseMarkThreadReadMutationOptions {
  onSuccess?: (data: MarkThreadReadResponse) => void;
  onError?: (error: unknown) => void;
}

export function useMarkThreadReadMutation(options: UseMarkThreadReadMutationOptions = {}) {
  return useMutation<MarkThreadReadResponse, unknown, { threadId: string }>({
    mutationFn: ({ threadId }) => postThreadRead(threadId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseOpenThreadMutationOptions {
  onSuccess?: (result: OpenThreadResult, variables: OpenThreadRequest) => void;
  onError?: (error: unknown, variables: OpenThreadRequest) => void;
}

/**
 * Abrir la conversación con alguien (buscar-o-crear, ver `openThread`).
 *
 * `retry: false` A PROPÓSITO aunque el endpoint sea idempotente: reintentar solo
 * retrasaría la navegación que el usuario está esperando. Si falla, quien llama lo
 * dice y el usuario vuelve a pulsar — que es el mismo reintento, pero decidido por él.
 *
 * Invalida la bandeja SOLO cuando ha creado el hilo: si ya existía, la lista que hay
 * en caché ya lo contiene y refrescarla sería una petición para no cambiar nada.
 */
export function useOpenThreadMutation(options: UseOpenThreadMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<OpenThreadResult, unknown, OpenThreadRequest>({
    mutationFn: (body) => openThread(body),
    retry: false,
    onSuccess: (result, variables) => {
      if (result.created) {
        queryClient.invalidateQueries({ queryKey: messagingKeys.threads() });
      }
      options.onSuccess?.(result, variables);
    },
    onError: options.onError,
  });
}

/**
 * "Estoy escribiendo". Sin `onError`: `postThreadTyping` ya se traga el fallo porque
 * es una cortesía, no una operación de la que el usuario deba enterarse.
 */
export function useTypingMutation() {
  return useMutation<void, unknown, { threadId: string }>({
    mutationFn: ({ threadId }) => postThreadTyping(threadId),
    retry: false,
  });
}

/**
 * Silenciar / reactivar un hilo.
 *
 * ESCRIBE LA FILA EN LA CACHÉ y no se limita a invalidar. Es lo que hace que la campana
 * cambie en el momento en que se pulsa: una invalidación deja la fila con el estado
 * viejo hasta que vuelve el refetch, y en una lista con siete hilos ese parpadeo se lee
 * como "no ha funcionado". La respuesta trae el hilo entero (ver `setThreadMuted`), así
 * que se sustituye completo en vez de parchear el booleano.
 */
export function useSetThreadMutedMutation() {
  const queryClient = useQueryClient();
  return useMutation<Thread, unknown, { threadId: string; muted: boolean }>({
    mutationFn: ({ threadId, muted }) => setThreadMuted(threadId, muted),
    retry: false,
    onSuccess: (updated) => {
      queryClient.setQueryData<ThreadsResponse>(messagingKeys.threads(), (current) =>
        current?.map((thread) => (thread.id === updated.id ? updated : thread)),
      );
    },
  });
}

/**
 * Subida de un adjunto.
 *
 * `retry: false` a propósito: un binario de varios MB reintentado a espaldas del usuario
 * gasta su datos sin decírselo. Si falla, se le dice y vuelve a elegir el fichero.
 */
export function useUploadAttachmentMutation() {
  return useMutation<UploadedAttachment, unknown, { file: File }>({
    mutationFn: ({ file }) => uploadMessagingAttachment(file),
    retry: false,
  });
}
