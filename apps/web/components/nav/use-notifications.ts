'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type NotificationsResponse,
  getMyNotifications,
  markNotificationsAsRead,
} from './notifications.contract';

export const NOTIFICATIONS_QUERY_KEY = ['notifications'] as const;

export function useNotificationsQuery() {
  return useQuery<NotificationsResponse>({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: getMyNotifications,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useMarkNotificationsAsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationsAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    },
  });
}
