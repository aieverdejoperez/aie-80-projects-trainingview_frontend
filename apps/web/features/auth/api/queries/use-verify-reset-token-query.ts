'use client';

// useVerifyResetTokenQuery — valida el token de recuperación (magic-link) al
// montar la pantalla. enabled solo si hay token. El container mapea el error
// 400/410 a UI "link inválido/caducado".

import { useQuery } from '@tanstack/react-query';

import { type AuthResetTokenVerifyResponse, verifyResetTokenRequest } from '../contracts';

export function resetTokenQueryKey(token: string) {
  return ['auth', 'reset-password', 'verify', token] as const;
}

export interface UseVerifyResetTokenQueryOptions {
  token: string;
  enabled?: boolean;
}

export function useVerifyResetTokenQuery(options: UseVerifyResetTokenQueryOptions) {
  const { token, enabled = true } = options;
  return useQuery<AuthResetTokenVerifyResponse>({
    queryKey: resetTokenQueryKey(token),
    queryFn: () => verifyResetTokenRequest({ token }),
    enabled: enabled && token.length > 0,
    retry: false,
    staleTime: 0,
  });
}
