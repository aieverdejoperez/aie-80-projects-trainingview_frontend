import { useMutation } from '@tanstack/react-query';
import type {
  TelemetryRangeAnalysisRequestDto,
  TelemetryRangeAnalysisResponseDto,
} from './contracts/session-detail-contract';

/**
 * Hook for calculating dynamic telemetry range stats for selected workout segment
 * Endpoint: POST /api/v1/sessions/{sessionId}/telemetry/range-analysis
 */
export function useSessionTelemetryRange() {
  return useMutation<TelemetryRangeAnalysisResponseDto, Error, TelemetryRangeAnalysisRequestDto>({
    mutationFn: async (payload) => {
      const response = await fetch(
        `/api/v1/sessions/${encodeURIComponent(payload.sessionId)}/telemetry/range-analysis`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        throw new Error(`Error fetching range telemetry stats: ${response.statusText}`);
      }

      return response.json();
    },
  });
}
