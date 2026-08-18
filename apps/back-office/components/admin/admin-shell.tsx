'use client';

import { useImpersonateStore } from '@/lib/admin/impersonate-store';
import { ADMIN_NAV } from '@/lib/admin/nav-config';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { getAccessToken, refreshSession } from '@shared/auth';
import { AutoSkeleton } from '@shared/ui';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { AdminImpersonateBanner } from './admin-impersonate-banner';
import { AdminSidebarNav } from './admin-sidebar-nav';
import { AdminTopHeader } from './admin-top-header';

// CMP-R025-NAV-AdminShell — orquesta Sidebar + TopHeader + main content.
// Usa los tokens canónicos (lima) del theme.css global; NO aplica tema navy.
// Hidrata session + permission stores. pageTitle se DERIVA de la ruta
// activa (nav-config) cuando no se pasa por prop, para que las páginas no
// tengan que declararlo. Detalle ADRs: admin-001/002/003 + R025_BACKOFFICE_SPEC.md §6.

interface AdminShellProps {
  children: ReactNode;
  pageTitle?: string;
}

export function AdminShell({ children, pageTitle }: AdminShellProps) {
  const hydrate = useAdminSessionStore((s) => s.hydrate);
  const user = useAdminSessionStore((s) => s.user);
  const isHydrated = useAdminSessionStore((s) => s.isHydrated);
  const setRole = useAdminPermissionStore((s) => s.setRole);
  const hydrateImpersonate = useImpersonateStore((s) => s.hydrate);
  const pathname = usePathname();
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  // Derivar título del item de nav activo si no se pasa por prop.
  const resolvedTitle = useMemo(
    () => pageTitle ?? deriveTitleFromPath(pathname),
    [pageTitle, pathname],
  );

  // Hidratar sesión + impersonate desde cookies.
  useEffect(() => {
    hydrate();
    hydrateImpersonate();
  }, [hydrate, hydrateImpersonate]);

  // Rehidratar el access token del back-office tras hard refresh. El token vive
  // solo en memoria, así que sin este bootstrap el panel pierde auth aunque
  // la cookie HttpOnly siga viva.
  useEffect(() => {
    let cancelled = false;

    async function bootstrapSession() {
      try {
        if (!getAccessToken()) {
          await refreshSession();
        }
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
      }
    }

    void bootstrapSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // Sincronizar rol con permission store cuando llega user.
  useEffect(() => {
    setRole(user?.role ?? null);
  }, [user, setRole]);

  // Redirigir a login si perdemos la sesión en cliente
  useEffect(() => {
    if (isHydrated && !isBootstrapping) {
      if (!user) {
        const loginUrl = new URL(ADMIN_ROUTES.login(), window.location.origin);
        loginUrl.searchParams.set('reason', 'session_expired');
        loginUrl.searchParams.set('continue', pathname);
        window.location.href = loginUrl.pathname + loginUrl.search;
      }
    }
  }, [isHydrated, isBootstrapping, user, pathname]);

  // Loading state mientras hidrata (evita flash de contenido).
  if (!isHydrated || isBootstrapping || !user) {
    return (
      <div
        className="flex h-screen w-full items-center justify-center bg-[color:var(--color-bg)] p-6"
        role="status"
      >
        <AutoSkeleton variant="card" lines={5} className="w-full max-w-xl" />
      </div>
    );
  }

  return (
    <div
      className="flex h-screen min-w-[1280px] overflow-hidden bg-[color:var(--color-bg)]"
      data-component-id="CMP-R025-NAV-AdminShell"
      data-page-id={resolvedTitle ? `PAGE-R025-${slug(resolvedTitle)}` : undefined}
    >
      <AdminSidebarNav />
      <main id="main" className="flex min-w-0 flex-1 flex-col">
        <AdminImpersonateBanner />
        <AdminTopHeader pageTitle={resolvedTitle} />
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </main>
    </div>
  );
}

/** Deriva el título (label del item activo) desde la ruta. */
function deriveTitleFromPath(pathname: string): string | undefined {
  for (const sec of ADMIN_NAV) {
    for (const it of sec.items) {
      if (pathname === it.route || pathname.startsWith(`${it.route}/`)) {
        return it.label;
      }
    }
  }
  return undefined;
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
