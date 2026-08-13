'use client';

// usePaymentsQuery — TanStack Query hook para GET train-link/payments.
//
// Envuelve `getPayments` del contrato payments. El container consume este hook;
// el view (presentación pura) nunca lo toca (regla B8).

import { useQuery } from '@tanstack/react-query';

import { getPayments } from '../contracts/payments.contract';

export function usePaymentsQuery() {
  return useQuery({
    queryKey: ['train-link', 'payments'],
    queryFn: () => getPayments(),
    staleTime: 60 * 1000,
  });
}
