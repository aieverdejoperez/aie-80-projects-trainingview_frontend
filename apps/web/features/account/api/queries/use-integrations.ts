'use client';

// Query hooks — account/integrations (R050).
//
// Hooks puros: solo la network call + el state de query/mutación. Los side effects de
// UI (invalidación de cache, redirect OAuth, tracking) viven en el container, vía
// onSuccess / onError. El view nunca consume estos hooks.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type IntegrationsList,
  type OAuthStartResponse,
  disconnectIntegration,
  listIntegrations,
  startIntegrationOAuth,
} from '../contracts/integrations.contract';

export const INTEGRATIONS_QUERY_KEY = ['users', 'me', 'integrations'] as const;

export function useIntegrationsQuery() {
  return useQuery({
    queryKey: INTEGRATIONS_QUERY_KEY,
    queryFn: () => listIntegrations(),
    staleTime: 60 * 1000,
  });
}

export interface UseConnectIntegrationOptions {
  onSuccess?: (data: OAuthStartResponse) => void;
  onError?: (error: unknown) => void;
}

/** Inicia el handshake OAuth de un proveedor (provider id). */
export function useConnectIntegrationMutation(options: UseConnectIntegrationOptions = {}) {
  return useMutation<OAuthStartResponse, unknown, string>({
    mutationFn: (provider) => startIntegrationOAuth(provider),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseDisconnectIntegrationOptions {
  onSuccess?: (data: { ok: true }) => void;
  onError?: (error: unknown) => void;
}

/** Desconecta un proveedor ya vinculado (provider id). */
export function useDisconnectIntegrationMutation(options: UseDisconnectIntegrationOptions = {}) {
  return useMutation<{ ok: true }, unknown, string>({
    mutationFn: (provider) => disconnectIntegration(provider),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export type { IntegrationsList };
