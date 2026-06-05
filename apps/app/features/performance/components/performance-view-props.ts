// performance-view-props.ts — contrato visual de la pantalla performance (R016).
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `performance-view.tsx` sin pisar este contrato. Lo enforce el guard B10 de
// boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// Los tipos ricos (SportSlug, PerformancePeriodId) viven en la capa de dominio del
// feature (onboarding contracts + lib/data/performance-mocks), NO en api/. El view es
// puro: recibe el estado de UI (tab/deporte/período/comparar) + handlers, y emite
// eventos; nunca toca store ni api/.

import type { PerformancePeriodId, SportSlug } from '@/lib/data/performance-mocks';

/** Pestañas de la pantalla performance. */
export type PerformanceTabId = 'performance' | 'zones' | 'goals' | 'achievements';

/** Estado del fetch del contrato GET performance/summary (capa API-ready). */
export type PerformanceApiSync = 'loading' | 'ready' | 'error';

export interface PerformanceViewProps {
  /** Pestaña activa (rendimiento/zonas/objetivos/logros). */
  tab: PerformanceTabId;
  /** Deporte seleccionado para las series y KPIs. */
  sport: SportSlug;
  /** Ventana temporal seleccionada. */
  period: PerformancePeriodId;
  /** Comparación con el período anterior activada. */
  compare: boolean;
  /** Estado del contrato GET performance/summary (MSW en dev, backend real con flag). */
  apiSync: PerformanceApiSync;
  /** Nº de KPIs devueltos por el contrato (señal de salud de la sincronización). */
  apiKpiCount: number;

  /** Cambia de pestaña. */
  onTabChange: (tab: PerformanceTabId) => void;
  /** Cambia el deporte seleccionado. */
  onSportChange: (sport: SportSlug) => void;
  /** Cambia la ventana temporal. */
  onPeriodChange: (period: PerformancePeriodId) => void;
  /** Activa/desactiva la comparación de períodos. */
  onCompareChange: (compare: boolean) => void;
}
