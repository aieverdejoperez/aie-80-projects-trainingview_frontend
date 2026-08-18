// business/services — TanStack Query hooks (listado / alta / patch / borrado).
//
// Query: listado. Mutaciones: crear / actualizar / eliminar. Envuelven las
// funciones tipadas del contrato. Los side effects (invalidación de cache,
// navegación, tracking) viven en el container vía onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type BusinessService,
  type BusinessServicesResponse,
  type CreateServiceRequest,
  type UpdateServiceRequest,
  createBusinessService,
  deleteBusinessService,
  getBusinessServices,
  updateBusinessService,
} from '../contracts/business-services.contract';

export function useBusinessServicesQuery() {
  return useQuery<BusinessServicesResponse>({
    queryKey: ['business', 'services', 'list'],
    queryFn: getBusinessServices,
    staleTime: 30 * 1000,
  });
}

export interface UseCreateServiceMutationOptions {
  onSuccess?: (data: BusinessService) => void;
  onError?: (error: unknown) => void;
}

export function useCreateServiceMutation(options: UseCreateServiceMutationOptions = {}) {
  return useMutation<BusinessService, unknown, CreateServiceRequest>({
    mutationFn: (input) => createBusinessService(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseUpdateServiceMutationOptions {
  onSuccess?: (data: BusinessService) => void;
  onError?: (error: unknown) => void;
}

export function useUpdateServiceMutation(options: UseUpdateServiceMutationOptions = {}) {
  return useMutation<BusinessService, unknown, { id: string; body: UpdateServiceRequest }>({
    mutationFn: ({ id, body }) => updateBusinessService(id, body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseDeleteServiceMutationOptions {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

export function useDeleteServiceMutation(options: UseDeleteServiceMutationOptions = {}) {
  return useMutation<void, unknown, string>({
    mutationFn: (id) => deleteBusinessService(id),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
