'use client';

// Hooks TanStack Query para el enrollment/gestión de 2FA (R24.C02 §2).
// Consumen security.contract.ts (FE-first; transport-mock en MSW, real cuando el
// módulo `auth/2fa` se active en real-app-modules.ts).

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getProfileExtras } from '../contracts/profile-extras.contract';
import {
  twoFaDisable,
  twoFaEnrollStart,
  twoFaEnrollVerify,
  twoFaRegenerateRecoveryCodes,
} from '../contracts/security.contract';
import { ME_PROFILE_EXTRAS_QUERY_KEY } from './use-me-profile-query';

/**
 * Estado actual de 2FA del usuario. La fuente es `two_factor_enabled` de
 * GET /users/me/profile-extras (mismo cache que el perfil), así el panel sabe al
 * entrar si ya está activo en vez de empezar siempre en la selección de método.
 */
export function useTwoFaStatus() {
  const query = useQuery({
    queryKey: ME_PROFILE_EXTRAS_QUERY_KEY,
    queryFn: getProfileExtras,
    staleTime: 60 * 1000,
  });
  return { ...query, enabled: query.data?.two_factor_enabled ?? false };
}

export function useTwoFaEnrollStart() {
  return useMutation({ mutationFn: twoFaEnrollStart });
}

export function useTwoFaEnrollVerify() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: twoFaEnrollVerify,
    // Al activar 2FA cambia `two_factor_enabled` → refrescar el estado.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ME_PROFILE_EXTRAS_QUERY_KEY }),
  });
}

export function useTwoFaDisable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: twoFaDisable,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ME_PROFILE_EXTRAS_QUERY_KEY }),
  });
}

export function useTwoFaRegenerateRecoveryCodes() {
  return useMutation({ mutationFn: twoFaRegenerateRecoveryCodes });
}
