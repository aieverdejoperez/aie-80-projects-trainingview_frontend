import { AppShell } from '@/components/nav/app-shell';
import { PwaInstallPrompt } from '@/components/pwa-install-prompt';
import type { ReactNode } from 'react';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      {children}
      <PwaInstallPrompt />
    </AppShell>
  );
}
