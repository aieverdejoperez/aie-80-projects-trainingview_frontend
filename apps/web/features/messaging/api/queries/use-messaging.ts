'use client';

// Query hooks del feature MESSAGING (mensajería coach ↔ atleta, R010).
//
// Queries: listado de hilos + histórico de un hilo. Mutaciones: enviar mensaje +
// marcar hilo como leído. Envuelven las funciones tipadas del contrato. Los side
// effects de UI (invalidación de cache, scroll, tracking) viven en el container
// que consuma el hook, vía las opciones `onSuccess` / `onError`.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type MarkThreadReadResponse,
  type Message,
  type SendMessageRequest,
  type ThreadMessagesResponse,
  type ThreadsResponse,
  getThreadMessages,
  getThreads,
  postMessage,
  postThreadRead,
} from '../contracts';

export function useThreadsQuery() {
  return useQuery<ThreadsResponse>({
    queryKey: ['messaging', 'threads', 'list'],
    queryFn: getThreads,
    staleTime: 30 * 1000,
  });
}

export function useThreadMessagesQuery(threadId: string) {
  return useQuery<ThreadMessagesResponse>({
    queryKey: ['messaging', 'threads', 'messages', threadId],
    queryFn: () => getThreadMessages(threadId),
    staleTime: 30 * 1000,
    enabled: Boolean(threadId),
  });
}

export interface UseSendMessageMutationOptions {
  onSuccess?: (data: Message) => void;
  onError?: (error: unknown) => void;
}

export function useSendMessageMutation(options: UseSendMessageMutationOptions = {}) {
  return useMutation<Message, unknown, { threadId: string; body: SendMessageRequest }>({
    mutationFn: ({ threadId, body }) => postMessage(threadId, body),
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
