'use client';

import { useImpersonateStore } from '@/lib/admin/impersonate-store';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { refreshSession } from '@/lib/auth/refresh-session';
import { getAccessToken } from '@/lib/auth/session';
import { applyTheme, getThemeById } from '@shared/theme';
import { type ReactNode, useEffect, useState } from 'react';
import { AdminImpersonateBanner } from './admin-impersonate-banner';
import { AdminSidebarNav } from './admin-sidebar-nav';
import { AdminTopHeader } from './admin-top-header';

// CMP-R025-NAV-AdminShell — orquesta Sidebar + TopHeader + main content.
// Aplica theme `data-executive` en mount. Hidrata session + permission stores.
// Detalle ADRs: admin-001/002/003 + R025_BACKOFFICE_SPEC.md §6 UI/UX.

interface AdminShellProps {
  children: ReactNode;
  pageTitle?: string;
  crumb?: string;
}

export function AdminShell({ children, pageTitle, crumb }: AdminShellProps) {
  const hydrate = useAdminSessionStore((s) => s.hydrate);
  const user = useAdminSessionStore((s) => s.user);
  const isHydrated = useAdminSessionStore((s) => s.isHydrated);
  const setRole = useAdminPermissionStore((s) => s.setRole);
  const hydrateImpersonate = useImpersonateStore((s) => s.hydrate);
  const [isAuthReady, setIsAuthReady] = useState(false);

  // Aplicar theme admin (data-executive) al montar el shell.
  useEffect(() => {
    const theme = getThemeById('data-executive');
    if (theme) applyTheme(theme);
  }, []);

  // Hidratar sesión + impersonate desde cookies.
  useEffect(() => {
    hydrate();
    hydrateImpersonate();
  }, [hydrate, hydrateImpersonate]);

  // Sincronizar rol con permission store cuando llega user.
  useEffect(() => {
    setRole(user?.role ?? null);
  }, [user, setRole]);

  // Rehidratar access token desde la cookie de refresh antes de pintar el shell.
  useEffect(() => {
    if (!isHydrated) return;

    let cancelled = false;

    async function bootstrapAuth() {
      if (!user) {
        if (!cancelled) setIsAuthReady(true);
        return;
      }

      if (getAccessToken()) {
        if (!cancelled) setIsAuthReady(true);
        return;
      }

      await refreshSession().catch(() => false);
      if (!cancelled) setIsAuthReady(true);
    }

    setIsAuthReady(false);
    void bootstrapAuth();

    return () => {
      cancelled = true;
    };
  }, [isHydrated, user]);

  // Loading state mientras hidrata (evita flash de contenido).
  if (!isHydrated || !isAuthReady) {
    return (
      <div
        className="flex h-screen items-center justify-center bg-[color:var(--color-bg)]"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[color:var(--color-primary)] border-t-transparent" />
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
            Cargando backoffice…
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-screen min-w-[1280px] overflow-hidden bg-[color:var(--color-bg)]"
      data-component-id="CMP-R025-NAV-AdminShell"
      data-page-id={pageTitle ? `PAGE-R025-${slug(pageTitle)}` : undefined}
    >
      <AdminSidebarNav />
      <main id="main" className="flex min-w-0 flex-1 flex-col">
        <AdminImpersonateBanner />
        <AdminTopHeader pageTitle={pageTitle} crumb={crumb} />
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </main>
    </div>
  );
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
