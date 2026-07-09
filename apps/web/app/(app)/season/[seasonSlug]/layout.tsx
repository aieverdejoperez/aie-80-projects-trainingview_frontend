'use client';

// Layout del segmento [seasonSlug] — guard client de la TEMPORADA activa.
// Resuelve el slug (SOLO por sufijo de id; el nombre puede estar stale):
//   · id desconocido/ambiguo → redirect a la misma sub-ruta de la temporada activa.
//   · id válido pero no activo → setActiveSeason(id) (cambio real de temporada).
//   · slug no canónico (solo-sufijo o stale tras rename) → router.replace a la
//     forma canónica actual, preservando locale y sub-ruta.
// Client a propósito: la temporada activa vive en el store (localStorage) y la
// lista la sirve el backend (season-store, F2).

import {
  buildSeasonSlug,
  replaceSeasonSlugInPathname,
  resolveSeasonIdFromSlug,
  useActiveSeason,
  useSeasonStore,
} from '@/features/planning/seasons';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function SeasonSlugLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ seasonSlug: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const activeSeason = useActiveSeason();
  const available = useSeasonStore((s) => s.seasons);
  const hydrated = useSeasonStore((s) => s.hydrated);
  const setActiveSeason = useSeasonStore((s) => s.setActiveSeason);

  useEffect(() => {
    const slug = params.seasonSlug;
    if (!slug || !pathname) return;

    const resolvedId = resolveSeasonIdFromSlug(slug, available);
    if (!resolvedId) {
      // La lista es caché hasta que responde el servidor: un slug que aún no
      // resuelve puede ser de una temporada que está por llegar. Se espera a
      // `hydrated` antes de dar el slug por inválido y rebotar a la activa.
      if (!hydrated) return;
      router.replace(replaceSeasonSlugInPathname(pathname, buildSeasonSlug(activeSeason)));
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
      router.replace(replaceSeasonSlugInPathname(pathname, canonical));
    }
  }, [params.seasonSlug, pathname, router, activeSeason, available, hydrated, setActiveSeason]);

  return <>{children}</>;
}
