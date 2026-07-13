import { describe, expect, it, vi } from 'vitest';

vi.mock('@shared/api', () => ({
  apiClient: {
    post: vi.fn(),
    put: vi.fn(),
  },
}));

import { AdministratorViewSchema } from './administrators.contract';

describe('AdministratorViewSchema', () => {
  it('accepts role assignments with non-uuid ids', () => {
    const parsed = AdministratorViewSchema.safeParse({
      userId: '6684fb52-d2b4-4b8d-873e-705aea37bda9',
      email: 'carles.siles@aieverdejoperez.com',
      username: 'carles',
      accountStatus: 'active',
      emailVerified: true,
      createdAt: '2026-07-13T09:46:03.659Z',
      updatedAt: '2026-07-13T09:46:03.659Z',
      assignments: [
        {
          id: '6684fb52-d2b4-4b8d-873e-705aea37bda9-assignment-0',
          roleCode: 'super_admin',
          isVerified: true,
          isActive: true,
        },
      ],
    });

    expect(parsed.success, JSON.stringify(parsed.success ? [] : parsed.error.issues, null, 2)).toBe(
      true,
    );
  });
});
