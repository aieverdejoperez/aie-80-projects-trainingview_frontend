'use client';

// Puente legacy /season/<seasonSlug>/seasons → /season/<seasonSlug>/plan.
// El board dentro de una temporada es su PLANIFICACIÓN (doctrina
// Temporada≠Planificación, SEASON_PLANNING_MODEL.md — Carles 2026-07-09); el
// segmento pasó de `seasons` a `plan`. Preserva slug y query del deep-link
// (a diferencia de SeasonPathRedirect, que salta a la temporada ACTIVA, aquí
// se respeta la temporada del enlace original).

import { Spinner } from '@/shared/ui';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export function SeasonsToPlanRedirect() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    const search = window.location.search ?? '';
    router.replace(`${pathname.replace(/\/seasons\/?$/, '/plan')}${search}`);
  }, [router, pathname]);

  return (
    <div
      className="flex min-h-[60vh] items-center justify-center"
      role="status"
      aria-label="Redirigiendo a la planificación"
    >
      <Spinner size="lg" />
    </div>
  );
}
