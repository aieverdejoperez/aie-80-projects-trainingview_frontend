// useRecoveryConfirmMutation — wrap del contract `recoveryConfirmRequest`.
// El container mapea errores 4xx ('invalid_recovery_secret') a UI legible.

'use client';

import { useMutation } from '@tanstack/react-query';

import {
  type AuthRecoveryConfirmRequest,
  type AuthRecoveryConfirmResponse,
  recoveryConfirmRequest,
} from '../contracts';

export interface UseRecoveryConfirmMutationOptions {
  onSuccess?: (data: AuthRecoveryConfirmResponse, vars: AuthRecoveryConfirmRequest) => void;
  onError?: (error: unknown) => void;
}

export function useRecoveryConfirmMutation(options: UseRecoveryConfirmMutationOptions = {}) {
  return useMutation<AuthRecoveryConfirmResponse, unknown, AuthRecoveryConfirmRequest>({
    mutationFn: (input) => recoveryConfirmRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
