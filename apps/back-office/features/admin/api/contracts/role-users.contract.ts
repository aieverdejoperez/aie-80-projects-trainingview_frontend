import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';

export const AdminRoleUsersBulkAssignRequestSchema = z
  .object({
    user_ids: z.array(z.string().uuid()).min(1).max(500),
  })
  .strict();
export type AdminRoleUsersBulkAssignRequest = z.infer<typeof AdminRoleUsersBulkAssignRequestSchema>;

export const AdminRoleUsersBulkAssignResponseSchema = z
  .object({
    roleCode: z.string(),
    requestedCount: z.number().int().nonnegative(),
    assignedCount: z.number().int().nonnegative(),
    skippedCount: z.number().int().nonnegative(),
  })
  .strict();
export type AdminRoleUsersBulkAssignResponse = z.infer<
  typeof AdminRoleUsersBulkAssignResponseSchema
>;

export async function adminRoleAssignUsers(
  roleCode: string,
  userIds: string[],
): Promise<AdminRoleUsersBulkAssignResponse> {
  const response = await apiClient.post(`backoffice/roles/${encodeURIComponent(roleCode)}/users`, {
    json: AdminRoleUsersBulkAssignRequestSchema.parse({ user_ids: userIds }),
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron asignar usuarios al rol.',
    'No tienes permisos para asignar usuarios a este rol.',
  );
  return AdminRoleUsersBulkAssignResponseSchema.parse(payload);
}
