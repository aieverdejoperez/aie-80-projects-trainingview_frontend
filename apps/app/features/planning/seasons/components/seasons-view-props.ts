// seasons-view-props.ts — contrato visual de la pantalla seasons (temporadas / planning board).
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `seasons-view.tsx` sin pisar este contrato. Lo enforce el guard B10 de
// boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// El legacy (CMP-R013-PlanningSchedulePage) NO llevaba `data-figma-frame`, solo
// `data-page-id="PAGE-R013-Seasons"`. Por eso el view NO lleva marcador `// figma-frame:`
// (no hay frame canónico que regenerar) — se conserva el `data-page-id`.
//
// Los tipos ricos (Sport, PlanningMode) viven en @/features/planning (capa de dominio
// del planning, no api/). El view es puro: recibe estos campos y emite eventos; nunca
// toca store ni api/.

import type { PlanningMode, Sport } from '@/features/planning';

/** Estado del fetch del contrato GET planning/:id (capa API-ready). */
export type SeasonsApiSync = 'idle' | 'loading' | 'ready' | 'error';

/** Resumen mínimo de un planning para el selector superior. */
export interface SeasonsPlanningSummary {
  id: string;
  name: string;
}

export interface SeasonsViewProps {
  /** Id del planning activo (el que se edita en pantalla). */
  activeId: string;
  /** Nombre del planning activo (mostrado en el selector). */
  activeName: string;
  /** Deporte del planning activo. */
  sport: Sport;
  /** Modo del planning activo (competiciones / solo entrenamientos). */
  mode: PlanningMode;
  /** Fecha de inicio de la temporada (ISO yyyy-MM-dd). */
  startDate: string;
  /** Fecha final de la temporada (ISO yyyy-MM-dd). */
  endDate: string;
  /** Plannings disponibles en el selector superior. */
  availablePlannings: ReadonlyArray<SeasonsPlanningSummary>;
  /** Estado del contrato GET planning/:id (MSW en dev, backend real con flag). */
  apiSync: SeasonsApiSync;

  /** Crea un nuevo macrociclo en el planning activo. */
  onAddMacrocycle: () => void;
  /** Renombra cualquier planning del listado (no solo el activo). */
  onRenamePlanning: (planningId: string, name: string) => void;
  /** Cambia el deporte del planning activo. */
  onSportChange: (sport: Sport) => void;
  /** Cambia el modo del planning activo. */
  onModeChange: (mode: PlanningMode) => void;
  /** Cambia el rango de fechas de la temporada (recalcula el árbol). */
  onRangeChange: (startISO: string, endISO: string) => void;
}
