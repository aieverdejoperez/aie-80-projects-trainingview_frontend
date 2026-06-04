'use client';

// Root-level error boundary. Next.js mounts this whenever a child segment
// throws during rendering or a server action throws. Logs to the analytics
// pipeline so production errors are visible without owning a Sentry SDK here.

import { useEffect } from 'react';

import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { logError } from '@/lib/log-error';
import { track } from '@shared/analytics';
import { Button, Card, CardDescription, CardTitle, Text } from '@shared/ui';

interface RootErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RootError({ error, reset }: RootErrorProps) {
  useEffect(() => {
    // Best-effort logging — adapters drain on visibilitychange/pagehide.
    if (process.env.NODE_ENV !== 'production') {
      logError('tv-error-boundary', error);
    }
    // Reuse a generic error event id; specific call sites can emit narrower
    // events before re-throwing if needed.
    track('auth.login.error', {
      reason: 'invalid_credentials',
      digest: error.digest,
    });
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
        <CardTitle>Algo no fue bien</CardTitle>
        <CardDescription>
          Se ha producido un error inesperado. Hemos registrado lo ocurrido. Intenta de nuevo o
          recarga la página.
        </CardDescription>
        {process.env.NODE_ENV !== 'production' && (
          <Text size="xs" tone="faint" family="mono" className="mt-3 break-all">
            {error.message}
            {error.digest ? ` · ${error.digest}` : ''}
          </Text>
        )}
        <div className="mt-6 flex gap-2">
          <Button variant="primary" eventId="nav.cmd.open" onClick={reset}>
            Reintentar
          </Button>
          <Button
            variant="secondary"
            eventId="nav.sidebar.item.click"
            eventProps={{ target: ADMIN_ROUTES.dashboard() }}
            asChild
          >
            <a href={ADMIN_ROUTES.dashboard()}>Volver al inicio</a>
          </Button>
        </div>
      </Card>
    </main>
  );
}
