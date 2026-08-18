import type { RoleCatalogTextRecord } from '@/features/admin/api/contracts/identity-catalog.contract';
import type { RolePermissionAssignment } from '@/features/admin/api/contracts/role-permissions.contract';
import type { UserRoleAssignment } from '@/features/admin/api/contracts/user-detail.contract';
import { describe, expect, it } from 'vitest';
import {
  aggregateEffectivePermissions,
  getActiveBackofficeAssignments,
  getPermissionRoleCodes,
} from './admin-user-roles';

const catalog = (code: string, isBackofficeRole: boolean): RoleCatalogTextRecord => ({
  id: 1,
  code,
  displayName: code,
  isEntityScoped: false,
  requiresVerification: false,
  isDefault: false,
  isBackofficeRole,
  translations: [],
});

const assignment = (roleCode: string, isActive = true): UserRoleAssignment => ({
  roleCode,
  isVerified: true,
  isActive,
  assignedAt: '2026-07-17T00:00:00.000Z',
  deactivatedAt: isActive ? null : '2026-07-17T01:00:00.000Z',
});

const permission = (permissionCode: string, isActive = true): RolePermissionAssignment => ({
  permissionCode,
  module: 'users',
  description: permissionCode,
  isActive,
  assignedAt: '2026-07-17T00:00:00.000Z',
  deactivatedAt: isActive ? null : '2026-07-17T01:00:00.000Z',
});

describe('admin user role visibility', () => {
  it('shows only active Backoffice assignments', () => {
    expect(
      getActiveBackofficeAssignments(
        [assignment('athlete'), assignment('platform_admin'), assignment('dpo', false)],
        [catalog('athlete', false), catalog('platform_admin', true), catalog('dpo', true)],
      ).map((item) => item.roleCode),
    ).toEqual(['platform_admin']);
  });

  it('returns no role or permission query for product-only users', () => {
    const assignments = [assignment('athlete')];
    const roleCatalog = [catalog('athlete', false)];
    expect(getActiveBackofficeAssignments(assignments, roleCatalog)).toEqual([]);
    expect(getPermissionRoleCodes(assignments, roleCatalog)).toEqual([]);
  });

  it('uses only super_admin for the complete catalogue', () => {
    expect(
      getPermissionRoleCodes(
        [assignment('super_admin'), assignment('platform_admin'), assignment('athlete')],
        [catalog('super_admin', true), catalog('platform_admin', true), catalog('athlete', false)],
      ),
    ).toEqual(['super_admin']);
  });

  it('aggregates permissions only from the requested Backoffice roles', () => {
    expect(
      aggregateEffectivePermissions(
        [
          {
            roleCode: 'platform_admin',
            permissions: [permission('users.read')],
          },
          { roleCode: 'athlete', permissions: [permission('training.read')] },
        ],
        [catalog('platform_admin', true)],
      ).map((item) => item.permissionCode),
    ).toEqual(['training.read', 'users.read']);
  });
});
