// Concesiones de acceso con react-query. Una query/mutación por endpoint del contrato.

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type AccessAuditResponse,
  type AccessGrantsResponse,
  type CreateAccessGrant,
  type UpdateAccessGrant,
  createAccessGrant,
  getAccessAudit,
  getAccessGrants,
  revokeAccessGrant,
  updateAccessGrant,
} from '../contracts/access-grants.contract';

/** Raíz de claves: invalida las dos caras (concedido y recibido) de un golpe. */
export const ACCESS_GRANTS_QUERY_KEY = ['access', 'grants'] as const;

/**
 * `staleTime` corto A PROPÓSITO (30 s). Un permiso retirado en otra pestaña o por la otra
 * persona tiene que dejar de verse pronto: cachear cinco minutos "quién me ve" es enseñar
 * como vivo un acceso que ya no existe.
 */
const GRANTS_STALE_TIME = 30 * 1000;

export function useAccessGrantsQuery() {
  return useQuery<AccessGrantsResponse>({
    queryKey: ACCESS_GRANTS_QUERY_KEY,
    queryFn: getAccessGrants,
    staleTime: GRANTS_STALE_TIME,
  });
}

/**
 * Rastro de accesos a datos sensibles de UNA concesión. Sin id no se pide nada: la lista
 * de permisos no carga el rastro de todos por si acaso.
 */
export function useAccessAuditQuery(grantId: string | null) {
  return useQuery<AccessAuditResponse>({
    queryKey: [...ACCESS_GRANTS_QUERY_KEY, 'audit', grantId],
    queryFn: () => getAccessAudit(grantId as string),
    enabled: Boolean(grantId),
    staleTime: GRANTS_STALE_TIME,
  });
}

export function useCreateAccessGrantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateAccessGrant) => createAccessGrant(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ACCESS_GRANTS_QUERY_KEY });
    },
  });
}

export function useUpdateAccessGrantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ grantId, patch }: { grantId: string; patch: UpdateAccessGrant }) =>
      updateAccessGrant(grantId, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ACCESS_GRANTS_QUERY_KEY });
    },
  });
}

/**
 * Revocar. `retry: false`: reintentar solo retrasaría la respuesta que el usuario está
 * esperando, y el endpoint es idempotente, así que volver a pulsar es el mismo reintento
 * pero decidido por él.
 */
export function useRevokeAccessGrantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (grantId: string) => revokeAccessGrant(grantId),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ACCESS_GRANTS_QUERY_KEY });
    },
  });
}
