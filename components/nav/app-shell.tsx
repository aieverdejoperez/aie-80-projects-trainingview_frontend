'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuthStore } from '@/lib/auth/store';

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);

  // CMP-R06-NAV-AppShell-logout — Rule 2: Logout → /login.
  function handleLogout() {
    logout();
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen" data-component-id="CMP-R06-NAV-AppShell">
      <aside
        className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-[color:var(--color-border)] bg-white p-3"
        data-component-id="CMP-R06-NAV-Sidebar"
      >
        <div className="flex items-center gap-2.5 px-1 pb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)] text-sm font-bold text-white">
            TV
          </div>
          <div>
            <div className="font-[family-name:var(--font-display)] text-[18px] leading-none text-[color:var(--color-text-strong)]">
              TrainingView
            </div>
            <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
              v0.1.0 · dev
            </div>
          </div>
        </div>

        <nav className="flex-1 pt-4 text-[13px] text-[color:var(--color-text)]">
          <div className="mb-1 rounded-lg bg-[rgb(234,239,253)] px-2.5 py-2 font-semibold text-[color:var(--color-primary)]">
            Inicio
          </div>
          <p className="px-2 pt-4 text-[11px] text-[color:var(--color-text-faint)]">
            Navegación completa llegará en Fase 2.
          </p>
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-auto rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2 text-left text-[13px] font-semibold text-[color:var(--color-text)] transition hover:bg-[color:var(--color-surface-muted)]"
          data-component-id="CMP-R06-NAV-LogoutButton"
        >
          Cerrar sesión
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
