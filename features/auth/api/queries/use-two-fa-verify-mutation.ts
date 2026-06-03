'use client';

// useTwoFaVerifyMutation — wrap del contract `twoFaVerifyRequest` en TanStack useMutation.
//
// El side effect (auth store login, router push /inicio, mapeo intentos)
// vive en el container `two-fa-container.tsx`. Hook puro: solo network + state.

import { useMutation } from '@tanstack/react-query';

import {
  type Auth2faVerifyRequest,
  type Auth2faVerifyResponse,
  twoFaVerifyRequest,
} from '../contracts';

export interface UseTwoFaVerifyMutationOptions {
  onSuccess?: (data: Auth2faVerifyResponse, vars: Auth2faVerifyRequest) => void;
  onError?: (error: unknown) => void;
}

export function useTwoFaVerifyMutation(options: UseTwoFaVerifyMutationOptions = {}) {
  return useMutation<Auth2faVerifyResponse, unknown, Auth2faVerifyRequest>({
    mutationFn: (input) => twoFaVerifyRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
