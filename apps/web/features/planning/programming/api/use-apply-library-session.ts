'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type ApplyLibrarySessionDto,
  ApplyLibrarySessionSchema,
} from './contracts/session-detail-contract';

export function useApplyLibrarySession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ApplyLibrarySessionDto) => {
      const validated = ApplyLibrarySessionSchema.parse(payload);
      const endpoint = '/api/v1/planning/programming/apply-session';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validated),
      });

      if (!res.ok) {
        throw new Error(`Error ${res.status}: ${res.statusText}`);
      }

      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programming-range'] });
      queryClient.invalidateQueries({ queryKey: ['session-detail'] });
    },
  });
}
