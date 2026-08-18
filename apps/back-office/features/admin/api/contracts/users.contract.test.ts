import { describe, expect, it, vi } from 'vitest';

vi.mock('@shared/api', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import { UserProfileTabResponseSchema } from './user-detail.contract';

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
