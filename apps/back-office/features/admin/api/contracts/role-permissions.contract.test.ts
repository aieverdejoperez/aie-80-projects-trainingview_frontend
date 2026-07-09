import { describe, expect, it } from 'vitest';

import {
  RolePermissionAssignmentSchema,
  RolePermissionsBulkAssignResponseSchema,
} from './role-permissions.contract';

describe('role-permissions contract', () => {
  it('accepts the assignment history payload', () => {
    const parsed = RolePermissionAssignmentSchema.safeParse({
      permissionCode: 'users.read',
      module: 'users',
      description: 'Read users',
      isActive: true,
      assignedAt: '2026-07-08T10:00:00.000Z',
      deactivatedAt: null,
    });

    expect(parsed.success, JSON.stringify(parsed.success ? [] : parsed.error.issues, null, 2)).toBe(
      true,
    );
  });

  it('accepts the bulk assign summary payload', () => {
    const parsed = RolePermissionsBulkAssignResponseSchema.safeParse({
      roleCode: 'platform_admin',
      requestedCount: 3,
      assignedCount: 2,
      skippedCount: 1,
    });

    expect(parsed.success, JSON.stringify(parsed.success ? [] : parsed.error.issues, null, 2)).toBe(
      true,
    );
  });
});
