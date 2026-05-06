import { z } from 'zod';
import { apiClient } from '../client';
import { normalizeApiError } from '../api-error';

export const UpdateProfileRequestSchema = z.object({
  first_name: z.string().trim().min(2).max(80),
  last_name: z.string().trim().min(2).max(80),
  birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  phone: z.string().trim().max(24).optional().nullable(),
  avatar_url: z.string().url().optional().nullable(),
  time_zone: z.string().min(2).max(80),
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export async function updateProfileRequest(body: UpdateProfileRequest): Promise<void> {
  const parsed = UpdateProfileRequestSchema.parse(body);
  try {
    await apiClient.put('users/me/profile', { json: parsed }).json();
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
