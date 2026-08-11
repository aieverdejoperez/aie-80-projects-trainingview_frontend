import { useQuery } from '@tanstack/react-query';
import type { CoachTemplatesResponse } from '../contracts/coach.contract';

import { MOCK_TEMPLATES } from '../mocks/coach-templates.mock';

export function useCoachTemplatesQuery() {
  return useQuery<CoachTemplatesResponse>({
    queryKey: ['coach', 'templates'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/v1/coach/templates', {
          headers: {
            'X-Active-Role': 'coach',
          },
        });
        if (response.ok) {
          return await response.json();
        }
      } catch {
        // Fallback mock
      }
      return MOCK_TEMPLATES;
    },
  });
}
