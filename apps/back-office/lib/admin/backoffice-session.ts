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

export function mapBackofficeMeToAdminUser(me: BackofficeMeResponse, expiresAt: string): AdminUser {
  const activeAssignment =
    me.assignments.find((assignment) => assignment.isActive) ?? me.assignments[0];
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
