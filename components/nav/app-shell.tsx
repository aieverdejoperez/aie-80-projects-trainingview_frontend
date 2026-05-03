'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { AvatarMenu } from '@/components/nav/avatar-menu';
import { CmdK } from '@/components/nav/cmdk';
import { Header } from '@/components/nav/header';
import { NotifPanel } from '@/components/nav/notif-panel';
import { Sidebar } from '@/components/nav/sidebar';
import { buildCrumb } from '@/lib/nav/config';

// CMP-R06-NAV-AppShell — orchestrates Sidebar + Header + overlays. Only in protected routes.

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { crumb, title } = buildCrumb(pathname);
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

  return (
    <div className="flex h-screen overflow-hidden" data-component-id="CMP-R06-NAV-AppShell">
      <Sidebar onOpenAvMenu={setAvAnchor} />

      <main id="main" className="flex min-w-0 flex-1 flex-col">
        <Header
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
      <AvatarMenu anchor={avAnchor} onClose={() => setAvAnchor(null)} />
    </div>
  );
}
