'use client';

import { useMutation } from '@tanstack/react-query';
import type { AuthLoginRequest, AuthLoginResponse } from '@tv/types/auth';
import { useRepo } from '../../context';

export interface UseLoginMutationOptions {
  onSuccess?: (data: AuthLoginResponse) => void;
  onError?: (error: unknown) => void;
}

export function useLoginMutation(options: UseLoginMutationOptions = {}) {
  const auth = useRepo('auth');
  return useMutation<AuthLoginResponse, unknown, AuthLoginRequest>({
    mutationFn: (input) => auth.login(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
