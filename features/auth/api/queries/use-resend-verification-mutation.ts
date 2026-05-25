// useResendVerificationMutation — wrap del contract `resendVerificationRequest` en TanStack.
// El cooldown timer + side effects viven en el container.

'use client';

import { useMutation } from '@tanstack/react-query';

import {
  type AuthResendVerificationRequest,
  type AuthResendVerificationResponse,
  resendVerificationRequest,
} from '../contracts';

export interface UseResendVerificationMutationOptions {
  onSuccess?: (data: AuthResendVerificationResponse) => void;
  onError?: (error: unknown) => void;
}

export function useResendVerificationMutation(options: UseResendVerificationMutationOptions = {}) {
  return useMutation<AuthResendVerificationResponse, unknown, AuthResendVerificationRequest>({
    mutationFn: (input) => resendVerificationRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
