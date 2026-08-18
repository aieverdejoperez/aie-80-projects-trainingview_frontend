'use client';

// Query hooks del feature feed (R009 — stream social).
//
// Wrappers TanStack de las fns de contrato (getFeed / getFeedComments /
// postFeedLike / postFeedComment). Hooks puros: solo la network call + el state.
// Los side effects de UI (invalidación de cache, router, mapping de errores,
// tracking) viven en el container que consuma el hook, vía `onSuccess` / `onError`.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type FeedComment,
  type FeedCommentRequest,
  type FeedCommentsResponse,
  type FeedLikeResponse,
  type FeedRequest,
  type FeedResponse,
  getFeed,
  getFeedComments,
  postFeedComment,
  postFeedLike,
} from '../contracts';

export const FEED_QUERY_KEY = ['feed'] as const;

export function useFeedQuery(params?: FeedRequest) {
  return useQuery<FeedResponse>({
    queryKey: [...FEED_QUERY_KEY, params ?? {}],
    queryFn: () => getFeed(params),
    staleTime: 30 * 1000,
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
