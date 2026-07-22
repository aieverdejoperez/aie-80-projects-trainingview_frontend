'use client';

// Layout del segmento [seasonSlug] — guard client de la TEMPORADA activa.
// Resuelve el slug (SOLO por sufijo de id; el nombre puede estar stale):
//   · id desconocido/ambiguo → redirect a la misma sub-ruta de la temporada activa.
//   · id válido pero no activo → setActiveSeason(id) (cambio real de temporada).
//   · slug no canónico (solo-sufijo o stale tras rename) → router.replace a la
//     forma canónica actual, preservando locale y sub-ruta.
// Client a propósito: la temporada activa vive en el store (localStorage) y la
// lista la sirve el backend (season-store, F2).

import { useAuthMeQuery } from '@/features/auth/api/queries';
import {
  buildSeasonSlug,
  replaceSeasonSlugInUrl,
  resolveSeasonIdFromSlug,
  useActiveSeason,
  useSeasonStore,
} from '@/features/planning/seasons';
import { SeasonVisibilityControl } from '@/features/planning/seasons/components/season-visibility-control';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export default function SeasonSlugLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ seasonSlug: string }>();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: authUser } = useAuthMeQuery();
  const activeSeason = useActiveSeason(authUser?.id ?? null);
  const available = useSeasonStore((s) =>
    s.ownerUserId === (authUser?.id ?? null) ? s.seasons : [],
  );
  const hydrated = useSeasonStore((s) => s.ownerUserId === (authUser?.id ?? null) && s.hydrated);
  const setActiveSeason = useSeasonStore((s) => s.setActiveSeason);
  const legacyDetailId = searchParams.get('id');

  useEffect(() => {
    const slug = params.seasonSlug;
    if (!slug || !pathname) return;

    const resolvedId = resolveSeasonIdFromSlug(slug, available);
    if (!resolvedId) {
      // La lista es caché hasta que responde el servidor: un slug que aún no
      // resuelve puede ser de una temporada que está por llegar. Se espera a
      // `hydrated` antes de dar el slug por inválido y rebotar a la activa.
      if (!hydrated) return;
      router.replace(
        replaceSeasonSlugInUrl(pathname, buildSeasonSlug(activeSeason), searchParams.toString()),
      );
      return;
    }

    if (resolvedId !== activeSeason.id) {
      // El cambio re-dispara este efecto con la nueva activa; la
      // canonicalización (si toca) ocurre en esa pasada.
      setActiveSeason(resolvedId);
      return;
    }

    const entry = available.find((p) => p.id === resolvedId);
    const canonical = entry ? buildSeasonSlug(entry) : null;
    if (canonical && slug !== canonical) {
      router.replace(replaceSeasonSlugInUrl(pathname, canonical, searchParams.toString()));
    }
  }, [
    params.seasonSlug,
    pathname,
    router,
    searchParams,
    activeSeason,
    available,
    hydrated,
    setActiveSeason,
  ]);

  // La barra de temporada vive DENTRO del padding del app-shell (`px-4 py-5 lg:px-6`,
  // components/nav/app-shell.tsx). Las vistas hijas (seasons, calendar, season-detail)
  // sangran a pantalla completa con `-mx-4 -my-5 lg:-mx-6` asumiendo ser el PRIMER hijo
  // del shell: sin compensar, su `-mt-5` se comía 20px de la barra y el fondo gris
  // quedaba recortado por encima de ella. Por eso la barra lleva `-mx-4 -mt-5 lg:-mx-6`
  // (a sangre y a ras del borde superior) + `mb-5`, que devuelve el hueco que el `-mt-5`
  // del hijo vuelve a consumir: el fondo gris arranca justo en el borde inferior de la
  // barra, y las vistas que NO sangran conservan su separación normal.
  return (
    <>
      {legacyDetailId && legacyDetailId !== 'list' ? null : (
        <div className="-mx-4 -mt-5 mb-5 border-b border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-3 lg:-mx-6 lg:px-6">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
            <span className="truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
              {activeSeason.name || 'Temporada activa'}
            </span>
            <SeasonVisibilityControl seasonId={activeSeason.id} />
          </div>
        </div>
      )}
      {children}
    </>
  );
}
