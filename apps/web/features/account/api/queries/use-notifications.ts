'use client';

// Query hooks — account/notifications (R049).
//
// Hooks puros: solo la network call + el state de query/mutación. Los side effects de
// UI (invalidación de cache, tracking, toasts) viven en el container, vía onSuccess /
// onError. El view nunca consume estos hooks.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type NotifPreferences,
  type NotifPreferencesUpdate,
  getNotifPreferences,
  updateNotifPreferences,
} from '../contracts/notifications.contract';

export const NOTIFICATIONS_QUERY_KEY = ['users', 'me', 'notifications'] as const;

export function useNotificationsQuery() {
  return useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: () => getNotifPreferences(),
    staleTime: 60 * 1000,
  });
}

export interface UseUpdateNotificationsOptions {
  onSuccess?: (data: NotifPreferences) => void;
  onError?: (error: unknown) => void;
}

export function useUpdateNotificationsMutation(options: UseUpdateNotificationsOptions = {}) {
  return useMutation<NotifPreferences, unknown, NotifPreferencesUpdate>({
    mutationFn: (body) => updateNotifPreferences(body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
