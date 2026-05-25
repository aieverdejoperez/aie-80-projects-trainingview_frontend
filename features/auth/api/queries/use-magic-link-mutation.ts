// useMagicLinkMutation — wrap del contract `magicLinkRequest` en TanStack useMutation.
//
// El side effect (cooldown timer, state "sent", track analytics) vive en el
// container `magic-link-container.tsx`. Hook puro: solo network + state mutación.

'use client';

import { useMutation } from '@tanstack/react-query';

import {
  type AuthMagicLinkRequest,
  type AuthMagicLinkResponse,
  magicLinkRequest,
} from '../contracts';

export interface UseMagicLinkMutationOptions {
  onSuccess?: (data: AuthMagicLinkResponse) => void;
  onError?: (error: unknown) => void;
}

export function useMagicLinkMutation(options: UseMagicLinkMutationOptions = {}) {
  return useMutation<AuthMagicLinkResponse, unknown, AuthMagicLinkRequest>({
    mutationFn: (input) => magicLinkRequest(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
