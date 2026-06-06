// business/billing — TanStack Query hook (listado de facturas).
//
// Envuelve `getBusinessInvoices` del contrato. Solo lectura. El container
// consume el hook; el view nunca lo toca.

'use client';

import { useQuery } from '@tanstack/react-query';

import {
  type BusinessInvoicesResponse,
  getBusinessInvoices,
} from '../contracts/business-invoices.contract';

export function useBusinessInvoicesQuery() {
  return useQuery<BusinessInvoicesResponse>({
    queryKey: ['business', 'invoices', 'list'],
    queryFn: getBusinessInvoices,
    staleTime: 30 * 1000,
  });
}
