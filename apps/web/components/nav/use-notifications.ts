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
    // TV-TODO: Backend endpoint GET /users/me/in-app-notifications does not exist yet.
    // Disabled to avoid 404 noise in runtime logs on every page load. Re-enable when
    // the endpoint is implemented in backend/src/Apps/AppApi/Endpoints/.
    enabled: false,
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
