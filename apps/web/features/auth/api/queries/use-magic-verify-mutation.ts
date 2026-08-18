'use client';

// useMagicVerifyMutation — wrap del contract `magicVerifyRequest` en TanStack
// `useMutation`. Canjea el token del magic-link de login por una sesión.
//
// Mantiene el hook puro: solo la network call + el state de mutación. Los side
// effects de la UI (setAccessToken, invalidar cache de sesión, router push +
// refresh, tracking) viven en el container, igual que en useLoginMutation.

import { useMutation } from '@tanstack/react-query';

import {
  type AuthMagicVerifyRequest,
  type AuthMagicVerifyResponse,
  magicVerifyRequest,
} from '../contracts';

export interface UseMagicVerifyMutationOptions {
  onSuccess?: (data: AuthMagicVerifyResponse) => void;
  onError?: (error: unknown) => void;
}

export function useMagicVerifyMutation(options: UseMagicVerifyMutationOptions = {}) {
  return useMutation<AuthMagicVerifyResponse, unknown, AuthMagicVerifyRequest>({
    mutationFn: (input) => magicVerifyRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
