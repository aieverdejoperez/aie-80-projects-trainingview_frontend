'use client';

// Query hooks del sub-feature train-link/reviews — GET listado (query) +
// crear reseña (mutation).
//
// Hooks puros: solo la network call + el state de la query/mutación. Los side
// effects de UI (invalidación de cache, tracking) viven en el container vía las
// opciones `onSuccess` / `onError`.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type CreateReviewRequest,
  type CreateReviewResponse,
  getReviews,
  postReview,
} from '../contracts/reviews.contract';

export function useReviewsQuery() {
  return useQuery({
    queryKey: ['train-link', 'reviews'],
    queryFn: () => getReviews(),
    staleTime: 60 * 1000,
  });
}

export interface UseCreateReviewMutationOptions {
  onSuccess?: (data: CreateReviewResponse) => void;
  onError?: (error: unknown) => void;
}

export function useCreateReviewMutation(options: UseCreateReviewMutationOptions = {}) {
  return useMutation<CreateReviewResponse, unknown, CreateReviewRequest>({
    mutationFn: (input) => postReview(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
