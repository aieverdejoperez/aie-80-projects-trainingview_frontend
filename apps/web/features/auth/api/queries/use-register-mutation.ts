'use client';

// useRegisterMutation — wrap del contract `registerRequest`.
// El side effect (login store + push verify) vive en el container.

import { useMutation } from '@tanstack/react-query';

import { type AuthRegisterRequest, type AuthRegisterResponse, registerRequest } from '../contracts';

export interface UseRegisterMutationOptions {
  onSuccess?: (data: AuthRegisterResponse, vars: AuthRegisterRequest) => void;
  onError?: (error: unknown) => void;
}

export function useRegisterMutation(options: UseRegisterMutationOptions = {}) {
  return useMutation<AuthRegisterResponse, unknown, AuthRegisterRequest>({
    mutationFn: (input) => registerRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
