'use client';

import { useSubject } from '@/lib/coaching/use-subject';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { AutoSkeleton } from '@/shared/ui';
import { useEffect, useRef } from 'react';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useSeasonsHydrated, useSubjectActiveSeason, useSubjectSeasons } from '../season-store';
import { SeasonEmptyState } from './season-empty-state';

export function SeasonPathRedirect({ to }: { to: string }) {
  const router = useLocalizedRouter();
  const subject = useSubject();
  const activeSeason = useSubjectActiveSeason(subject);
  const hydrated = useSeasonsHydrated();
  const seasons = useSubjectSeasons(subject);
  const seasonSlug = buildSeasonSlug(activeSeason);
  const redirectedDestination = useRef<string | null>(null);

  useEffect(() => {
    if (!seasonSlug) return;

    const search = window.location.search ?? '';
    const target = withSeasonSlug(to, seasonSlug);
    // useLocalizedRouter.replace() already adds the locale prefix; passing
    // the route WITHOUT locale avoids the /es/es/... double-prefix 404.
    const destination = target + search;
    if (redirectedDestination.current === destination) return;
    redirectedDestination.current = destination;
    router.replace(destination);
  }, [router, seasonSlug, to]);

  if (hydrated && seasons.length === 0) return <SeasonEmptyState />;

  return <AutoSkeleton variant="calendar" className="min-h-[60vh]" />;
}
