'use client';

import { useEffect, useState } from 'react';

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { reportClientError } from '@/shared/observability';
import { Button, Card, CardDescription, CardTitle, Text } from '@/shared/ui';

interface SegmentErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function SegmentError({ error, reset }: SegmentErrorProps) {
  const [digest, setDigest] = useState(error.digest);

  useEffect(() => {
    const report = reportClientError({ error, scope: 'segment', app: 'web' });
    if (report?.digest && !digest) {
      setDigest(report.digest);
    }
  }, [error, digest]);

  return (
    <main className="flex min-h-[60vh] w-full flex-col items-center justify-center px-4 py-10">
      <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/30">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="h-6 w-6"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        <CardTitle>Estamos reparando esta sección</CardTitle>
        <CardDescription className="mt-3">
          Hemos detectado un problema en esta parte de la aplicación. Nuestro equipo técnico ya ha
          sido notificado automáticamente y estamos trabajando para solucionarlo. También puedes
          comprobar el estado de nuestros sistemas en{' '}
          <a
            href="https://status.trainingview.es"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-500 hover:underline dark:text-brand-400"
          >
            status.trainingview.es
          </a>
          .
        </CardDescription>

        <div className="mt-4 text-left">
          <Text size="xs" tone="faint" family="mono" className="break-all">
            {process.env.NODE_ENV === 'production' ? '' : `${error.message} · `}
            {digest ? `Ref: ${digest}` : 'Ref: no disponible'}
          </Text>
          {process.env.NODE_ENV !== 'production' && (
            <pre className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap text-3xs font-mono text-red-500">
              {error.stack}
            </pre>
          )}
        </div>

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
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
    </main>
  );
}
