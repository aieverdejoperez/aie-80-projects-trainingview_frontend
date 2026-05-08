'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { AvatarMenu } from '@/components/nav/avatar-menu';
import { CmdK } from '@/components/nav/cmdk';
import { Header } from '@/components/nav/header';
import { NotifPanel } from '@/components/nav/notif-panel';
import { Sidebar } from '@/components/nav/sidebar';
import { useAuthMeQuery } from '@/lib/api/queries/auth-me.query';
import { useMeProfileQuery } from '@/lib/api/queries/me-profile.query';
import { refreshSession } from '@/lib/auth/refresh-session';
import { getAccessTokenExpiresAt } from '@/lib/auth/session';
import { buildCrumb } from '@/lib/nav/config';

// CMP-R06-NAV-AppShell — orchestrates Sidebar + Header + overlays. Only in protected routes.

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { crumb, title } = buildCrumb(pathname);
  const { data: authUser } = useAuthMeQuery();
  const { data: profile } = useMeProfileQuery();
  const [accessTokenExpiresAt, setAccessTokenExpiresAt] = useState<string | null>(() =>
    getAccessTokenExpiresAt(),
  );
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avAnchor, setAvAnchor] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setCmdkOpen(false);
    setNotifOpen(false);
    setAvAnchor(null);
  }, [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdkOpen((o) => !o);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    function syncAccessTokenExpiry() {
      setAccessTokenExpiresAt(getAccessTokenExpiresAt());
    }

    syncAccessTokenExpiry();
    window.addEventListener('tv-auth-session-updated', syncAccessTokenExpiry);
    return () => window.removeEventListener('tv-auth-session-updated', syncAccessTokenExpiry);
  }, []);

  useEffect(() => {
    if (!accessTokenExpiresAt) return;

    const expiresAtMs = new Date(accessTokenExpiresAt).getTime();
    if (Number.isNaN(expiresAtMs)) return;

    // Refresh a little before expiry to avoid showing a wall of 401s to the UI.
    const refreshLeadMs = 60_000;
    const delayMs = Math.max(0, expiresAtMs - Date.now() - refreshLeadMs);
    const timer = window.setTimeout(() => {
      void refreshSession();
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [accessTokenExpiresAt]);

  return (
    <div className="flex h-screen overflow-hidden" data-component-id="CMP-R06-NAV-AppShell">
      <Sidebar authUser={authUser ?? null} profile={profile ?? null} onOpenAvMenu={setAvAnchor} />

      <main id="main" className="flex min-w-0 flex-1 flex-col">
        <Header
          authUser={authUser ?? null}
          profile={profile ?? null}
          crumb={crumb}
          title={title}
          onOpenSearch={() => setCmdkOpen(true)}
          onOpenNotif={() => setNotifOpen(true)}
          onOpenAvMenu={setAvAnchor}
        />
        <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>
      </main>

      <CmdK open={cmdkOpen} onClose={() => setCmdkOpen(false)} />
      <NotifPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
      <AvatarMenu
        authUser={authUser ?? null}
        profile={profile ?? null}
        anchor={avAnchor}
        onClose={() => setAvAnchor(null)}
      />
    </div>
  );
}
