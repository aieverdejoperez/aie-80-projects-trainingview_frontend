'use client';

// Puente de compatibilidad: las URLs viejas de la biblioteca bajo la sección
// temporada (/season/library y /season/<slug>/library) redirigen a la ruta
// top-level /library — la biblioteca es TRANSVERSAL, no de una temporada
// (decisión Carles 2026-07-09). Redirect client-side + locale-aware (preserva
// el query string del deep-link). No necesita el store de temporadas.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { AutoSkeleton } from '@/shared/ui';
import { useEffect } from 'react';

export function LibraryRedirect() {
  const router = useLocalizedRouter();

  useEffect(() => {
    const search = window.location.search ?? '';
    // ROUTES sin locale; useLocalizedRouter().replace añade el prefijo de locale.
    router.replace(`${ROUTES.app.library()}${search}`);
  }, [router]);

  return <AutoSkeleton variant="card" className="min-h-[60vh]" />;
}
