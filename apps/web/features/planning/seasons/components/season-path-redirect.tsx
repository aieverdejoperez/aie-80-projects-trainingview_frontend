'use client';

// Puente de compatibilidad de la sección season: las URLs antiguas SIN slug
// (/season, /season/calendar, …) redirigen a la equivalente de la temporada
// ACTIVA (/season/<seasonSlug>/…). La activa vive en el store client
// (localStorage), por eso el redirect es client-side (no puede resolverse en
// middleware/server). Preserva el query string del deep-link.

import { Spinner } from '@/shared/ui';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useActiveSeason } from '../season-store';

export function SeasonPathRedirect({ to }: { to: string }) {
  const router = useRouter();
  const activeSeason = useActiveSeason();

  useEffect(() => {
    const slug = buildSeasonSlug(activeSeason);
    const search = window.location.search ?? '';
    router.replace(`${withSeasonSlug(to, slug)}${search}`);
  }, [router, to, activeSeason]);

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
