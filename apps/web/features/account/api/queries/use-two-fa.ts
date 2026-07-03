'use client';

// Hooks TanStack Query para el enrollment/gestión de 2FA (R24.C02 §2).
// Consumen security.contract.ts (FE-first; transport-mock en MSW, real cuando el
// módulo `auth/2fa` se active en real-app-modules.ts).

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  twoFaDisable,
  twoFaEnrollStart,
  twoFaEnrollVerify,
  twoFaRegenerateRecoveryCodes,
  twoFaStatus,
} from '../contracts/security.contract';

export const TWO_FA_STATUS_QUERY_KEY = ['auth', '2fa', 'status'] as const;

/**
 * Estado actual de 2FA del usuario. Fuente real: GET /auth/2fa/status.
 * Así el panel refleja exactamente si la cuenta ya quedó activa y puede abrir
 * directamente el bloque de desactivación / regeneración tras recargar.
 */
export function useTwoFaStatus() {
  const query = useQuery({
    queryKey: TWO_FA_STATUS_QUERY_KEY,
    queryFn: twoFaStatus,
    staleTime: 60 * 1000,
  });
  return { ...query, enabled: query.data?.isEnabled ?? false };
}

export function useTwoFaEnrollStart() {
  return useMutation({ mutationFn: twoFaEnrollStart });
}

export function useTwoFaEnrollVerify() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: twoFaEnrollVerify,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TWO_FA_STATUS_QUERY_KEY }),
  });
}

export function useTwoFaDisable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: twoFaDisable,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TWO_FA_STATUS_QUERY_KEY }),
  });
}

export function useTwoFaRegenerateRecoveryCodes() {
  return useMutation({ mutationFn: twoFaRegenerateRecoveryCodes });
}
