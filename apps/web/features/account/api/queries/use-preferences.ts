'use client';

// Query hooks — account/preferences (R052).
//
// Hooks puros: solo la network call + el state de query/mutación. Los side effects de
// UI (invalidación de cache, applyTheme, tracking) viven en el container, vía
// onSuccess / onError. El view nunca consume estos hooks.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type UserPreferences,
  type UserPreferencesUpdate,
  getUserPreferences,
  updateUserPreferences,
} from '../contracts/preferences.contract';

export const PREFERENCES_QUERY_KEY = ['users', 'me', 'preferences'] as const;

export function usePreferencesQuery() {
  return useQuery({
    queryKey: PREFERENCES_QUERY_KEY,
    queryFn: () => getUserPreferences(),
    staleTime: 60 * 1000,
  });
}

export interface UseUpdatePreferencesOptions {
  onSuccess?: (data: UserPreferences) => void;
  onError?: (error: unknown) => void;
}

export function useUpdatePreferencesMutation(options: UseUpdatePreferencesOptions = {}) {
  return useMutation<UserPreferences, unknown, UserPreferencesUpdate>({
    mutationFn: (body) => updateUserPreferences(body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
