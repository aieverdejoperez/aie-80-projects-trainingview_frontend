// seasons-view-props.ts — contrato visual del LISTADO de temporadas (board de coach).
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `seasons-view.tsx` sin pisar este contrato. Lo enforce el guard B10 de
// boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// El view es puro (regla B8): recibe filas ya tipadas + estado + handlers, y emite
// eventos. Los tipos de dominio (PlanningStatus, PeriodizationModel) viven en
// el contrato del feature (api/contracts/_shared) — el view importa SÓLO tipos (no
// runtime), permitido por B8.

import type { PeriodizationModel, PlanningStatus } from '../api/contracts/_shared';

/** Una fila del listado, ya derivada/normalizada por el container para el view. */
export interface SeasonRow {
  id: string;
  /** Nombre de la temporada (columna TEMPORADA, línea 1). */
  name: string;
  /** Subtítulo de la temporada: evento + fecha objetivo (columna TEMPORADA, línea 2). */
  subtitle?: string;
  /** Nombre del atleta o grupo asignado (columna ATLETA); undefined = sin asignar. */
  athleteName?: string;
  /** Rango de fechas ya formateado para mostrar (columna FECHAS). */
  dateRange: string;
  /** Duración en semanas (columna DURACIÓN); undefined = no disponible. */
  durationWeeks?: number;
  /** Modelo de periodización (columna MODELO); undefined = no disponible. */
  model?: PeriodizationModel;
  /** Estado de la temporada (columna ESTADO, badge). */
  status?: PlanningStatus;
}

/** Opción del filtro de atletas. */
export interface SeasonAthleteOption {
  /** Id del atleta/grupo; cadena vacía = "Todos los atletas". */
  id: string;
  label: string;
}

export interface SeasonsViewProps {
  /** Filas a mostrar (ya filtradas por búsqueda/atleta en el container). */
  rows: ReadonlyArray<SeasonRow>;
  /** Total de temporadas (sin filtrar) — para el conteo de cabecera. */
  totalCount: number;
  /** Nº de temporadas activas (sin filtrar) — para el conteo de cabecera. */
  activeCount: number;
  /** Cargando el listado (muestra skeleton). */
  loading: boolean;
  /** El listado falló al cargar. */
  error: boolean;
  /** Hay alguna acción de fila en curso (delete/duplicate/status) — bloquea menús. */
  actionPending: boolean;
  /** La última acción de fila falló (el view muestra el mensaje traducido). */
  hasActionError: boolean;

  /** Texto de búsqueda actual (controlado por el container). */
  query: string;
  /** Atleta seleccionado en el filtro (cadena vacía = todos). */
  athleteFilter: string;
  /** Opciones del filtro de atletas (incluye "Todos los atletas"). */
  athleteOptions: ReadonlyArray<SeasonAthleteOption>;

  onQueryChange: (value: string) => void;
  onAthleteFilterChange: (athleteId: string) => void;
  /** Crear una nueva temporada. */
  onNew: () => void;
  /** Abrir el detalle de una temporada (click en la fila). */
  onOpen: (id: string) => void;
  /** Acciones del menú contextual de fila. */
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  /**
   * Poner una temporada en `activa`. El menú SOLO ofrece esta entrada cuando la
   * fila está en `borrador`: una temporada nace en borrador y hasta ahora no
   * había ninguna pantalla capaz de activarla (`useSetSeasonStatusMutation`
   * estaba escrita y no la llamaba nadie).
   */
  onActivate: (id: string) => void;
  /**
   * OPCIONAL a propósito. No existe endpoint de exportación de temporada (ni
   * contrato ni handler MSW): cuando el container no pasa este handler, la view
   * NO pinta la entrada «Exportar PDF» en vez de ofrecer un botón muerto.
   */
  onExportPdf?: (id: string) => void;
  /** Revisar quién ve esta temporada y sus planificaciones (/season/[slug]/privacy). */
  onPrivacy: (id: string) => void;
  onDelete: (id: string) => void;
}
