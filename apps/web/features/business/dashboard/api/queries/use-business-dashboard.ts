// business/dashboard — TanStack Query hook (KPIs + tendencia de ingresos).
//
// Envuelve `getBusinessDashboard` del contrato. Solo lectura. El container
// consume el hook; el view nunca lo toca.

'use client';

import { type UseMutationOptions, useMutation, useQuery } from '@tanstack/react-query';

import {
  type BusinessDashboard,
  type RemindPaymentResponse,
  getBusinessDashboard,
  remindOverduePayment,
} from '../contracts/business-dashboard.contract';

export const BUSINESS_DASHBOARD_QUERY_KEY = ['business', 'dashboard'];

export function useBusinessDashboardQuery() {
  return useQuery<BusinessDashboard>({
    queryKey: BUSINESS_DASHBOARD_QUERY_KEY,
    queryFn: getBusinessDashboard,
    staleTime: 60 * 1000,
  });
}

export function useRemindPaymentMutation(
  options?: UseMutationOptions<RemindPaymentResponse, Error, string>,
) {
  return useMutation({
    mutationFn: remindOverduePayment,
    ...options,
  });
}
