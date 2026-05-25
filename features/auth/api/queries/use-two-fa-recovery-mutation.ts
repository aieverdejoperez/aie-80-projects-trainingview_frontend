// useTwoFaRecoveryMutation — wrap del contract `twoFaRecoveryRequest` en TanStack useMutation.
//
// El código de respaldo es single-use; el side effect (login store + push /inicio +
// mensaje "te quedan N códigos") vive en el container.

'use client';

import { useMutation } from '@tanstack/react-query';

import {
  type Auth2faRecoveryRequest,
  type Auth2faVerifyResponse,
  twoFaRecoveryRequest,
} from '../contracts';

export interface UseTwoFaRecoveryMutationOptions {
  onSuccess?: (data: Auth2faVerifyResponse, vars: Auth2faRecoveryRequest) => void;
  onError?: (error: unknown) => void;
}

export function useTwoFaRecoveryMutation(options: UseTwoFaRecoveryMutationOptions = {}) {
  return useMutation<Auth2faVerifyResponse, unknown, Auth2faRecoveryRequest>({
    mutationFn: (input) => twoFaRecoveryRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
