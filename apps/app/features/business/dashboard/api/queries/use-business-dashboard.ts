// business/dashboard — TanStack Query hook (KPIs + tendencia de ingresos).
//
// Envuelve `getBusinessDashboard` del contrato. Solo lectura. El container
// consume el hook; el view nunca lo toca.

'use client';

import { useQuery } from '@tanstack/react-query';

import {
  type BusinessDashboard,
  getBusinessDashboard,
} from '../contracts/business-dashboard.contract';

export function useBusinessDashboardQuery() {
  return useQuery<BusinessDashboard>({
    queryKey: ['business', 'dashboard'],
    queryFn: getBusinessDashboard,
    staleTime: 60 * 1000,
  });
}
