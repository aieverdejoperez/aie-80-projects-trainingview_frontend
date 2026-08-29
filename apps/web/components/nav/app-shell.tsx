'use client';

import { AvisoDeRespaldo } from '@/components/dev/aviso-de-respaldo';
import { AvatarMenu } from '@/components/nav/avatar-menu';
import { CmdK } from '@/components/nav/cmdk';
import { NotifPanel } from '@/components/nav/notif-panel';
import { TopNav } from '@/components/nav/top-nav';
import { useMeProfileQuery } from '@/features/account/api/queries';
import { useAuthMeQuery } from '@/features/auth/api/queries';
import { OnboardingQuickStart } from '@/features/onboarding/components/onboarding-quickstart';
import { SikuGlobalWidget } from '@/features/siku/components/siku-global-widget';
import { refreshSession } from '@/lib/auth/refresh-session';
import { getAccessTokenExpiresAt } from '@/lib/auth/session';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';

// CMP-R007-NAV-AppShell — orquesta TopNav (barra superior + sub-nav) + overlays.
// Solo en rutas protegidas. Rediseño Figma R007: fuera el Sidebar izquierdo.

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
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
    <div
      className="flex h-[100dvh] flex-col overflow-hidden"
      data-component-id="CMP-R007-NAV-AppShell"
    >
      <TopNav
        authUser={authUser ?? null}
        profile={profile ?? null}
        onOpenSearch={() => setCmdkOpen(true)}
        onOpenNotif={() => setNotifOpen(true)}
        onOpenAvMenu={setAvAnchor}
      />

      {/* El lienzo de la app es GRIS (`--color-bg`), no blanco: es lo que separa unas
          "ventanas" de otras (Figma 18308:12948). Con `--color-surface` aquí, las tarjetas
          blancas de cada pantalla quedaban blanco sobre blanco y no se distinguían. */}
      <main id="main" className="min-w-0 flex-1 overflow-y-auto bg-[color:var(--color-bg)]">
        <div className="px-4 py-5 lg:px-6">{children}</div>
      </main>

      {/* AVISO DE DATOS DE MENTIRA, sólo en desarrollo. El componente se apaga solo en
			    producción (`NODE_ENV` se compara en tiempo de compilación). Existe porque el
			    `console.warn` que ya había no evitó que cinco pantallas de social sirvieran el
			    fixture durante quién sabe cuánto: nadie mira la consola cuando la pantalla se
			    ve bien. */}
      <AvisoDeRespaldo />
      <CmdK open={cmdkOpen} onClose={() => setCmdkOpen(false)} />
      <NotifPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
      <AvatarMenu
        authUser={authUser ?? null}
        profile={profile ?? null}
        anchor={avAnchor}
        onClose={() => setAvAnchor(null)}
      />
      <SikuGlobalWidget />
      <OnboardingQuickStart />
    </div>
  );
}
