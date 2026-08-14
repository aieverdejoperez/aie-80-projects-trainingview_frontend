// performance-view-props.ts — contrato visual de la pantalla performance (R016).
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `performance-view.tsx` sin pisar este contrato. Lo enforce el guard B10 de
// boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// Los tipos ricos (SportCode, PerformancePeriodId) viven en la capa de dominio del
// feature (onboarding contracts + lib/data/performance-mocks), NO en api/. El view es
// puro: recibe el estado de UI (tab/deporte/período/comparar) + handlers, y emite
// eventos; nunca toca store ni api/.

import type { PerformancePeriodId, SportCode } from '@/lib/data/performance-mocks';

/** Pestañas de la pantalla performance. */
export type PerformanceTabId = 'performance' | 'zones' | 'goals' | 'achievements';

export interface PerformanceViewProps {
  /** Pestaña activa (rendimiento/zonas/objetivos/logros). */
  tab: PerformanceTabId;
  /** Deporte seleccionado para las series y KPIs. */
  sport: SportCode;
  /** Ventana temporal seleccionada. */
  period: PerformancePeriodId;
  compare: boolean;
  /** Datos para tab de objetivos (mock o API) */
  // biome-ignore lint/suspicious/noExplicitAny: generic bypass
  goals?: any[];
  /** Datos para tab de logros (mock o API) */
  // biome-ignore lint/suspicious/noExplicitAny: generic bypass
  achievements?: any[];
  // Nota: aquí vivían `apiSync` y `apiKpiCount`, que solo alimentaban una banda de
  // depuración («Contrato performance OK · 5 KPIs») visible para el usuario final.
  // El estado del contrato es telemetría nuestra, no copy de producto: se ha borrado.

  /** Cambia de pestaña. */
  onTabChange: (tab: PerformanceTabId) => void;
  /** Cambia el deporte seleccionado. */
  onSportChange: (sport: SportCode) => void;
  /** Cambia la ventana temporal. */
  onPeriodChange: (period: PerformancePeriodId) => void;
  /** Activa/desactiva la comparación de períodos. */
  onCompareChange: (compare: boolean) => void;
}
