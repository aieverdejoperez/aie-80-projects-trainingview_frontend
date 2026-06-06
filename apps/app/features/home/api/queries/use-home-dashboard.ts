// useHomeDashboardQuery — TanStack Query hook para GET home/dashboard.
// El container de la home lo consume; el view nunca.

import { useQuery } from '@tanstack/react-query';

import { getHomeDashboard } from '../contracts/dashboard.contract';

export const HOME_DASHBOARD_QUERY_KEY = ['home', 'dashboard'] as const;

export function useHomeDashboardQuery() {
  return useQuery({
    queryKey: HOME_DASHBOARD_QUERY_KEY,
    queryFn: getHomeDashboard,
    staleTime: 60 * 1000,
  });
}
