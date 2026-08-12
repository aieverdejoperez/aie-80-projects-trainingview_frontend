// business/dashboard — TanStack Query hooks (pulso del negocio + reclamación de cobro).
//
// Envuelven las funciones tipadas del contrato. Los side effects (invalidación de
// cache, toasts, tracking) viven en el container vía onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type BusinessDashboard,
  type RemindPaymentResponse,
  getBusinessDashboard,
  remindOverduePayment,
} from '../contracts/business-dashboard.contract';

/** Clave de cache del Resumen. Exportada para poder invalidarla tras reclamar un cobro. */
export const BUSINESS_DASHBOARD_QUERY_KEY = ['business', 'dashboard'] as const;

export function useBusinessDashboardQuery() {
  return useQuery<BusinessDashboard>({
    queryKey: BUSINESS_DASHBOARD_QUERY_KEY,
    queryFn: getBusinessDashboard,
    staleTime: 60 * 1000,
  });
}

export interface UseRemindPaymentMutationOptions {
  onSuccess?: (data: RemindPaymentResponse) => void;
  onError?: (error: unknown) => void;
}

/** POST business/payments/{id}/reminder — reclamar un cobro vencido desde el Resumen. */
export function useRemindPaymentMutation(options: UseRemindPaymentMutationOptions = {}) {
  return useMutation<RemindPaymentResponse, unknown, string>({
    mutationFn: (paymentId) => remindOverduePayment(paymentId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
