// calendar-view-props.ts — contrato visual de la pantalla calendar.
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `calendar-view.tsx` sin pisar este contrato. Lo enforce el guard B10 de
// boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// Los tipos ricos (CalendarView mode, ActivityType) viven en lib/data/calendar-types
// (capa de dominio del calendario, no api/). El view es puro: recibe estos campos y
// emite eventos; nunca toca store ni api/.

import type { ActivityType, CalendarView as CalendarViewMode } from '@/lib/data/calendar-types';

/** Estado del fetch del contrato GET activities/calendar (capa API-ready). */
export type CalendarApiSync = 'loading' | 'ready' | 'error';

export interface CalendarViewProps {
  /** Vista activa (week/day/month/year/list). */
  view: CalendarViewMode;
  /** Store hidratado (sesiones cargadas). */
  hydrated: boolean;
  /** Panel lateral de resumen semanal colapsado. */
  summaryCollapsed: boolean;
  /** Sesión seleccionada (abre el drawer de detalle). */
  selectedSessionId: string | null;
  /** Modal de alta de sesión abierto. */
  creatorOpen: boolean;
  /** Fecha preseleccionada al abrir el modal de alta. */
  creatorDate?: string;
  /** Carril (lane) preseleccionado al abrir el modal. */
  creatorLane?: 0 | 1 | 2;
  /** Actividad preseleccionada (deep-link desde el catálogo). */
  creatorActivity?: { type: ActivityType; label: string };
  /** Estado del contrato GET activities/calendar (MSW en dev, backend real con flag). */
  apiSync: CalendarApiSync;
  /** Nº de cabeceras de evento devueltas por el contrato. */
  apiEventCount: number;

  /** Abre el modal de alta (opcionalmente con fecha/carril). */
  onCreate: (dateISO?: string, lane?: 0 | 1 | 2) => void;
  /** Colapsa/expande el panel de resumen semanal. */
  onToggleSummary: () => void;
  /** Cierra el modal de alta. */
  onCloseCreator: () => void;
}
