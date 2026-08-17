// Admin session store · Zustand — estado cliente sesión admin.
// Server state (whoami real cuando llegue) iría en TanStack Query.
// Mientras Spike TV-276 no cierre: hidrata desde cookie tv_admin_mock.

'use client';

import { clearAccessToken } from '@shared/auth';
import { create } from 'zustand';
import {
  ADMIN_MOCK_COOKIE,
  ADMIN_SESSION_COOKIE,
  decodeAdminMockCookie,
  encodeAdminMockCookie,
} from './cookie';
import type { AdminUser } from './types';

// Las cookies del backoffice se scopean a la raíz (`/`) para que el navegador
// las envíe en cualquier ruta `/es/*` (y en el redirect de compat `/admin/*`).
// El middleware lee estas cookies para decidir auth, así que DEBEN llegar en
// todas las rutas, no solo bajo un prefijo concreto.
const COOKIE_PATH = '/';

type AdminSessionState = {
  user: AdminUser | null;
  twoFactorVerified: boolean;
  isHydrated: boolean;
  hydrate(): void;
  login(user: AdminUser, twoFactorVerified: boolean, persistAs?: 'mock' | 'session'): void;
  setTwoFactorVerified(verified: boolean): void;
  logout(): void;
};

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const m = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return m ? m.split('=').slice(1).join('=') : undefined;
}

function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === 'undefined') return;
  const path = COOKIE_PATH;
  // Secure flag cuando HTTPS · evita downgrade en staging/prod (R025 EJ-17 audit P1).
  const secure =
    typeof location !== 'undefined' && location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${name}=${value}; path=${path}; max-age=${maxAgeSeconds}; samesite=lax${secure}`;
}

function clearCookie(name: string) {
  if (typeof document === 'undefined') return;
  const path = COOKIE_PATH;
  const secure =
    typeof location !== 'undefined' && location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${name}=; path=${path}; max-age=0; samesite=lax${secure}`;
}

export const useAdminSessionStore = create<AdminSessionState>((set, get) => ({
  user: null,
  twoFactorVerified: false,
  isHydrated: false,
  hydrate() {
    if (get().isHydrated) return;
    const raw = readCookie(ADMIN_SESSION_COOKIE) ?? readCookie(ADMIN_MOCK_COOKIE);
    const payload = decodeAdminMockCookie(raw);
    if (payload) {
      set({
        user: payload.user,
        twoFactorVerified: payload.twoFactorVerified,
        isHydrated: true,
      });
    } else {
      set({ isHydrated: true });
    }
  },
  login(user, twoFactorVerified, persistAs = 'mock') {
    const payload = {
      user: { ...user, twoFactorVerified },
      twoFactorVerified,
      setAt: new Date().toISOString(),
    };
    if (persistAs === 'session') {
      clearCookie(ADMIN_MOCK_COOKIE);
      writeCookie(ADMIN_SESSION_COOKIE, encodeAdminMockCookie(payload), 60 * 60 * 8); // 8h
    } else {
      clearCookie(ADMIN_SESSION_COOKIE);
      writeCookie(ADMIN_MOCK_COOKIE, encodeAdminMockCookie(payload), 60 * 60 * 8); // 8h
    }
    set({ user: payload.user, twoFactorVerified });
  },
  setTwoFactorVerified(verified) {
    const { user } = get();
    if (!user) return;
    const payload = {
      user: { ...user, twoFactorVerified: verified },
      twoFactorVerified: verified,
      setAt: new Date().toISOString(),
    };
    writeCookie(ADMIN_MOCK_COOKIE, encodeAdminMockCookie(payload), 60 * 60 * 8);
    set({ twoFactorVerified: verified });
  },
  logout() {
    clearAccessToken();
    clearCookie(ADMIN_MOCK_COOKIE);
    clearCookie(ADMIN_SESSION_COOKIE);
    // TV-758: tv_admin_sid es HttpOnly → solo el servidor puede expirarlo.
    // La llamada es fire-and-forget: si falla la red, la cookie caducará sola (8h).
    fetch('/api/admin/session', {
      method: 'DELETE',
      credentials: 'include',
    }).catch(() => undefined);
    set({ user: null, twoFactorVerified: false });
  },
}));
