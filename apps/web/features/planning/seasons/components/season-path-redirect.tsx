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
import { usePlanningCreatorStore } from '../store';

export function SeasonPathRedirect({ to }: { to: string }) {
  const router = useRouter();
  const activeId = usePlanningCreatorStore((s) => s.active.id);
  const activeName = usePlanningCreatorStore((s) => s.active.name);

  useEffect(() => {
    const slug = buildSeasonSlug({ id: activeId, name: activeName });
    const search = window.location.search ?? '';
    router.replace(`${withSeasonSlug(to, slug)}${search}`);
  }, [router, to, activeId, activeName]);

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
