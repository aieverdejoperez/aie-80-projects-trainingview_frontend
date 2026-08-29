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
  /** Datos globales de la API */
  data?: any;

  /** Cambia de pestaña. */
  onTabChange: (tab: PerformanceTabId) => void;
  /** Cambia el deporte seleccionado. */
  onSportChange: (sport: SportCode) => void;
  /** Cambia la ventana temporal. */
  onPeriodChange: (period: PerformancePeriodId) => void;
  /** Activa/desactiva la comparación de períodos. */
  onCompareChange: (compare: boolean) => void;
}
