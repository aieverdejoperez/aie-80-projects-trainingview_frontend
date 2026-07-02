'use client';

// activities-catalog-container.tsx — wiring estable de la pantalla ACTIVITIES.
//
// Concentra TODA la lógica: estado UI local (búsqueda, categoría activa), lectura de
// search params (deep-link desde el calendario: date/from), cálculo de las secciones
// filtradas y el contrato GET activities/catalog vía useActivitiesCatalogQuery.
// Renderiza <ActivitiesCatalogView/> (visual puro).
//
// Nota de migración (finding): el render rico sigue alimentándose del catálogo local
// (lib/data/activities-catalog → CATALOG_ACTIVITIES/CATEGORIES) porque ese dataset
// trae campos visuales (icon, accent, surface, facet) que el contrato Zod
// ActivitiesCatalogResponse NO modela (solo id/category/label/description/mapsTo/
// facet). El hook ya está cableado y verificado contra MSW (expone apiSync + nº de
// actividades). El swap dataset→contrato requiere ENRIQUECER el contrato con los
// campos visuales — queda como finding, no se falsea aquí.

import {
  buildSeasonSlug,
  usePlanningCreatorStore,
  withSeasonSlug,
} from '@/features/planning/seasons';
import {
  CATALOG_ACTIVITIES,
  CATALOG_CATEGORIES,
  type CatalogCategoryId,
  getCategoryActivities,
} from '@/lib/data/activities-catalog';
import { ROUTES } from '@/lib/routes/gen';
import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { useActivitiesCatalogQuery } from '../api/queries';
import { ActivitiesCatalogView } from './activities-catalog-view';
import type { ActivitiesApiSync } from './activities-catalog-view-props';

export function ActivitiesCatalogContainer() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CatalogCategoryId | 'all'>('all');

  const searchParams = useSearchParams();
  const returnDate = searchParams.get('date') ?? undefined;
  const cameFromCalendar = searchParams.get('from') === 'calendar';
  // Vuelta al calendario bajo el slug de la temporada activa (/season/<slug>/calendar).
  const seasonActiveId = usePlanningCreatorStore((s) => s.active.id);
  const seasonActiveName = usePlanningCreatorStore((s) => s.active.name);
  const calendarBase = withSeasonSlug(
    ROUTES.app.season.bySeason.calendar(),
    buildSeasonSlug({ id: seasonActiveId, name: seasonActiveName }),
  );
  const calendarHref = returnDate
    ? `${calendarBase}?date=${encodeURIComponent(returnDate)}`
    : calendarBase;

  // Contrato GET activities/catalog (capa API-ready). MSW en dev; backend real con
  // NEXT_PUBLIC_MOCK_API=false. El render sigue usando el dataset local hasta que el
  // contrato modele los campos visuales (ver nota de migración arriba).
  const catalogApi = useActivitiesCatalogQuery();
  const apiSync: ActivitiesApiSync = catalogApi.isPending
    ? 'loading'
    : catalogApi.isError
      ? 'error'
      : 'ready';
  const apiActivityCount = catalogApi.data?.activities.length ?? 0;

  const normalizedQuery = query.trim().toLowerCase();
  const totalCount = CATALOG_ACTIVITIES.length;

  const filteredByCategory = useMemo(() => {
    return CATALOG_CATEGORIES.map((cat) => {
      const items = getCategoryActivities(cat.id).filter((a) =>
        normalizedQuery === ''
          ? true
          : a.label.toLowerCase().includes(normalizedQuery) ||
            a.description.toLowerCase().includes(normalizedQuery) ||
            (a.facet ?? '').toLowerCase().includes(normalizedQuery),
      );
      return { cat, items };
    });
  }, [normalizedQuery]);

  const visibleSections = useMemo(() => {
    if (activeCategory === 'all') {
      return filteredByCategory.filter((s) => s.items.length > 0);
    }
    return filteredByCategory.filter((s) => s.cat.id === activeCategory && s.items.length > 0);
  }, [filteredByCategory, activeCategory]);

  const tabCounts = useMemo(
    () => filteredByCategory.map((s) => ({ cat: s.cat, count: s.items.length })),
    [filteredByCategory],
  );

  const totalFiltered = visibleSections.reduce((acc, s) => acc + s.items.length, 0);

  const onResetFilters = useCallback(() => {
    setQuery('');
    setActiveCategory('all');
  }, []);

  return (
    <ActivitiesCatalogView
      query={query}
      activeCategory={activeCategory}
      returnDate={returnDate}
      cameFromCalendar={cameFromCalendar}
      calendarHref={calendarHref}
      totalCount={totalCount}
      categoryCount={CATALOG_CATEGORIES.length}
      tabCounts={tabCounts}
      visibleSections={visibleSections}
      totalFiltered={totalFiltered}
      apiSync={apiSync}
      apiActivityCount={apiActivityCount}
      onQueryChange={setQuery}
      onSelectCategory={setActiveCategory}
      onResetFilters={onResetFilters}
    />
  );
}
