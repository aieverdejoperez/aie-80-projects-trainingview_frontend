// performance — TanStack Query hook para GET performance/summary.
//
// Envuelve `getPerformance` del contrato performance. Los params (sport/period)
// son opcionales; el backend aplica defaults. El container consume este hook.

import { useQuery } from '@tanstack/react-query';

import {
  type PerformanceRequest,
  type PerformanceSummaryResponse,
  getPerformance,
} from '../contracts/performance.contract';

export function usePerformanceQuery(params?: PerformanceRequest) {
  return useQuery<PerformanceSummaryResponse>({
    queryKey: ['performance', 'summary', params ?? {}],
    queryFn: () => getPerformance(params),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
}
