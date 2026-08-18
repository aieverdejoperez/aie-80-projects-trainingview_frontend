import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '@shared/api';
import {
  BackofficeUserCatalogResponseSchema,
  fetchAdminUserList,
} from './users.contract';
import { UserProfileTabResponseSchema } from './user-detail.contract';

vi.mock('@shared/api', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('UserProfileTabResponseSchema', () => {
  it('accepts the dedicated profile tab response shape', () => {
    const response = {
      access: {
        userId: '1c8c0859-0d94-4d59-bb7b-ab845f671f9d',
        username: 'super.admin',
        email: 'super.admin@trainingview.test',
        emailVerified: true,
        accountStatus: 'active',
        assignments: [
          {
            roleCode: 'super_admin',
            isVerified: true,
            isActive: true,
          },
        ],
        isSuperAdmin: true,
        hasBackofficeAccess: true,
      },
      profile: null,
    };

    const parsed = UserProfileTabResponseSchema.safeParse(response);

    expect(parsed.success, JSON.stringify(parsed.success ? [] : parsed.error.issues, null, 2)).toBe(
      true,
    );
  });
});

describe('BackofficeUserCatalogResponseSchema', () => {
  it('parses real backend user catalog with externalId, kycStatus, and unknown extra fields', () => {
    const backendData = [
      {
        userId: '1c8c0859-0d94-4d59-bb7b-ab845f671f9d',
        email: 'admin@trainingview.test',
        username: 'admin',
        accountStatus: 'Active',
        emailVerified: true,
        createdAt: '2026-08-10T08:07:18.1234567Z',
        updatedAt: '2026-08-10T08:07:18.1234567Z',
        hasActiveSession: true,
        lastLoginAt: '2026-08-18T10:00:00Z',
        externalId: 'ext_123',
        kycStatus: 'Verified',
        extraFutureBackendField: 'futureValue',
        assignments: [
          {
            roleCode: 'platform_admin',
            isVerified: true,
            isActive: true,
            extraRoleField: 123,
          },
          {
            roleCode: 'default',
            isVerified: true,
            isActive: true,
          },
        ],
      },
    ];

    const parsed = BackofficeUserCatalogResponseSchema.safeParse(backendData);
    expect(parsed.success, JSON.stringify(parsed.success ? [] : parsed.error.issues, null, 2)).toBe(
      true,
    );
  });

  it('fetchAdminUserList maps backend response to view model correctly', async () => {
    const backendData = [
      {
        userId: '1c8c0859-0d94-4d59-bb7b-ab845f671f9d',
        email: 'admin@trainingview.test',
        username: 'admin',
        accountStatus: 'Active',
        emailVerified: true,
        createdAt: '2026-08-10T08:07:18.1234567Z',
        updatedAt: '2026-08-10T08:07:18.1234567Z',
        hasActiveSession: true,
        lastLoginAt: null,
        externalId: null,
        kycStatus: 'Verified',
        assignments: [
          {
            roleCode: 'platform_admin',
            isVerified: true,
            isActive: true,
          },
        ],
      },
    ];

    vi.mocked(apiClient.get).mockResolvedValueOnce(
      new Response(JSON.stringify(backendData), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const result = await fetchAdminUserList({
      limit: 50,
      sort: 'created_desc',
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toEqual({
      id: '1c8c0859-0d94-4d59-bb7b-ab845f671f9d',
      email: 'admin@trainingview.test',
      name: 'admin',
      avatarUrl: null,
      roles: ['platform_admin'],
      plan: '',
      country: '',
      isActive: true,
      hasActiveSession: true,
      is2faEnabled: false,
      kycStatus: 'verified',
      lastLoginAt: null,
      createdAt: '2026-08-10T08:07:18.1234567Z',
    });
    expect(result.nextCursor).toBeNull();
    expect(result.totalCount).toBe(1);
  });
});
