'use client';

import { LocaleProvider } from '@/lib/i18n/provider';
import { installZodSpanishErrors } from '@/lib/i18n/zod-error-map';
import { installGlobalErrorReporting, reportQueryFailure } from '@/shared/observability';
import { Skeleton } from '@/shared/ui';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HTTPError } from 'ky';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';

import { SignalRToastProvider } from './signalr-toast-provider';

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

// El mock se activa SOLO por el flag explícito NEXT_PUBLIC_MOCK_API.
// ⚠️ Seguridad (revierte H-3): NO gatear por NODE_ENV. El beta/staging corre un
// build de PRODUCCIÓN con NEXT_PUBLIC_MOCK_API=true (mock-first, sin backend real
// para casi todo); gatear por `NODE_ENV !== 'production'` apaga el MSW en staging y
// rompe el login mock. La disciplina anti-mock-en-prod es de CONFIG: el PROD real
// debe desplegarse con NEXT_PUBLIC_MOCK_API=false (no un gate de código).
const MOCK_ENABLED = process.env.NEXT_PUBLIC_MOCK_API === 'true';
const PROXY_TRANSPORT = process.env.NEXT_PUBLIC_API_TRANSPORT === 'proxy';
// Con transporte proxy, MSW corre en Node dentro de Next. No se registra un
// Service Worker en el navegador: /bff reenvía endpoints reales y MSW Node
// responde solo a los handlers mock que no se hayan excluido por módulo.
const BROWSER_MSW_ENABLED = MOCK_ENABLED && !PROXY_TRANSPORT;
const MSW_CLEANUP_RELOAD_KEY = 'tv:msw-cleanup:v1';

const SPLASH_KEYS = ['a', 'b', 'c', 'd', 'e', 'f'];

function MswBootSplash() {
  // Solo dev/mock: mientras arranca el worker MSW (en prod, mswReady=true de
  // inicio y esto nunca se monta). Skeleton neutro del shell — NO un "Cargando…"
  // barato — para mantener el lenguaje visual de carga sin layout shift.
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-6 py-8"
    >
      <span className="sr-only">Cargando contenido</span>
      <Skeleton className="h-8 w-48 max-w-full" />
      <Skeleton className="h-4 w-72 max-w-full" />
      <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SPLASH_KEYS.map((k) => (
          <Skeleton key={k} className="h-32 w-full" />
        ))}
      </div>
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
        // Un fallo de query o de mutación deja rastro en el log del servidor. La
        // pantalla sigue gestionando su propio estado de error (un 500 no la tumba,
        // §3 del CLAUDE.md): esto NO cambia lo que ve el usuario, solo garantiza que
        // lo que ve como "no se ha podido cargar" también existe escrito en algún
        // sitio. Se engancha en la caché y no en cada hook para que valga para las
        // ~350 queries del repo sin tocar ninguna.
        queryCache: new QueryCache({
          onError: (error, query) => reportQueryFailure(error, query.queryKey, 'query'),
        }),
        mutationCache: new MutationCache({
          onError: (error, _vars, _ctx, mutation) =>
            reportQueryFailure(error, mutation.options.mutationKey, 'mutation'),
        }),
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
            // En dev, fail-fast: si MSW no captura un endpoint, no esperar
            // reintentos × backoff exponencial (~5s extra). Hace que los 404 sean
            // inmediatos y visibles en consola para debug.
            // En prod: NO reintentar 4xx — son deterministas (400 profile_not_found,
            // 401, 404 endpoint inexistente): reintentarlos ×3 solo triplica el ruido
            // en consola y la carga. Sí reintentar transitorios (5xx / error de red).
            retry: (failureCount, error) => {
              if (process.env.NODE_ENV === 'development') return false;
              if (error instanceof HTTPError && error.response.status < 500) return false;
              return failureCount < 3;
            },
          },
          mutations: {
            retry: process.env.NODE_ENV === 'development' ? 0 : 1,
          },
        },
      }),
  );

  const [mswReady, setMswReady] = useState(!BROWSER_MSW_ENABLED && !PROXY_TRANSPORT);
  const pathname = usePathname();

  // Excepciones no capturadas y promesas rechazadas sin `catch`: los dos canales
  // que no pasan por ningún error boundary. `installGlobalErrorReporting` es
  // idempotente, así que el doble montaje de StrictMode no duplica reportes.
  useEffect(() => {
    installGlobalErrorReporting();
  }, []);

  useEffect(() => {
    if (!BROWSER_MSW_ENABLED) {
      if (!PROXY_TRANSPORT) return;
      let cancelled = false;
      void (async () => {
        if (!('serviceWorker' in navigator)) {
          setMswReady(true);
          return;
        }
        const registrations = await navigator.serviceWorker.getRegistrations();
        const mswRegistrations = registrations.filter((registration) =>
          [registration.active, registration.waiting, registration.installing].some((worker) =>
            worker?.scriptURL.includes('/mockServiceWorker.js'),
          ),
        );
        const controlledByMsw =
          navigator.serviceWorker.controller?.scriptURL.includes('/mockServiceWorker.js') ?? false;
        await Promise.all(mswRegistrations.map((registration) => registration.unregister()));
        if (cancelled) return;
        if (controlledByMsw && mswRegistrations.length > 0) {
          if (!sessionStorage.getItem(MSW_CLEANUP_RELOAD_KEY)) {
            sessionStorage.setItem(MSW_CLEANUP_RELOAD_KEY, '1');
            window.location.reload();
            return;
          }
        } else {
          sessionStorage.removeItem(MSW_CLEANUP_RELOAD_KEY);
        }
        setMswReady(true);
      })().catch(() => setMswReady(true));
      return () => {
        cancelled = true;
      };
    }
    let cancelled = false;
    void (async () => {
      const { ensureWorkerReady, ensureAdminHandlers } = await import('@/lib/api/mocks/browser');
      if (cancelled) return;
      // Mismo gate que usa lib/api/client.ts en cada petición: una sola ruta de
      // handshake, para que el arranque inicial y la reanudación tras la muerte
      // del Service Worker no compitan entre sí.
      await ensureWorkerReady();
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
    if (!BROWSER_MSW_ENABLED || !mswReady) return;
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
      {/* Las devtools van a la esquina IZQUIERDA. Por defecto salen abajo a la derecha,
          justo encima de la burbuja de SIKU (medido: devtools en 1380,1040 y SIKU en
          1370,1030 — 48×48 contra 49×49, solapadas casi por completo). Tapaban un control
          real del producto con un botón que sólo existe en desarrollo. */}
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
      <SignalRToastProvider />
    </QueryClientProvider>
  );
}
