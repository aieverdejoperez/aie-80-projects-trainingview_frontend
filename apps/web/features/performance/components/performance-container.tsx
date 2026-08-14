'use client';

// performance-container.tsx — wiring estable de la pantalla performance (R016).
//
// Actúa como Layout de la vista de rendimiento. Mantiene el estado del contrato
// GET performance/summary vivo (usePerformanceQuery) para que React Query cachee.
// El estado de los selectores (sport, period, compare) ahora se mantiene en los
// parámetros de búsqueda (URL) mediante `nuqs` para persistir al cambiar de pestaña.

import { usePathname } from 'next/navigation';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { parseAsString, useQueryState } from 'nuqs';
import type * as React from 'react';

import type { PerformancePeriodId, SportCode } from '@/lib/data/performance-mocks';
import { usePerformanceQuery } from '../api/queries';
import { TabsBar } from './performance-view';
import type { PerformanceTabId } from './performance-view-props';

export function PerformanceContainer({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sport] = useQueryState('sport', parseAsString.withDefault('running'));
  const [period] = useQueryState('period', parseAsString.withDefault('28d'));

  // Contrato GET performance/summary. Al estar en el layout superior,
  // la llamada se realiza una vez y React Query la cachea para todos los sub-paneles.
  usePerformanceQuery({
    sport: sport as SportCode,
    period: period as PerformancePeriodId,
  });

  const router = useLocalizedRouter();
  const pathname = usePathname();

  // Determinar baseUrl (ej: /es/season/temporada-2027-399050/performance)
  const baseUrl = `${pathname.split('/performance')[0]}/performance`;

  // Determinar pestaña activa en base a la ruta
  let activeTab: PerformanceTabId = 'performance';
  if (pathname.includes('/zones-profile')) activeTab = 'zones';
  else if (pathname.includes('/goals')) activeTab = 'goals';
  else if (pathname.includes('/achievements')) activeTab = 'achievements';

  const handleTabChange = (tab: PerformanceTabId) => {
    let path = baseUrl;
    if (tab === 'zones') path += '/zones-profile';
    if (tab === 'goals') path += '/goals';
    if (tab === 'achievements') path += '/achievements';

    // Mantener los parámetros de búsqueda actuales (sport, period, etc.)
    const searchParams = new URLSearchParams(window.location.search);
    const searchString = searchParams.toString();
    const finalUrl = searchString ? `${path}?${searchString}` : path;

    router.push(finalUrl);
  };

  return (
    <div
      className="tv-fade-up flex flex-col gap-4"
      data-page-id="PAGE-R016.C001-performance-overview"
    >
      <TabsBar tab={activeTab} onTabChange={handleTabChange} />
      {children}
    </div>
  );
}
