'use client';

// useLogoutMutation — wrap del contract `logoutRequest`.
//
// Idempotente: si el refresh-token ya está revocado o la sesión no existe,
// el handler en el container debe completar el flow igual (cookie clear +
// redirect). Por eso la mutation absorbe el error pero el container lo ignora.

import { useMutation } from '@tanstack/react-query';

import { logoutRequest } from '../contracts';

export interface UseLogoutMutationOptions {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
  onSettled?: () => void;
}

export function useLogoutMutation(options: UseLogoutMutationOptions = {}) {
  return useMutation<void, unknown, void>({
    mutationFn: () => logoutRequest(),
    onSuccess: options.onSuccess,
    onError: options.onError,
    onSettled: options.onSettled,
  });
}
