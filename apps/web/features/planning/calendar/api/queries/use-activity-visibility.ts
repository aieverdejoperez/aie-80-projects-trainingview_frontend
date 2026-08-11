import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type ActivityVisibilityResponse,
  getActivityVisibility,
  setActivityVisibility,
} from '../contracts/activity-visibility.contract';

export const TRAINING_VISIBILITY_KEY = ['training', 'visibility'] as const;
export const activityVisibilityKey = (activityId: string) =>
  [...TRAINING_VISIBILITY_KEY, 'activity', activityId] as const;

export function useActivityVisibilityQuery(activityId: string) {
  return useQuery<ActivityVisibilityResponse>({
    queryKey: activityVisibilityKey(activityId),
    queryFn: () => getActivityVisibility(activityId),
    enabled: Boolean(activityId),
    staleTime: 30 * 1000,
  });
}

export function useSetActivityVisibilityMutation(options: {
  activityId: string;
  onSuccess?: (data: ActivityVisibilityResponse) => void;
  onError?: (error: unknown) => void;
}) {
  const queryClient = useQueryClient();
  return useMutation<ActivityVisibilityResponse, unknown, boolean | null>({
    mutationFn: (isPublic) => setActivityVisibility(options.activityId, isPublic),
    onSuccess: (data) => {
      queryClient.setQueryData(activityVisibilityKey(options.activityId), data);
      void queryClient.invalidateQueries({ queryKey: TRAINING_VISIBILITY_KEY });
      void queryClient.invalidateQueries({ queryKey: ['planning', 'calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['planning', 'day'] });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}
