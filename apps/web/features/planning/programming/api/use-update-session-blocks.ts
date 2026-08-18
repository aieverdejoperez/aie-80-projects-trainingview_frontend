import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  UpdateSessionBlocksRequestDto,
  UpdateSessionBlocksResponseDto,
} from './contracts/session-detail-contract';

/**
 * Hook for persisting interval blocks (manual + SIKU generated) to backend
 * Endpoint: PUT /api/v1/sessions/{sessionId}/blocks
 */
export function useUpdateSessionBlocks() {
  const queryClient = useQueryClient();
  return useMutation<UpdateSessionBlocksResponseDto, Error, UpdateSessionBlocksRequestDto>({
    mutationFn: async (payload) => {
      const response = await fetch(
        `/api/v1/sessions/${encodeURIComponent(payload.sessionId)}/blocks`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        throw new Error(`Error saving session blocks: ${response.statusText}`);
      }

      return response.json();
    },
    onSuccess: (data, payload) => {
      void queryClient.invalidateQueries({
        queryKey: ['session-detail', payload.sessionId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'programming'],
      });
    },
  });
}
