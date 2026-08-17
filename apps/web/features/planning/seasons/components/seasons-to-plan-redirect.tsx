'use client';

// Puente legacy /season/<seasonSlug>/seasons → /season/<seasonSlug>/plan.
// El board dentro de una temporada es su PLANIFICACIÓN (doctrina
// Temporada≠Planificación, SEASON_PLANNING_MODEL.md — Carles 2026-07-09); el
// segmento pasó de `seasons` a `plan`. Preserva slug y query del deep-link
// (a diferencia de SeasonPathRedirect, que salta a la temporada ACTIVA, aquí
// se respeta la temporada del enlace original).

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { AutoSkeleton } from '@/shared/ui';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export function SeasonsToPlanRedirect() {
  const router = useLocalizedRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    const search = window.location.search ?? '';
    // pathname carries the locale prefix (/es/season/.../seasons) but
    // useLocalizedRouter.replace() adds it again → strip it first.
    const stripped = pathname.replace(/^\/[a-z]{2}(?=\/)/, '');
    router.replace(`${stripped.replace(/\/seasons\/?$/, '/plan')}${search}`);
  }, [router, pathname]);

  return <AutoSkeleton variant="calendar" className="min-h-[60vh]" />;
}
