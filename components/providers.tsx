'use client';

import { LocaleProvider } from '@/lib/i18n/provider';
import { installZodSpanishErrors } from '@/lib/i18n/zod-error-map';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';

// Mensajes de validación Zod en español, activados antes del primer render de
// cualquier formulario. Global a la instancia de Zod (useTypedForm + contracts).
installZodSpanishErrors();

// Devtools fuera del chunk inicial; en prod el import nunca se evalúa.
const ReactQueryDevtools =
  process.env.NODE_ENV === 'development'
    ? dynamic(() => import('@tanstack/react-query-devtools').then((m) => m.ReactQueryDevtools), {
        ssr: false,
      })
    : () => null;

const MOCK_ENABLED = process.env.NEXT_PUBLIC_MOCK_API === 'true';

function MswBootSplash() {
  // Fallback minimalista mientras el worker arranca. Sin assets, sin layout
  // shift visible. Usa tokens semánticos para respetar tema activo.
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: 'var(--color-bg, #fff)',
        color: 'var(--color-text-muted, #6b7280)',
        font: '13px/1.4 system-ui, sans-serif',
      }}
    >
      Cargando…
    </div>
  );
}

export function Providers({
  children,
  initialLocale,
}: { children: ReactNode; initialLocale?: string }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
            // En dev, fail-fast: si MSW no captura un endpoint, no esperar 3
            // reintentos × backoff exponencial (~5s extra). Hace que los
            // 404 sean inmediatos y visibles en consola para debug.
            retry: process.env.NODE_ENV === 'development' ? 0 : 3,
          },
          mutations: {
            retry: process.env.NODE_ENV === 'development' ? 0 : 1,
          },
        },
      }),
  );

  const [mswReady, setMswReady] = useState(!MOCK_ENABLED);
  const pathname = usePathname();

  useEffect(() => {
    if (!MOCK_ENABLED) return;
    let cancelled = false;
    void (async () => {
      const { getWorker, ensureAdminHandlers } = await import('@/lib/api/mocks/browser');
      if (cancelled) return;
      await getWorker().start({ onUnhandledRequest: 'bypass', quiet: true });
      if (cancelled) return;
      if (pathname?.startsWith('/admin')) {
        await ensureAdminHandlers();
      }
      setMswReady(true);
    })();
    return () => {
      cancelled = true;
    };
    // Sólo arranque inicial; la inyección admin se gestiona en el siguiente effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!MOCK_ENABLED || !mswReady) return;
    if (!pathname?.startsWith('/admin')) return;
    let cancelled = false;
    void (async () => {
      const { ensureAdminHandlers } = await import('@/lib/api/mocks/browser');
      if (!cancelled) await ensureAdminHandlers();
    })();
    return () => {
      cancelled = true;
    };
  }, [mswReady, pathname]);

  if (!mswReady) return <MswBootSplash />;

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider initial={initialLocale}>{children}</LocaleProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
