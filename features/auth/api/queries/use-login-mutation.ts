// useLoginMutation — wrap del contract `loginRequest` en TanStack `useMutation`.
//
// Mantiene el hook puro: solo la network call + el state de mutación.
// Los side effects de la UI (router push, invalidación de cache de sesión,
// setAccessToken, tracking analytics, mapping de errores) viven en el
// container que llame a este hook, vía las opciones `onSuccess` / `onError`.

'use client';

import { useMutation } from '@tanstack/react-query';

import { type AuthLoginRequest, type AuthLoginResponse, loginRequest } from '../contracts';

export interface UseLoginMutationOptions {
  onSuccess?: (data: AuthLoginResponse) => void;
  onError?: (error: unknown) => void;
}

export function useLoginMutation(options: UseLoginMutationOptions = {}) {
  return useMutation<AuthLoginResponse, unknown, AuthLoginRequest>({
    mutationFn: (input) => loginRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
