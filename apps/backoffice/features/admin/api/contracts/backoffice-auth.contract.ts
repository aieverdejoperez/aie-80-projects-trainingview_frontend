import {
  type AdminLoginRequest,
  AdminLoginRequestSchema,
} from '@/features/admin/api/contracts/auth-admin.contract';
import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const BackofficeAuthSessionResponseSchema = z.object({
  userId: z.string().uuid(),
  sessionId: z.string().uuid(),
  accessToken: z.string().min(1),
  accessTokenExpiresAt: z.string().min(1),
  refreshTokenExpiresAt: z.string().min(1),
});
export type BackofficeAuthSessionResponse = z.infer<typeof BackofficeAuthSessionResponseSchema>;

export const BackofficeAuthErrorResponseSchema = z.object({
  errorCode: z.string().min(1),
  errorMessage: z.string().min(1),
});
export type BackofficeAuthErrorResponse = z.infer<typeof BackofficeAuthErrorResponseSchema>;

export const BackofficeAuthLoginResponseSchema = z.union([
  BackofficeAuthSessionResponseSchema,
  BackofficeAuthErrorResponseSchema,
]);
export type BackofficeAuthLoginResponse = z.infer<typeof BackofficeAuthLoginResponseSchema>;

const BackofficeRoleAssignmentSchema = z.object({
  id: z.string().uuid(),
  roleCode: z.string().min(1),
  isVerified: z.boolean(),
  isActive: z.boolean(),
});

export const BackofficeMeResponseSchema = z.object({
  userId: z.string().uuid(),
  username: z.string().min(1),
  email: z.string().email(),
  emailVerified: z.boolean(),
  accountStatus: z.string().min(1),
  assignments: z.array(BackofficeRoleAssignmentSchema),
  permissions: z.array(z.string()),
});
export type BackofficeMeResponse = z.infer<typeof BackofficeMeResponseSchema>;

export async function backofficeLoginRequest(
  body: AdminLoginRequest,
): Promise<BackofficeAuthLoginResponse> {
  const parsed = AdminLoginRequestSchema.parse(body);
  const response = await apiClient
    .post('backoffice/auth/login', { json: parsed, throwHttpErrors: false })
    .json();
  return BackofficeAuthLoginResponseSchema.parse(response);
}

export async function backofficeMeRequest(): Promise<BackofficeMeResponse> {
  const response = await apiClient.get('backoffice/me', { throwHttpErrors: false }).json();
  return BackofficeMeResponseSchema.parse(response);
}

export async function backofficeLogoutRequest(): Promise<void> {
  await apiClient.post('backoffice/auth/logout', { throwHttpErrors: false });
}
