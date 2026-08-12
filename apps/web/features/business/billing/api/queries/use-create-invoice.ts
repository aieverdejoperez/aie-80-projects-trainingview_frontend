// Emisión de una factura nueva. Archivo propio para no tocar `use-business-invoices.ts`,
// que se está editando en paralelo.

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { type CreateInvoiceRequest, createInvoice } from '../contracts/invoice-draft.contract';

/**
 * Al crear se invalida TODO el namespace de facturas: la nueva entra en la tabla y, si se
 * emitió en el acto, cambia además los totales de cobrado/pendiente de la cabecera.
 * Refrescar sólo el listado dejaría esas cifras mintiendo.
 */
export function useCreateInvoiceMutation(options?: {
  onSuccess?: () => void;
  onError?: () => void;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateInvoiceRequest) => createInvoice(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['business', 'invoices'],
      });
      options?.onSuccess?.();
    },
    onError: () => options?.onError?.(),
  });
}
