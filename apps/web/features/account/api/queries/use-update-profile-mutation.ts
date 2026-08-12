'use client';

// useUpdateProfileMutation — wrap del contract `updateUserProfile` (PUT
// /users/me/profile) en TanStack `useMutation`. Feature account (R047 / R24.C01).
//
// Hook PURO: solo la network call + el state de mutación. Los side effects de UI
// (invalidación de cache del perfil, pill "Guardado", mapping de errores) viven en
// el container que llame a este hook, vía `onSuccess` / `onError`.
//
// NB: usa el contract PROPIO del feature account (profile.contract.ts), no el de
// user-profile (importarlo sería cross-feature, regla B1). El fallo llega como
// `ProfileSaveError` con `fieldErrors`: el container los pinta en su campo en vez
// de un "algo ha ido mal" (ver profile.contract.ts).

import { useMutation } from '@tanstack/react-query';

import {
  type UserProfile,
  type UserProfileUpdate,
  updateUserProfile,
} from '../contracts/profile.contract';

export interface UseUpdateProfileMutationOptions {
  onSuccess?: (data: UserProfile) => void;
  onError?: (error: unknown) => void;
}

export function useUpdateProfileMutation(options: UseUpdateProfileMutationOptions = {}) {
  return useMutation<UserProfile, unknown, UserProfileUpdate>({
    mutationFn: (body) => updateUserProfile(body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
