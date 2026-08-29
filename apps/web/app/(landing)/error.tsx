'use client';

// Root-level error boundary. Next.js lo monta cuando un segmento hijo lanza al
// renderizar o cuando revienta una server action. El rastro lo deja
// `reportClientError()`: consola (también en producción), evento
// `app.error.boundary` y `POST /api/client-error` → logs del servidor.

import { useEffect, useState } from 'react';

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { reportClientError } from '@/shared/observability';
import { Button, Card, CardDescription, CardTitle, Text } from '@/shared/ui';

interface LandingErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function LandingError({ error, reset }: LandingErrorProps) {
  const [digest, setDigest] = useState(error.digest);

  useEffect(() => {
    const report = reportClientError({ error, scope: 'segment', app: 'web' });
    if (report?.digest && !digest) {
      setDigest(report.digest);
    }
  }, [error, digest]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-20">
      <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
        <CardTitle>Algo no fue bien</CardTitle>
        <CardDescription>
          Se ha producido un error inesperado. Lo hemos registrado con la referencia de abajo.
          Intenta de nuevo o recarga la página.
        </CardDescription>
        <Text size="xs" tone="faint" family="mono" className="mt-3 break-all">
          {process.env.NODE_ENV === 'production' ? '' : `${error.message} · `}
          {digest ? `ref: ${digest}` : 'ref: no disponible'}
        </Text>
        {process.env.NODE_ENV !== 'production' && (
          <pre className="mt-3 text-3xs font-mono text-red-500 max-h-40 overflow-auto whitespace-pre-wrap">
            {error.stack}
          </pre>
        )}
        <div className="mt-6 flex gap-2">
          <Button variant="primary" eventId="nav.cmd.open" onClick={reset}>
            Reintentar
          </Button>
          <Button
            variant="secondary"
            eventId="nav.sidebar.item.click"
            eventProps={{ target: ROUTES.app.home() }}
            asChild
          >
            <Link href={ROUTES.app.home()}>Volver al inicio</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
