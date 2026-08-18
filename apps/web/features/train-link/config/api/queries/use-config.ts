'use client';

// Query hooks del sub-feature train-link/config — GET leer (query) +
// PATCH actualizar (mutation).
//
// Hooks puros: solo la network call + el state de la query/mutación. Los side
// effects de UI (invalidación de cache, tracking) viven en el container vía las
// opciones `onSuccess` / `onError`.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type UpdateTrainLinkConfigRequest,
  type UpdateTrainLinkConfigResponse,
  getTrainLinkConfig,
  patchTrainLinkConfig,
} from '../contracts/config.contract';

export function useTrainLinkConfigQuery() {
  return useQuery({
    queryKey: ['train-link', 'config'],
    queryFn: () => getTrainLinkConfig(),
    staleTime: 60 * 1000,
  });
}

export interface UseUpdateTrainLinkConfigMutationOptions {
  onSuccess?: (data: UpdateTrainLinkConfigResponse) => void;
  onError?: (error: unknown) => void;
}

export function useUpdateTrainLinkConfigMutation(
  options: UseUpdateTrainLinkConfigMutationOptions = {},
) {
  return useMutation<UpdateTrainLinkConfigResponse, unknown, UpdateTrainLinkConfigRequest>({
    mutationFn: (input) => patchTrainLinkConfig(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
