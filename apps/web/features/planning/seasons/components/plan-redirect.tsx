'use client';

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { AutoSkeleton } from '@/shared/ui';
import { useEffect, useRef } from 'react';
import { useActivePlanQuery } from '../api/queries';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useActiveSeason, useOwnedSeasons, useSeasonsHydrated } from '../season-store';
import { SeasonEmptyState } from './season-empty-state';

export function PlanRedirect() {
  const router = useLocalizedRouter();
  const activeSeason = useActiveSeason();
  const hydrated = useSeasonsHydrated();
  const seasons = useOwnedSeasons();
  const seasonSlug = buildSeasonSlug(activeSeason);
  // SOLO ids confirmados por el servidor: el árbol persistido del creator puede
  // arrastrar un id seed/rancio y navegar a un plan inexistente (404/400 hasta
  // que un F5 re-hidrataba el store — bug "no entra en la temporada recién creada").
  const activePlanQuery = useActivePlanQuery(activeSeason.id);
  const activePlanningId = activeSeason.active_planning_id ?? activePlanQuery.data?.id ?? null;
  const redirectedDestination = useRef<string | null>(null);

  useEffect(() => {
    if (!seasonSlug || !activePlanningId) return;

    const search = window.location.search ?? '';

    const base = withSeasonSlug(ROUTES.app.season.bySeason.plan.byId(), seasonSlug);
    const target = base.replace('[planId]', activePlanningId);
    // useLocalizedRouter.replace() already adds the locale prefix; passing
    // the route WITHOUT locale avoids the /es/es/... double-prefix 404.
    const destination = target + search;
    if (redirectedDestination.current === destination) return;
    redirectedDestination.current = destination;
    router.replace(destination);
  }, [router, seasonSlug, activePlanningId]);

  if (hydrated && seasons.length === 0) return <SeasonEmptyState />;

  return <AutoSkeleton variant="calendar" className="min-h-[60vh]" />;
}
