'use client';

// Global error boundary. pp/error.tsx NO captura los fallos del propio root
// layout (providers, fuentes, i18n): cuando revienta ahí, React desmonta el
// árbol entero y Next cae en su pantalla por defecto — sin log, sin evento,
// sin rastro. Ese es justo el caso que dejaba la app muda en producción.
//
// Este boundary reemplaza al root layout, así que declara su propio <html> y
// <body> y no puede apoyarse en Providers/i18n. Markup mínimo, tokens del tema.

import * as Sentry from '@sentry/nextjs';
import { useEffect, useState } from 'react';

import { reportClientError } from '@/shared/observability';

import './globals.css';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const [digest, setDigest] = useState(error.digest);

  useEffect(() => {
    Sentry.captureException(error);
    const report = reportClientError({ error, scope: 'global', app: 'web' });
    if (report?.digest && !digest) {
      setDigest(report.digest);
    }
  }, [error, digest]);

  return (
    <html lang="es">
      <body className="bg-[color:var(--color-bg)] text-[color:var(--color-text)]">
        <main className="flex min-h-screen items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-[var(--radius-xl)] bg-[color:var(--color-surface)] p-6">
            <h1 className="text-lg font-semibold">Algo no fue bien</h1>
            <p className="mt-2 text-sm text-[color:var(--color-text-muted)]">
              Se ha producido un error inesperado. Lo hemos registrado con la referencia de abajo.
              Recarga la página para volver a intentarlo.
            </p>
            <p className="mt-3 break-all font-mono text-xs text-[color:var(--color-text-faint)]">
              {digest ? `ref: ${digest}` : 'ref: no disponible'}
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-6 rounded-[var(--radius-md)] bg-[color:var(--color-primary)] px-4 py-2 text-sm font-semibold text-[color:var(--color-on-primary)]"
            >
              Reintentar
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
