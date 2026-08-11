// business/billing — TanStack Query hook (listado de facturas).
//
// Envuelve `getBusinessInvoices` del contrato. Solo lectura. El container
// consume el hook; el view nunca lo toca.

'use client';

import { type UseMutationOptions, useMutation, useQuery } from '@tanstack/react-query';

import {
  type BusinessInvoice,
  type BusinessInvoicesResponse,
  getBusinessInvoices,
} from '../contracts/business-invoices.contract';

export const BUSINESS_INVOICES_QUERY_KEY = ['business', 'invoices', 'list'];

export function useBusinessInvoicesQuery(clientId?: string | null) {
  return useQuery<BusinessInvoicesResponse>({
    queryKey: [...BUSINESS_INVOICES_QUERY_KEY, { clientId }],
    queryFn: getBusinessInvoices,
    staleTime: 30 * 1000,
  });
}

export function useBusinessInvoiceQuery(id: string | null) {
  return useQuery<BusinessInvoice | null>({
    queryKey: ['business', 'invoices', 'detail', id],
    queryFn: async () => null, // Stub
    enabled: !!id,
  });
}

export function useDownloadInvoicePdfMutation(options?: UseMutationOptions<Blob, Error, string>) {
  return useMutation({ mutationFn: async () => new Blob(), ...options });
}

export function useRectifyInvoiceMutation(
  options?: UseMutationOptions<BusinessInvoice, Error, string>,
) {
  return useMutation({ mutationFn: async () => ({}) as BusinessInvoice, ...options });
}

export function useRegisterInvoicePaymentMutation(
  options?: UseMutationOptions<void, Error, string>,
) {
  return useMutation({ mutationFn: async () => {}, ...options });
}

export function useSendInvoiceMutation(options?: UseMutationOptions<void, Error, string>) {
  return useMutation({ mutationFn: async () => {}, ...options });
}

export function useCreateInvoiceMutation(
  options?: UseMutationOptions<BusinessInvoice, Error, any>,
) {
  return useMutation({ mutationFn: async () => ({}) as BusinessInvoice, ...options });
}
