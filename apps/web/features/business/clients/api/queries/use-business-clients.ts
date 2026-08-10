// business/clients — TanStack Query hooks (listado / detalle / patch).
//
// Queries: listado + detalle. Mutación: PATCH parcial (status/plan). Envuelven
// las funciones tipadas del contrato. Los side effects (invalidación de cache,
// navegación, tracking) viven en el container vía onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type BusinessClient,
  type BusinessClientsResponse,
  type CreateClientRequest,
  type UpdateClientRequest,
  createBusinessClient,
  getBusinessClient,
  getBusinessClients,
  updateBusinessClient,
} from '../contracts/business-clients.contract';

/** Clave del listado. Exportada para invalidarla tras un alta o un cambio de estado. */
export const BUSINESS_CLIENTS_QUERY_KEY = ['business', 'clients', 'list'] as const;

export function useBusinessClientsQuery() {
  return useQuery<BusinessClientsResponse>({
    queryKey: BUSINESS_CLIENTS_QUERY_KEY,
    queryFn: getBusinessClients,
    staleTime: 30 * 1000,
  });
}

export interface UseCreateClientMutationOptions {
  onSuccess?: (data: BusinessClient) => void;
  onError?: (error: unknown) => void;
}

/** POST — alta de cliente. Nace `lead`: el estado no se elige (ver contrato). */
export function useCreateClientMutation(options: UseCreateClientMutationOptions = {}) {
  return useMutation<BusinessClient, unknown, CreateClientRequest>({
    mutationFn: (input) => createBusinessClient(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export function useBusinessClientQuery(id: string) {
  return useQuery<BusinessClient>({
    queryKey: ['business', 'clients', 'detail', id],
    queryFn: () => getBusinessClient(id),
    staleTime: 30 * 1000,
    enabled: Boolean(id),
  });
}

export interface UseUpdateClientMutationOptions {
  onSuccess?: (data: BusinessClient) => void;
  onError?: (error: unknown) => void;
}

export function useUpdateClientMutation(options: UseUpdateClientMutationOptions = {}) {
  return useMutation<BusinessClient, unknown, { id: string; body: UpdateClientRequest }>({
    mutationFn: ({ id, body }) => updateBusinessClient(id, body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
