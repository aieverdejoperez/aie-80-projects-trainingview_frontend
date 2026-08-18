'use client';

// useVerifyEmailMutation — wrap del contract `verifyEmailRequest` en TanStack useMutation.
// El side effect (login store + push welcome) vive en el container.

import { useMutation } from '@tanstack/react-query';

import {
  type AuthVerifyEmailRequest,
  type AuthVerifyEmailResponse,
  verifyEmailRequest,
} from '../contracts';

export interface UseVerifyEmailMutationOptions {
  onSuccess?: (data: AuthVerifyEmailResponse, vars: AuthVerifyEmailRequest) => void;
  onError?: (error: unknown) => void;
}

export function useVerifyEmailMutation(options: UseVerifyEmailMutationOptions = {}) {
  return useMutation<AuthVerifyEmailResponse, unknown, AuthVerifyEmailRequest>({
    mutationFn: (input) => verifyEmailRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
