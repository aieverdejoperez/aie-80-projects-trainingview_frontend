'use client';

// Query hooks — account/integrations (R050).
//
// Hooks puros: solo la network call + el state de query/mutación. Los side effects de
// UI (invalidación de cache, redirect OAuth, tracking) viven en el container, vía
// onSuccess / onError. El view nunca consume estos hooks.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type Integration,
  type IntegrationsList,
  type OAuthStartResponse,
  disconnectIntegration,
  linkIntegration,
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
  return useMutation<OAuthStartResponse, unknown, { provider: string; redirectUri: string }>({
    mutationFn: ({ provider, redirectUri }) => startIntegrationOAuth(provider, redirectUri),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseDisconnectIntegrationOptions {
  onSuccess?: (data: Integration) => void;
  onError?: (error: unknown) => void;
}

/** Desconecta un proveedor ya vinculado (provider id). */
export function useDisconnectIntegrationMutation(options: UseDisconnectIntegrationOptions = {}) {
  return useMutation<Integration, unknown, string>({
    mutationFn: (provider) => disconnectIntegration(provider),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseLinkIntegrationOptions {
  onSuccess?: (data: Integration) => void;
  onError?: (error: unknown) => void;
}

/** Finaliza el handshake OAuth (intercambio de code por token). */
export function useLinkIntegrationMutation(options: UseLinkIntegrationOptions = {}) {
  return useMutation<
    Integration,
    unknown,
    { provider: string; code: string; state: string; scope: string | null }
  >({
    mutationFn: ({ provider, code, state, scope }) => linkIntegration(provider, code, state, scope),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export type { IntegrationsList };
