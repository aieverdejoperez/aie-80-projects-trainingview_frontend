import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type SaveLibrarySessionDto,
  SaveLibrarySessionSchema,
} from './contracts/session-detail-contract';

export function useSaveLibrarySession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SaveLibrarySessionDto) => {
      const validated = SaveLibrarySessionSchema.parse(payload);
      const endpoint =
        validated.type === 'exercise'
          ? '/api/v1/planning/exercises/library'
          : '/api/v1/planning/sessions/library';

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
      return validated;
    },
    onSuccess: (data) => {
      if (data?.type === 'exercise') {
        queryClient.invalidateQueries({
          queryKey: ['planning', 'library-exercises'],
        });
      } else {
        queryClient.invalidateQueries({
          queryKey: ['planning', 'library-sessions'],
        });
      }
    },
  });
}
