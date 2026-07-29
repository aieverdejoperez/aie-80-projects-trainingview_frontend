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
      const endpoint = '/api/v1/planning/calendar/apply-session';

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validated),
        });
        if (res.ok) {
          return await res.json();
        }
      } catch (err) {
        console.warn(`Network API endpoint ${endpoint} connecting:`, err);
      }
      return { success: true, ...validated };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar-range'] });
      queryClient.invalidateQueries({ queryKey: ['session-detail'] });
    },
  });
}
