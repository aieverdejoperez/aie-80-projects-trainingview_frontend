// social-training/routes — TanStack Query hooks (listado + save/unsave).
//
// Query: listado de rutas compartidas. Mutaciones: guardar / quitar. Envuelven las
// funciones tipadas del contrato routes. Los side effects viven en el container vía
// onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type RouteSaveResponse,
  type SharedRoutesResponse,
  getSharedRoutes,
  saveRoute,
  unsaveRoute,
} from '../contracts/routes.contract';

export function useSharedRoutesQuery() {
  return useQuery<SharedRoutesResponse>({
    queryKey: ['social-training', 'routes'],
    queryFn: () => getSharedRoutes(),
    staleTime: 60 * 1000,
  });
}

export interface UseSaveRouteMutationOptions {
  onSuccess?: (data: RouteSaveResponse) => void;
  onError?: (error: unknown) => void;
}

export function useSaveRouteMutation(options: UseSaveRouteMutationOptions = {}) {
  return useMutation<RouteSaveResponse, unknown, string>({
    mutationFn: (routeId) => saveRoute(routeId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseUnsaveRouteMutationOptions {
  onSuccess?: (data: RouteSaveResponse) => void;
  onError?: (error: unknown) => void;
}

export function useUnsaveRouteMutation(options: UseUnsaveRouteMutationOptions = {}) {
  return useMutation<RouteSaveResponse, unknown, string>({
    mutationFn: (routeId) => unsaveRoute(routeId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
