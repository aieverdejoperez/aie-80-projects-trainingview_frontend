'use client';

// useChangePasswordMutation — wrap del contract `changePasswordRequest`
// (POST /auth/change-password, REAL-BE) en TanStack `useMutation`. Feature account
// (R24.C02 §1).
//
// Hook PURO: solo la network call + el state de mutación. Los side effects de UI
// (banner de éxito con nº de sesiones revocadas, reset del form, mapping de errores
// de servidor a copy legible) viven en el container, vía `onSuccess` / `onError`.

import { useMutation } from '@tanstack/react-query';

import {
  type ChangePasswordRequest,
  type ChangePasswordResponse,
  changePasswordRequest,
} from '../contracts/security.contract';

export interface UseChangePasswordMutationOptions {
  onSuccess?: (data: ChangePasswordResponse) => void;
  onError?: (error: unknown) => void;
}

export function useChangePasswordMutation(options: UseChangePasswordMutationOptions = {}) {
  return useMutation<ChangePasswordResponse, unknown, ChangePasswordRequest>({
    mutationFn: (body) => changePasswordRequest(body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
