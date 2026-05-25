// useRecoveryRequestMutation — wrap del contract `recoveryRequestRequest`.
// Anti-enum: backend siempre devuelve 200, así que el container redirige
// directamente a /recovery/confirm sin distinguir "email existe / no existe".

'use client';

import { useMutation } from '@tanstack/react-query';

import {
  type AuthRecoveryRequest,
  type AuthRecoveryRequestResponse,
  recoveryRequestRequest,
} from '../contracts';

export interface UseRecoveryRequestMutationOptions {
  onSuccess?: (data: AuthRecoveryRequestResponse, vars: AuthRecoveryRequest) => void;
  onError?: (error: unknown) => void;
}

export function useRecoveryRequestMutation(options: UseRecoveryRequestMutationOptions = {}) {
  return useMutation<AuthRecoveryRequestResponse, unknown, AuthRecoveryRequest>({
    mutationFn: (input) => recoveryRequestRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
