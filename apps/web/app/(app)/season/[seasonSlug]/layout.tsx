'use client';

// Layout del segmento [seasonSlug] — guard client de la TEMPORADA activa.
// Resuelve el slug (SOLO por sufijo de id; el nombre puede estar stale):
//   · id desconocido/ambiguo → redirect a la misma sub-ruta de la temporada activa.
//   · id válido pero no activo → setActivePlanning(id) (cambio real de temporada).
//   · slug no canónico (solo-sufijo o stale tras rename) → router.replace a la
//     forma canónica actual, preservando locale y sub-ruta.
// Client a propósito: la temporada activa vive en el store (localStorage).

import {
  buildSeasonSlug,
  replaceSeasonSlugInPathname,
  resolveSeasonIdFromSlug,
  usePlanningCreatorStore,
} from '@/features/planning/seasons';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function SeasonSlugLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ seasonSlug: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const activeId = usePlanningCreatorStore((s) => s.active.id);
  const activeName = usePlanningCreatorStore((s) => s.active.name);
  const available = usePlanningCreatorStore((s) => s.availablePlannings);
  const setActivePlanning = usePlanningCreatorStore((s) => s.setActivePlanning);

  useEffect(() => {
    const slug = params.seasonSlug;
    if (!slug || !pathname) return;

    const resolvedId = resolveSeasonIdFromSlug(slug, available);
    if (!resolvedId) {
      // Slug inválido → misma sub-ruta bajo la temporada activa.
      router.replace(
        replaceSeasonSlugInPathname(pathname, buildSeasonSlug({ id: activeId, name: activeName })),
      );
      return;
    }

    if (resolvedId !== activeId) {
      // El cambio re-dispara este efecto con la nueva activa; la
      // canonicalización (si toca) ocurre en esa pasada.
      setActivePlanning(resolvedId);
      return;
    }

    const entry = available.find((p) => p.id === resolvedId);
    const canonical = entry ? buildSeasonSlug(entry) : null;
    if (canonical && slug !== canonical) {
      router.replace(replaceSeasonSlugInPathname(pathname, canonical));
    }
  }, [params.seasonSlug, pathname, router, activeId, activeName, available, setActivePlanning]);

  return <>{children}</>;
}
