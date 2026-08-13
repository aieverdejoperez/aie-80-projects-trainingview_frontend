'use client';

// useGenerateSessionAssistantMutation — wrap del contract `generateSessionFromPrompt`
// (POST training-sessions/assistant/generate) en TanStack `useMutation`.
//
// Al terminar invalida el listado de sesiones para que la sesión recién generada
// aparezca sin recargar. El mapeo de errores a UI vive en el container vía `onError`.

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  type GenerateSessionRequest,
  type GenerateSessionResponse,
  generateSessionFromPrompt,
} from '../contracts/session-assistant.contract';

export interface UseGenerateSessionAssistantMutationOptions {
  onSuccess?: (data: GenerateSessionResponse) => void;
  onError?: (error: unknown) => void;
}

export function useGenerateSessionAssistantMutation(
  options: UseGenerateSessionAssistantMutationOptions = {},
) {
  const queryClient = useQueryClient();

  return useMutation<GenerateSessionResponse, unknown, GenerateSessionRequest>({
    mutationFn: (body) => generateSessionFromPrompt(body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'sessions'],
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}
