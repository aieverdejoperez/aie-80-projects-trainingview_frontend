'use client';

import { useQuery } from '@tanstack/react-query';
import { useRepo } from '../../context';

export const CURRENT_USER_QUERY_KEY = ['auth', 'current-user'] as const;

export function useCurrentUser() {
  const auth = useRepo('auth');
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: () => auth.getCurrentUser(),
    staleTime: 5 * 60 * 1000,
  });
}
