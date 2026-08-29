// business/marketing — TanStack Query hook (campañas + código de referido).
//
// Envuelve `getBusinessMarketing` del contrato. Solo lectura. El container
// consume el hook; el view nunca lo toca.

'use client';

import { useQuery } from '@tanstack/react-query';

import {
  type BusinessMarketing,
  getBusinessMarketing,
} from '../contracts/business-marketing.contract';

export function useBusinessMarketingQuery() {
  return useQuery<BusinessMarketing>({
    queryKey: ['business', 'marketing'],
    queryFn: getBusinessMarketing,
    staleTime: 60 * 1000,
  });
}
