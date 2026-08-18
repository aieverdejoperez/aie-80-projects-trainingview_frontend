'use client';

// useResetPasswordWithTokenMutation — wrap del contract
// `resetPasswordWithTokenRequest`. Fija la nueva contraseña usando el token del
// magic-link. El container mapea errores 4xx a UI legible.

import { useMutation } from '@tanstack/react-query';

import {
  type AuthResetPasswordWithTokenRequest,
  type AuthResetPasswordWithTokenResponse,
  resetPasswordWithTokenRequest,
} from '../contracts';

export interface UseResetPasswordWithTokenMutationOptions {
  onSuccess?: (
    data: AuthResetPasswordWithTokenResponse,
    vars: AuthResetPasswordWithTokenRequest,
  ) => void;
  onError?: (error: unknown) => void;
}

export function useResetPasswordWithTokenMutation(
  options: UseResetPasswordWithTokenMutationOptions = {},
) {
  return useMutation<
    AuthResetPasswordWithTokenResponse,
    unknown,
    AuthResetPasswordWithTokenRequest
  >({
    mutationFn: (input) => resetPasswordWithTokenRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
