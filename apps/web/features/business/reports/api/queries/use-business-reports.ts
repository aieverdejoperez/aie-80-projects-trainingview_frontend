// business/reports — TanStack Query hook (series para charts).
//
// Envuelve `getBusinessReports` del contrato. Solo lectura. El container
// consume el hook; el view nunca lo toca.

'use client';

import { useQuery } from '@tanstack/react-query';

import { type BusinessReports, getBusinessReports } from '../contracts/business-reports.contract';

export function useBusinessReportsQuery() {
  return useQuery<BusinessReports>({
    queryKey: ['business', 'reports'],
    queryFn: getBusinessReports,
    staleTime: 60 * 1000,
  });
}
