'use client';

// Query hooks del feature feed (R009 — stream social).
//
// Wrappers TanStack de las fns de contrato (getFeed / getFeedComments /
// postFeedLike / postFeedComment). Hooks puros: solo la network call + el state.
// Los side effects de UI (invalidación de cache, router, mapping de errores,
// tracking) viven en el container que consuma el hook, vía `onSuccess` / `onError`.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type CrearPublicacionRequest,
  type CrearPublicacionRespuesta,
  type FeedComment,
  type FeedCommentRequest,
  type FeedCommentsResponse,
  type FeedFollowResponse,
  type FeedLikeResponse,
  type FeedRequest,
  type FeedResponse,
  type FeedSaveResponse,
  crearPublicacion,
  getFeed,
  getFeedComments,
  postFeedComment,
  postFeedFollow,
  postFeedLike,
  postFeedSave,
} from '../contracts';

export const FEED_QUERY_KEY = ['feed'] as const;

export function useFeedQuery(params?: FeedRequest) {
  return useQuery<FeedResponse>({
    queryKey: [...FEED_QUERY_KEY, params ?? {}],
    queryFn: () => getFeed(params),
    staleTime: 30 * 1000,
  });
}

/**
 * Publicar en el muro.
 *
 * El muro se podia leer, dar like y comentar; NO se podia escribir. No habia ni contrato,
 * ni handler, ni boton: la pantalla nucleo de social era de solo lectura.
 *
 * Como los demas hooks de este fichero, es puro: la invalidacion de la lista la hace quien
 * lo consume, en su `onSuccess`.
 */
export function usePublicarMutation(
  options?: Parameters<
    typeof useMutation<CrearPublicacionRespuesta, unknown, CrearPublicacionRequest>
  >[0],
) {
  return useMutation<CrearPublicacionRespuesta, unknown, CrearPublicacionRequest>({
    mutationFn: (body) => crearPublicacion(body),
    ...options,
  });
}

export function useFeedCommentsQuery(itemId: string) {
  return useQuery<FeedCommentsResponse>({
    queryKey: [...FEED_QUERY_KEY, itemId, 'comments'],
    queryFn: () => getFeedComments(itemId),
    enabled: Boolean(itemId),
    staleTime: 30 * 1000,
  });
}

export interface UseLikeFeedItemMutationOptions {
  onSuccess?: (data: FeedLikeResponse, itemId: string) => void;
  onError?: (error: unknown, itemId: string) => void;
}

export function useLikeFeedItemMutation(options: UseLikeFeedItemMutationOptions = {}) {
  return useMutation<FeedLikeResponse, unknown, string>({
    mutationFn: (itemId) => postFeedLike(itemId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseFollowSuggestionMutationOptions {
  onSuccess?: (data: FeedFollowResponse, personId: string) => void;
  onError?: (error: unknown, personId: string) => void;
}

/** Alterna si sigo a una persona sugerida. Misma forma que el like y el guardar. */
export function useFollowSuggestionMutation(options: UseFollowSuggestionMutationOptions = {}) {
  return useMutation<FeedFollowResponse, unknown, string>({
    mutationFn: (personId) => postFeedFollow(personId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseSaveFeedItemMutationOptions {
  onSuccess?: (data: FeedSaveResponse, itemId: string) => void;
  onError?: (error: unknown, itemId: string) => void;
}

/** Alterna si una publicación está guardada. Misma forma que el like de arriba. */
export function useSaveFeedItemMutation(options: UseSaveFeedItemMutationOptions = {}) {
  return useMutation<FeedSaveResponse, unknown, string>({
    mutationFn: (itemId) => postFeedSave(itemId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface CommentFeedItemInput {
  itemId: string;
  body: FeedCommentRequest;
}

export interface UseCommentFeedItemMutationOptions {
  onSuccess?: (data: FeedComment, input: CommentFeedItemInput) => void;
  onError?: (error: unknown, input: CommentFeedItemInput) => void;
}

export function useCommentFeedItemMutation(options: UseCommentFeedItemMutationOptions = {}) {
  return useMutation<FeedComment, unknown, CommentFeedItemInput>({
    mutationFn: ({ itemId, body }) => postFeedComment(itemId, body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
