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
  useOwnedSeasons,
  useSeasonStore,
  useSeasonsHydrated,
} from '@/features/planning/seasons';
import { SeasonEmptyState } from '@/features/planning/seasons/components/season-empty-state';
import { SeasonVisibilityControl } from '@/features/planning/seasons/components/season-visibility-control';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

export default function SeasonSlugLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ seasonSlug: string }>();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: authUser } = useAuthMeQuery();
  const userId = authUser?.id ?? null;
  const activeSeason = useActiveSeason(userId);
  const available = useOwnedSeasons(userId);
  const hydrated = useSeasonsHydrated(userId);
  const setActiveSeason = useSeasonStore((s) => s.setActiveSeason);
  const legacyDetailId = searchParams.get('id');
  // `searchParams` es un objeto nuevo en cada render de Next: en deps realimenta
  // el efecto. Se depende de su forma serializada, que sí es estable.
  const search = searchParams.toString();

  // Último replace emitido por este layout. Backstop duro: aunque la lógica de
  // arriba fallara, nunca se navega dos veces al MISMO destino → sin bucle.
  const lastReplaceRef = useRef<string | null>(null);

  // Sin ninguna temporada no hay destino al que canonicalizar: se muestra el
  // estado vacío. Es el caso de primer uso (cuenta recién creada).
  const hasNoSeasons = hydrated && available.length === 0;

  useEffect(() => {
    const slug = params.seasonSlug;
    if (!slug || !pathname) return;

    const replaceTo = (targetSlug: string) => {
      // Regla dura: NUNCA redirigir a un slug que no resuelve (era el origen del
      // bucle infinito: con la lista vacía el destino era el slug vacío, que
      // tampoco resolvía, y el efecto reintentaba en cada render).
      if (!targetSlug || targetSlug === slug) return;
      if (!resolveSeasonIdFromSlug(targetSlug, available)) return;
      const href = replaceSeasonSlugInUrl(pathname, targetSlug, search);
      if (lastReplaceRef.current === href) return;
      lastReplaceRef.current = href;
      router.replace(href);
    };

    const resolvedId = resolveSeasonIdFromSlug(slug, available);
    if (!resolvedId) {
      // La lista es caché hasta que responde el servidor: un slug que aún no
      // resuelve puede ser de una temporada que está por llegar. Se espera a
      // `hydrated` antes de dar el slug por inválido y rebotar a la activa.
      if (!hydrated) return;
      // Sin temporadas no se navega: lo resuelve el estado vacío del render.
      if (available.length === 0) return;
      // Destino: la activa si sigue en la lista; si no, la primera disponible.
      const fallback = available.find((p) => p.id === activeSeason.id) ?? available[0];
      if (fallback) replaceTo(buildSeasonSlug(fallback));
      return;
    }

    if (resolvedId !== activeSeason.id) {
      // El cambio re-dispara este efecto con la nueva activa; la
      // canonicalización (si toca) ocurre en esa pasada.
      setActiveSeason(resolvedId);
      return;
    }

    const entry = available.find((p) => p.id === resolvedId);
    if (entry) replaceTo(buildSeasonSlug(entry));
  }, [
    params.seasonSlug,
    pathname,
    router,
    search,
    activeSeason,
    available,
    hydrated,
    setActiveSeason,
  ]);

  if (hasNoSeasons) return <SeasonEmptyState />;

  return (
    <>
      {legacyDetailId && legacyDetailId !== 'list' ? null : (
        <div className="border-b border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-3 lg:px-6">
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
