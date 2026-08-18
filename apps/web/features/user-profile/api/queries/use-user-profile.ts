'use client';

// Hooks TanStack Query del feature user-profile.
//
// Capa de consumo: envuelve la fn del contract en una mutation. El hook queda
// PURO — solo la network call + el state. Los side effects (refetch del perfil,
// toast de éxito, mapping de errores de validación) viven en el container que
// llame al hook, vía `onSuccess` / `onError`.
//
// El feature expone hoy un único endpoint (PUT /users/me/profile → void).
// Cuando se añadan más, cada uno tendrá su contract + su hook aquí.

import { useMutation } from '@tanstack/react-query';

import { type UpdateProfileRequest, updateProfileRequest } from '../contracts';

export interface UseUpdateProfileMutationOptions {
  onSuccess?: (vars: UpdateProfileRequest) => void;
  onError?: (error: unknown) => void;
}

/** PUT /users/me/profile — actualiza el perfil del usuario autenticado. */
export function useUpdateProfileMutation(options: UseUpdateProfileMutationOptions = {}) {
  return useMutation<void, unknown, UpdateProfileRequest>({
    mutationFn: (input) => updateProfileRequest(input),
    onSuccess: (_data, vars) => options.onSuccess?.(vars),
    onError: options.onError,
  });
}
