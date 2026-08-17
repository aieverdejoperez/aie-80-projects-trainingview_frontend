// activities-catalog-view-props.ts — contrato visual de la pantalla ACTIVITIES.
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `activities-catalog-view.tsx` sin pisar este contrato. Lo enforce el guard
// B10 de boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// Los tipos ricos del catálogo (CatalogActivity, CATALOG_CATEGORIES…) viven en
// lib/data/activities-catalog (capa de dominio del catálogo, no api/). El view es
// puro: recibe estos campos y emite eventos; nunca toca store ni api/.

import type {
  CATALOG_CATEGORIES,
  CatalogActivity,
  CatalogCategoryId,
} from '@/lib/data/activities-catalog';

/** Estado del fetch del contrato GET activities/catalog (capa API-ready). */
export type ActivitiesApiSync = 'loading' | 'ready' | 'error';

/** Sección visible: categoría + sus actividades ya filtradas por búsqueda. */
export interface ActivitiesCatalogSection {
  cat: (typeof CATALOG_CATEGORIES)[number];
  items: CatalogActivity[];
}

/** Conteo por categoría para los tabs (incluye categorías con 0 resultados). */
export interface ActivitiesCatalogTabCount {
  cat: (typeof CATALOG_CATEGORIES)[number];
  count: number;
}

export interface ActivitiesCatalogViewProps {
  /** Texto de búsqueda actual (controlado). */
  query: string;
  /** Categoría activa en los tabs (`all` = todas). */
  activeCategory: CatalogCategoryId | 'all';
  /** Fecha de retorno al calendario (deep-link), si la hubo. */
  returnDate?: string;
  /** Si se llegó desde el calendario (cambia el copy del hero). */
  cameFromCalendar: boolean;
  /** Href de "volver al calendario" (con fecha si aplica). */
  calendarHref: string;
  /** Nº total de actividades del catálogo. */
  totalCount: number;
  /** Nº de categorías del catálogo. */
  categoryCount: number;
  /** Conteos por categoría (para los tabs). */
  tabCounts: ActivitiesCatalogTabCount[];
  /** Secciones visibles según búsqueda + categoría activa. */
  visibleSections: ActivitiesCatalogSection[];
  /** Total de actividades visibles (suma de las secciones). */
  totalFiltered: number;
  /** Estado del contrato GET activities/catalog (MSW en dev, backend real con flag). */
  apiSync: ActivitiesApiSync;
  /** Nº de actividades devueltas por el contrato. */
  apiActivityCount: number;

  /** Cambia el texto de búsqueda. */
  onQueryChange: (value: string) => void;
  /** Selecciona una categoría (o `all`). */
  onSelectCategory: (category: CatalogCategoryId | 'all') => void;
  /** Restablece búsqueda + categoría a su estado inicial. */
  onResetFilters: () => void;
}
