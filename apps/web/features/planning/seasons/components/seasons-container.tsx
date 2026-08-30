'use client';

import { useParams, useSearchParams } from 'next/navigation';

import { SeasonsCreatorWithAuth } from '@/components/seasons/seasons-creator-with-auth';
import { useSubject } from '@/lib/coaching/use-subject';
import { AutoSkeleton } from '@/shared/ui';
import { Button } from '@/shared/ui';
import { resolveSeasonIdFromSlug } from '../lib/season-slug';
import { useSeasonsError, useSeasonsHydrated, useSubjectSeasons } from '../season-store';
import { SeasonsListContainer } from './seasons-list';

export function SeasonsContainer() {
  const params = useParams<{ seasonSlug: string; planId?: string }>();
  const searchParams = useSearchParams();
  const subject = useSubject();
  const seasons = useSubjectSeasons(subject);
  const hydrated = useSeasonsHydrated();
  const error = useSeasonsError();
  const seasonSlug = params.seasonSlug;
  const planId = params.planId;
  const legacyId = searchParams.get('id');
  const resolvedSeasonId = seasonSlug ? resolveSeasonIdFromSlug(seasonSlug, seasons) : null;
  // `?id=` fue usado por el detalle legacy. Preferimos la resolución canónica
  // del slug y solo lo usamos como fallback para conservar esos deep links.
  const seasonId = resolvedSeasonId ?? (legacyId && legacyId !== 'list' ? legacyId : null);

  // SIN slug = LISTADO (/season/seasons). Antes esta rama devolvía también el
  // creator, así que la pantalla de lista no existía: `seasons-view.tsx` estaba
  // escrita entera y no la montaba nadie, y la ruta acababa en «Aún no hay
  // temporadas» con la lista llena. Ahora monta su contenedor real.
  if (!seasonSlug) return <SeasonsListContainer />;

  return error ? (
    <SeasonFetchError error={error} />
  ) : seasonId ? (
    <SeasonsCreatorContainer />
  ) : hydrated ? (
    <SeasonRouteError />
  ) : (
    <SeasonRouteLoading />
  );
}

function SeasonRouteLoading() {
  return (
    <div className="flex min-h-[400px] items-center justify-center p-6">
      <AutoSkeleton variant="card" lines={5} className="w-full max-w-2xl" />
    </div>
  );
}

function SeasonRouteError() {
  return (
    <div className="flex min-h-[400px] items-center justify-center" role="alert">
      No encontramos esta temporada.
    </div>
  );
}

function SeasonFetchError({ error }: { error: string }) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/20 p-6 text-center m-4 lg:m-6">
      <p className="text-sm font-semibold text-[color:var(--color-danger-strong)]">{error}</p>
      <Button
        variant="secondary"
        size="sm"
        eventId="planning.season.retry_load"
        onClick={() => window.location.reload()}
      >
        Reintentar Carga
      </Button>
    </div>
  );
}

function SeasonsCreatorContainer() {
  return (
    <>
      <SeasonsCreatorWithAuth />
    </>
  );
}
