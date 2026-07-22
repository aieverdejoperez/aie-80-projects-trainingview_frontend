'use client';

import { Spinner } from '@/shared/ui';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useActiveSeason, useOwnedSeasons, useSeasonsHydrated } from '../season-store';
import { SeasonEmptyState } from './season-empty-state';

export function SeasonPathRedirect({ to }: { to: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const activeSeason = useActiveSeason();
  const hydrated = useSeasonsHydrated();
  const seasons = useOwnedSeasons();
  const seasonSlug = buildSeasonSlug(activeSeason);
  const redirectedDestination = useRef<string | null>(null);

  useEffect(() => {
    if (!seasonSlug) return;

    const search = window.location.search ?? '';
    const locale = pathname?.split('/').filter(Boolean)[0];
    const target = withSeasonSlug(to, seasonSlug);
    const localizedTarget = locale && /^[a-z]{2}$/i.test(locale) ? '/' + locale + target : target;
    const destination = localizedTarget + search;
    if (redirectedDestination.current === destination) return;
    redirectedDestination.current = destination;
    router.replace(destination);
  }, [pathname, router, seasonSlug, to]);

  if (hydrated && seasons.length === 0) return <SeasonEmptyState />;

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
