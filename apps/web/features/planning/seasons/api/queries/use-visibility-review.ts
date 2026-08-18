import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type VisibilityResetRequest,
  resetSeasonVisibility,
  reviewSeasonVisibility,
} from '../contracts/visibility-review.contract';
import { TRAINING_VISIBILITY_KEY } from './use-planning';

type ReviewTarget = 'season';

export const visibilityReviewKey = (target: ReviewTarget, id: string, isPublic: boolean) =>
  [...TRAINING_VISIBILITY_KEY, 'review', target, id, isPublic] as const;

export function useVisibilityReviewQuery(options: {
  target: ReviewTarget;
  id: string;
  isPublic: boolean;
  enabled: boolean;
}) {
  return useQuery({
    queryKey: visibilityReviewKey(options.target, options.id, options.isPublic),
    queryFn: () => reviewSeasonVisibility(options.id, options.isPublic),
    enabled: options.enabled && Boolean(options.id),
    staleTime: 0,
    retry: false,
  });
}

export function useVisibilityResetMutation(options: {
  target: ReviewTarget;
  id: string;
  onSuccess?: () => void;
  onConflict?: () => void;
  onError?: (error: unknown) => void;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: VisibilityResetRequest) => resetSeasonVisibility(options.id, request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TRAINING_VISIBILITY_KEY });
      void queryClient.invalidateQueries({ queryKey: ['season', 'list'] });
      void queryClient.invalidateQueries({ queryKey: ['season'] });
      void queryClient.invalidateQueries({ queryKey: ['plan'] });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'calendar'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'programming'],
      });
      void queryClient.invalidateQueries({ queryKey: ['training-explorer'] });
      options.onSuccess?.();
    },
    onError: (error: unknown) => {
      if (
        error &&
        typeof error === 'object' &&
        'response' in error &&
        (error.response as Response | undefined)?.status === 409
      ) {
        options.onConflict?.();
        return;
      }
      options.onError?.(error);
    },
  });
}
