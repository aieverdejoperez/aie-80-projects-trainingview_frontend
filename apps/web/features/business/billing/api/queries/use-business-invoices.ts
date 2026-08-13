// business/billing — TanStack Query hooks (listado, detalle y ciclo de vida).
//
// Envuelven las funciones tipadas del contrato. Los side effects (invalidación de
// cache, descarga del PDF, tracking) viven en el container vía onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type BusinessInvoiceDetail,
  type BusinessInvoicesResponse,
  type RegisterPaymentRequest,
  getBusinessInvoice,
  getBusinessInvoicePdf,
  getBusinessInvoices,
  rectifyBusinessInvoice,
  registerBusinessInvoicePayment,
  sendBusinessInvoice,
} from '../contracts/business-invoices.contract';

/** Clave del listado. Exportada para invalidarla tras cualquier cambio de estado. */
export const BUSINESS_INVOICES_QUERY_KEY = ['business', 'invoices', 'list'] as const;

/**
 * Listado de facturas, opcionalmente filtrado por cliente. Se llega así desde la ficha de
 * un atleta, con el id del cliente en el parámetro `client` de la URL (el destino lo
 * construye `invoicesHref`, que sale de los builders de ROUTES — regla B9).
 *
 * El `clientId` va DENTRO de la queryKey: sin él, la lista filtrada y la completa
 * compartirían caché y la pantalla enseñaría la de la última que se pidió.
 */
export function useBusinessInvoicesQuery(clientId: string | null = null) {
  return useQuery<BusinessInvoicesResponse>({
    queryKey: [...BUSINESS_INVOICES_QUERY_KEY, clientId],
    queryFn: () => getBusinessInvoices({ clientId }),
    staleTime: 30 * 1000,
  });
}

/**
 * Detalle de una factura. `enabled` depende del id: la pantalla sólo pide el detalle
 * cuando hay una factura abierta en el panel, no al cargar la lista.
 */
export function useBusinessInvoiceQuery(id: string | null) {
  return useQuery<BusinessInvoiceDetail>({
    queryKey: ['business', 'invoices', 'detail', id],
    queryFn: () => getBusinessInvoice(id as string),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

export interface UseInvoiceMutationOptions {
  onSuccess?: (data: BusinessInvoiceDetail) => void;
  onError?: (error: unknown) => void;
}

/** POST business/invoices/{id}/send — entregar el borrador al cliente. */
export function useSendInvoiceMutation(options: UseInvoiceMutationOptions = {}) {
  return useMutation<BusinessInvoiceDetail, unknown, string>({
    mutationFn: (id) => sendBusinessInvoice(id),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

/** POST business/invoices/{id}/payments — registrar el cobro. */
export function useRegisterInvoicePaymentMutation(options: UseInvoiceMutationOptions = {}) {
  return useMutation<BusinessInvoiceDetail, unknown, { id: string; body: RegisterPaymentRequest }>({
    mutationFn: ({ id, body }) => registerBusinessInvoicePayment(id, body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

/**
 * POST business/invoices/{id}/rectifications — emitir la rectificativa.
 * Devuelve un documento NUEVO: la original no se modifica, se marca como rectificada.
 */
export function useRectifyInvoiceMutation(options: UseInvoiceMutationOptions = {}) {
  return useMutation<BusinessInvoiceDetail, unknown, string>({
    mutationFn: (id) => rectifyBusinessInvoice(id),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseDownloadInvoicePdfOptions {
  onSuccess?: (blob: Blob, id: string) => void;
  onError?: (error: unknown) => void;
}

/** GET business/invoices/{id}/pdf — trae el binario; el guardado lo hace el container. */
export function useDownloadInvoicePdfMutation(options: UseDownloadInvoicePdfOptions = {}) {
  return useMutation<Blob, unknown, string>({
    mutationFn: (id) => getBusinessInvoicePdf(id),
    onSuccess: (blob, id) => options.onSuccess?.(blob, id),
    onError: options.onError,
  });
}
