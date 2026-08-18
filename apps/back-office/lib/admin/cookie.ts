// Admin cookie helpers — modo dev mock (scope path `/`) y prod subdomain.
// Las cookies se scopean a la raíz para que el navegador las envíe en cualquier
// ruta `/es/*` y el middleware pueda leerlas. Detalle: ADR admin-002.

import type { AdminUser } from './types';

export const ADMIN_MOCK_COOKIE = 'tv_admin_mock';
// TV-758: tv_admin_session ha sido degradado a display-only (legible por JS).
// Ya NO es el gate del middleware. El gate real es tv_admin_sid (HttpOnly, server-set).
export const ADMIN_SESSION_COOKIE = 'tv_admin_session';
export const ADMIN_SID_COOKIE = 'tv_admin_sid';

export interface AdminMockCookiePayload {
  user: AdminUser;
  // duplicado de user.twoFactorVerified para legibilidad
  twoFactorVerified: boolean;
  // ISO 8601
  setAt: string;
}

export function encodeAdminMockCookie(payload: AdminMockCookiePayload): string {
  return encodeURIComponent(JSON.stringify(payload));
}

export function decodeAdminMockCookie(value: string | undefined): AdminMockCookiePayload | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as unknown;
    if (
      parsed &&
      typeof parsed === 'object' &&
      'user' in parsed &&
      'twoFactorVerified' in parsed &&
      'setAt' in parsed
    ) {
      return parsed as AdminMockCookiePayload;
    }
    return null;
  } catch {
    return null;
  }
}
