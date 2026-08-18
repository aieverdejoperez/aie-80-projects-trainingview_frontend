import type { BackofficeMeResponse } from '@/features/admin/api/contracts/backoffice-auth.contract';
import type { AdminRole, AdminUser } from './types';

function mapRoleCode(roleCode: string): AdminRole {
  switch (roleCode) {
    case 'super_admin':
      return 'super_admin';
    case 'platform_admin':
      return 'platform_admin';
    case 'compliance_officer':
      return 'compliance_officer';
    default:
      return 'platform_admin';
  }
}

function rolePriority(roleCode: string): number {
  switch (mapRoleCode(roleCode)) {
    case 'super_admin':
      return 0;
    case 'platform_admin':
      return 1;
    case 'compliance_officer':
      return 2;
    default:
      return 3;
  }
}

export function mapBackofficeMeToAdminUser(me: BackofficeMeResponse, expiresAt: string): AdminUser {
  const activeAssignment =
    me.assignments
      .filter((assignment) => assignment.isActive)
      .sort(
        (a, b) =>
          rolePriority(a.roleCode) - rolePriority(b.roleCode) ||
          a.roleCode.localeCompare(b.roleCode),
      )[0] ?? me.assignments[0];
  const role = activeAssignment ? mapRoleCode(activeAssignment.roleCode) : 'platform_admin';

  return {
    id: me.userId,
    email: me.email,
    name: me.username || me.email,
    role,
    twoFactorVerified: true,
    expiresAt,
    avatarUrl: null,
  };
}
