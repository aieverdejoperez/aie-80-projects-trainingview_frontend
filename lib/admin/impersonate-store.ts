'use client';

import { create } from 'zustand';

// Impersonate store · client-side state.
// Cookie tv_admin_impersonate replica server-side scoped token (lo gestiona backend en prod).
// Detalle: ADR admin-003.

const IMPERSONATE_COOKIE = 'tv_admin_impersonate';

export interface ImpersonateTarget {
  id: string;
  email: string;
  name: string;
  role: string;
}

type EndReason = 'manual' | 'expired' | 'logout';

interface ImpersonateState {
  active: boolean;
  target: ImpersonateTarget | null;
  scopedToken: string | null;
  expiresAt: number | null; // epoch ms
  reason: string | null;
  hydrate(): void;
  start(target: ImpersonateTarget, scopedToken: string, expiresAtIso: string, reason: string): void;
  end(why: EndReason): void;
  remainingSeconds(): number;
}

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const m = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return m ? m.split('=').slice(1).join('=') : undefined;
}

function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === 'undefined') return;
  // Secure flag cuando HTTPS · evita downgrade en staging/prod (R025 EJ-17 audit P1).
  const secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${name}=${value}; path=/admin; max-age=${maxAgeSeconds}; samesite=lax${secure}`;
}

function clearCookie(name: string) {
  if (typeof document === 'undefined') return;
  const secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${name}=; path=/admin; max-age=0; samesite=lax${secure}`;
}

export const useImpersonateStore = create<ImpersonateState>((set, get) => ({
  active: false,
  target: null,
  scopedToken: null,
  expiresAt: null,
  reason: null,

  hydrate() {
    const raw = readCookie(IMPERSONATE_COOKIE);
    if (!raw) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(raw)) as {
        target: ImpersonateTarget;
        scopedToken: string;
        expiresAt: number;
        reason: string;
      };
      if (parsed.expiresAt > Date.now()) {
        set({
          active: true,
          target: parsed.target,
          scopedToken: parsed.scopedToken,
          expiresAt: parsed.expiresAt,
          reason: parsed.reason,
        });
      } else {
        clearCookie(IMPERSONATE_COOKIE);
      }
    } catch {
      clearCookie(IMPERSONATE_COOKIE);
    }
  },

  start(target, scopedToken, expiresAtIso, reason) {
    const expiresAt = new Date(expiresAtIso).getTime();
    const payload = encodeURIComponent(
      JSON.stringify({ target, scopedToken, expiresAt, reason }),
    );
    const ttlSeconds = Math.max(60, Math.floor((expiresAt - Date.now()) / 1000));
    writeCookie(IMPERSONATE_COOKIE, payload, ttlSeconds);
    set({ active: true, target, scopedToken, expiresAt, reason });
  },

  end(why) {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.info('[impersonate] end', why);
    }
    clearCookie(IMPERSONATE_COOKIE);
    set({ active: false, target: null, scopedToken: null, expiresAt: null, reason: null });
  },

  remainingSeconds() {
    const exp = get().expiresAt;
    if (!exp) return 0;
    return Math.max(0, Math.floor((exp - Date.now()) / 1000));
  },
}));
