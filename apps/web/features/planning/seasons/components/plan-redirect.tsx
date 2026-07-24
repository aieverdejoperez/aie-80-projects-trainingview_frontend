'use client';

import { ROUTES } from '@/lib/routes/gen';
import { Spinner } from '@/shared/ui';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useActiveSeason, useOwnedSeasons, useSeasonsHydrated } from '../season-store';
import { usePlanningCreatorStore } from '../store';
import { SeasonEmptyState } from './season-empty-state';

export function PlanRedirect() {
  const router = useRouter();
  const pathname = usePathname();
  const activeSeason = useActiveSeason();
  const hydrated = useSeasonsHydrated();
  const seasons = useOwnedSeasons();
  const seasonSlug = buildSeasonSlug(activeSeason);
  const activePlanningId = usePlanningCreatorStore((s) => s.active?.id);
  const redirectedDestination = useRef<string | null>(null);

  useEffect(() => {
    if (!seasonSlug || !activePlanningId) return;

    const search = window.location.search ?? '';
    const locale = pathname?.split('/').filter(Boolean)[0];

    const base = withSeasonSlug(ROUTES.app.season.bySeason.plan.byId(), seasonSlug);
    const target = base.replace('[planId]', activePlanningId);

    const localizedTarget = locale && /^[a-z]{2}$/i.test(locale) ? '/' + locale + target : target;
    const destination = localizedTarget + search;
    if (redirectedDestination.current === destination) return;
    redirectedDestination.current = destination;
    router.replace(destination);
  }, [pathname, router, seasonSlug, activePlanningId]);

  if (hydrated && seasons.length === 0) return <SeasonEmptyState />;

  return (
    <div
      className="flex min-h-[60vh] items-center justify-center"
      role="status"
      aria-label="Redirigiendo a la planificación activa"
    >
      <Spinner size="lg" />
    </div>
  );
}
