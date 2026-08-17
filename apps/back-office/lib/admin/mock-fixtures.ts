// Admin mock fixtures — sustituyen Spike TV-276 (super-admin DB seed) hasta que cierre.
// Decisión D-01: frontend arranca con mocks completos (super_admin + 2 platform_admin + 1 compliance_officer)
// para que se pueda iterar sin esperar backend. Cableado real ~2-3h al final (EJECUCIÓN 18).

import { ADMIN_ROLE_PERMISSIONS } from './types';
import type { AdminUser } from './types';

// Credenciales mock dev (NO usar en prod).
// Match contra hash bcrypt fake: cualquier password === 'Test1234!' acepta.
export const MOCK_ADMIN_PASSWORD = 'Test1234!';

export const MOCK_ADMIN_USERS: ReadonlyArray<AdminUser> = [
  {
    id: '00000001-0000-4000-8000-000000000001',
    email: 'super.admin@trainingview.test',
    name: 'Super Admin',
    role: 'super_admin',
    twoFactorVerified: false,
    expiresAt: '2099-12-31T23:59:59Z',
    avatarUrl: null,
  },
  {
    id: '00000001-0000-4000-8000-000000000002',
    email: 'platform.admin@trainingview.test',
    name: 'Carles Siles',
    role: 'platform_admin',
    twoFactorVerified: false,
    expiresAt: '2099-12-31T23:59:59Z',
    avatarUrl: null,
  },
  {
    id: '00000001-0000-4000-8000-000000000003',
    email: 'pedro.admin@trainingview.test',
    name: 'Pedro González',
    role: 'platform_admin',
    twoFactorVerified: false,
    expiresAt: '2099-12-31T23:59:59Z',
    avatarUrl: null,
  },
  {
    id: '00000001-0000-4000-8000-000000000004',
    email: 'compliance.officer@trainingview.test',
    name: 'Compliance Officer',
    role: 'compliance_officer',
    twoFactorVerified: false,
    expiresAt: '2099-12-31T23:59:59Z',
    avatarUrl: null,
  },
];

export function findMockAdmin(email: string): AdminUser | null {
  return MOCK_ADMIN_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
}

const BACKOFFICE_MAGIC_LINK_PERMISSION = 'users.read';

export function canRequestBackofficeMagicLink(user: AdminUser | null): boolean {
  if (!user) return false;
  return ADMIN_ROLE_PERMISSIONS[user.role].has(BACKOFFICE_MAGIC_LINK_PERMISSION);
}

// Mock TOTP code: 123456 siempre válido. Recovery code: cualquier 8 chars uppercase.
export const MOCK_TOTP_CODE = '123456';
export const MOCK_RECOVERY_PATTERN = /^[A-Z0-9]{8}$/;
