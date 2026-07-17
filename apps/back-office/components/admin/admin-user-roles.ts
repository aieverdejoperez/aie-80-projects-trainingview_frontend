import type { RoleCatalogTextRecord } from '@/features/admin/api/contracts/identity-catalog.contract';
import type { RolePermissionAssignment } from '@/features/admin/api/contracts/role-permissions.contract';
import type { UserRoleAssignment } from '@/features/admin/api/contracts/user-detail.contract';

export type EffectivePermissionRow = {
  permissionCode: string;
  module: string;
  description: string;
  sourceRoles: string[];
};

export function getActiveBackofficeAssignments(
  assignments: UserRoleAssignment[],
  roleCatalog: RoleCatalogTextRecord[],
): UserRoleAssignment[] {
  const backofficeRoleCodes = new Set(
    roleCatalog.filter((role) => role.isBackofficeRole).map((role) => role.code),
  );

  return assignments.filter(
    (assignment) => assignment.isActive && backofficeRoleCodes.has(assignment.roleCode),
  );
}

export function getPermissionRoleCodes(
  assignments: UserRoleAssignment[],
  roleCatalog: RoleCatalogTextRecord[],
): string[] {
  const activeBackofficeRoleCodes = getActiveBackofficeAssignments(assignments, roleCatalog).map(
    (assignment) => assignment.roleCode,
  );

  return activeBackofficeRoleCodes.includes('super_admin')
    ? ['super_admin']
    : [...new Set(activeBackofficeRoleCodes)];
}

export function aggregateEffectivePermissions(
  results: Array<{ roleCode: string; permissions: RolePermissionAssignment[] }>,
  roleCatalog: RoleCatalogTextRecord[],
): EffectivePermissionRow[] {
  const roleLabels = new Map(roleCatalog.map((role) => [role.code, role.displayName] as const));
  const grouped = new Map<string, EffectivePermissionRow>();

  for (const result of results) {
    const sourceRoleLabel = roleLabels.get(result.roleCode) ?? result.roleCode;

    for (const permission of result.permissions) {
      if (!permission.isActive) continue;

      const existing = grouped.get(permission.permissionCode);
      if (existing) {
        if (!existing.sourceRoles.includes(sourceRoleLabel)) {
          existing.sourceRoles.push(sourceRoleLabel);
          existing.sourceRoles.sort((a, b) => a.localeCompare(b, 'es-ES'));
        }
        continue;
      }

      grouped.set(permission.permissionCode, {
        permissionCode: permission.permissionCode,
        module: permission.module,
        description: permission.description,
        sourceRoles: [sourceRoleLabel],
      });
    }
  }

  return Array.from(grouped.values()).sort((a, b) =>
    a.permissionCode.localeCompare(b.permissionCode),
  );
}
