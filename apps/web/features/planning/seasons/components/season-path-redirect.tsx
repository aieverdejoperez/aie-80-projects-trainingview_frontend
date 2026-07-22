'use client';

// Puente de compatibilidad de la sección season: las URLs antiguas SIN slug
// (/season, /season/calendar, …) redirigen a la equivalente de la temporada
// ACTIVA (/season/<seasonSlug>/…). La activa vive en el store client
// (localStorage), por eso el redirect es client-side (no puede resolverse en
// middleware/server). Preserva el query string del deep-link.

import { Spinner } from '@/shared/ui';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useActiveSeason } from '../season-store';

export function SeasonPathRedirect({ to }: { to: string }) {
  const router = useRouter();
  const pathname = usePathname();
  // El bridge usa el cache local sin esperar auth/me. El layout con slug valida la
  // temporada al completar la hidratación; esperar aquí deja la URL legacy bloqueada.
  const activeSeason = useActiveSeason();
  const seasonSlug = buildSeasonSlug(activeSeason);
  const redirectedDestination = useRef<string | null>(null);

  useEffect(() => {
    if (!activeSeason.id) return;

    const search = window.location.search ?? '';
    const locale = pathname?.split('/').filter(Boolean)[0];
    const target = withSeasonSlug(to, seasonSlug);
    const localizedTarget = locale && /^[a-z]{2}$/i.test(locale) ? `/${locale}${target}` : target;
    const destination = localizedTarget + search;
    if (redirectedDestination.current === destination) return;
    redirectedDestination.current = destination;
    router.replace(destination);
  }, [activeSeason.id, pathname, router, seasonSlug, to]);

  return (
    <div
      className="flex min-h-[60vh] items-center justify-center"
      role="status"
      aria-label="Redirigiendo a la temporada activa"
    >
      <Spinner size="lg" />
    </div>
  );
}
