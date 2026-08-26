import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const SwitchContextRequestSchema = z.object({
  targetRoleCode: z.string().min(1),
});
export type SwitchContextRequest = z.infer<typeof SwitchContextRequestSchema>;

export const SwitchContextResponseSchema = z.object({
  accessToken: z.string(),
  sessionId: z.string().uuid(),
  targetRole: z.string(),
  user: z.object({
    id: z.string().uuid(),
  }),
});
export type SwitchContextResponse = z.infer<typeof SwitchContextResponseSchema>;

export async function switchContextRequest(
  body: SwitchContextRequest,
): Promise<SwitchContextResponse> {
  const parsed = SwitchContextRequestSchema.parse(body);
  try {
    const response = await apiClient
      .post('auth/switch-context', {
        json: {
          targetRoleCode: parsed.targetRoleCode,
        },
      })
      .json();
    return SwitchContextResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
