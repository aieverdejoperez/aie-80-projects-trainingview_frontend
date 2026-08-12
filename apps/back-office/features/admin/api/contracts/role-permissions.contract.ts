import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';

export const RolePermissionAssignmentSchema = z
  .object({
    permissionCode: z.string().min(1),
    module: z.string().min(1),
    description: z.string().min(1),
    isActive: z.boolean(),
    assignedAt: z.string().datetime(),
    deactivatedAt: z.string().datetime().nullable(),
  })
  .strict();
export type RolePermissionAssignment = z.infer<typeof RolePermissionAssignmentSchema>;

export const RolePermissionsBulkAssignRequestSchema = z
  .object({
    permissionCodes: z.array(z.string().min(1)).min(1).max(500),
  })
  .strict();
export type RolePermissionsBulkAssignRequest = z.infer<
  typeof RolePermissionsBulkAssignRequestSchema
>;

export const RolePermissionsBulkAssignResponseSchema = z
  .object({
    roleCode: z.string().min(1),
    requestedCount: z.number().int().nonnegative(),
    assignedCount: z.number().int().nonnegative(),
    skippedCount: z.number().int().nonnegative(),
  })
  .strict();
export type RolePermissionsBulkAssignResponse = z.infer<
  typeof RolePermissionsBulkAssignResponseSchema
>;

export async function fetchRolePermissionAssignments(
  roleCode: string,
): Promise<RolePermissionAssignment[]> {
  const response = await apiClient.get(
    `backoffice/roles/${encodeURIComponent(roleCode)}/permissions`,
    {
      throwHttpErrors: false,
    },
  );
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar el listado de permisos asignados.',
    'No tienes permisos para ver los permisos de este rol.',
  );
  return z.array(RolePermissionAssignmentSchema).parse(payload);
}

export async function adminRoleAssignPermissions(
  roleCode: string,
  permissionCodes: string[],
): Promise<RolePermissionsBulkAssignResponse> {
  const response = await apiClient.post(
    `backoffice/roles/${encodeURIComponent(roleCode)}/permissions`,
    {
      json: RolePermissionsBulkAssignRequestSchema.parse({
        permissionCodes,
      }),
      throwHttpErrors: false,
    },
  );
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron asignar los permisos seleccionados.',
    'No tienes permisos para asignar permisos a este rol.',
  );
  return RolePermissionsBulkAssignResponseSchema.parse(payload);
}

export async function adminRoleRevokePermission(
  roleCode: string,
  permissionCode: string,
): Promise<RolePermissionAssignment> {
  const response = await apiClient.delete(
    `backoffice/roles/${encodeURIComponent(roleCode)}/permissions/${encodeURIComponent(
      permissionCode,
    )}`,
    {
      throwHttpErrors: false,
    },
  );
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo quitar el permiso del rol.',
    'No tienes permisos para revocar permisos de este rol.',
  );
  return RolePermissionAssignmentSchema.parse(payload);
}
