'use client';

import { useViewerRole } from '@/lib/coaching/use-viewer-role';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { AutoSkeleton } from '@/shared/ui';
import { useEffect, useRef } from 'react';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useActiveSeason, useSeasonStore, useSeasonsHydrated } from '../season-store';
import { SeasonEmptyState } from './season-empty-state';

export function SeasonPathRedirect({ to }: { to: string }) {
  const router = useLocalizedRouter();
  const { isAthlete } = useViewerRole();
  const activeSeason = useActiveSeason();
  const hydrated = useSeasonsHydrated();
  const seasons = useSeasonStore((s) => s.seasons);
  const seasonSlug = buildSeasonSlug(activeSeason);
  const redirectedDestination = useRef<string | null>(null);

  useEffect(() => {
    if (!seasonSlug) return;

    let search = window.location.search ?? '';
    const searchParams = new URLSearchParams(search);

    // Si la temporada a la que redirigimos pertenece a un atleta/grupo, y somos un
    // entrenador, debemos inyectar el contexto en la URL para que [seasonSlug]/layout.tsx
    // no asuma subject=self y falle encontrándola.
    if (!isAthlete) {
      if (!searchParams.has('athlete') && activeSeason.athlete_id) {
        searchParams.set('athlete', activeSeason.athlete_id);
      } else if (!searchParams.has('group') && activeSeason.group_id) {
        searchParams.set('group', activeSeason.group_id);
      }
    }

    const newSearch = searchParams.toString();
    search = newSearch ? `?${newSearch}` : '';

    const target = withSeasonSlug(to, seasonSlug);
    // useLocalizedRouter.replace() already adds the locale prefix; passing
    // the route WITHOUT locale avoids the /es/es/... double-prefix 404.
    const destination = target + search;

    // workaround: Next.js app router a veces descarta el router.replace
    // en montajes de hidratación. Usamos un timeout corto para encolarlo.
    const t = setTimeout(() => {
      if (redirectedDestination.current === destination) return;
      redirectedDestination.current = destination;
      router.replace(destination);
    }, 50);

    return () => clearTimeout(t);
  }, [router, seasonSlug, to, isAthlete, activeSeason.athlete_id, activeSeason.group_id]);

  if (hydrated && seasons.length === 0) return <SeasonEmptyState />;

  return <AutoSkeleton variant="calendar" className="min-h-[60vh]" />;
}
