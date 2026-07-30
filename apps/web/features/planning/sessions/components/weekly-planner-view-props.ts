// figma-frame: 18308-12948 (node actualizado para Planificador Semanal con Grid + Biblioteca)
// weekly-planner-view-props.ts — contrato visual del planificador semanal de sesiones.

export interface WeeklyPlannerSeasonOption {
  id: string;
  name: string;
  slug: string;
}

export interface WeeklyPlannerNextSessionVM {
  title: string;
  /** Línea de metadatos ya formateada (fecha • hora • duración). */
  meta: string;
  /** SportId para el icono. */
  sportId?: string;
}

export interface WeeklyPlannerLoadVM {
  label: string;
  done: string;
  hint: string;
  /** 0–100, ancho de la barra de progreso. */
  percent: number;
  /** Sesiones completadas (p.ej. 12). */
  completedCount?: number;
  /** Total sesiones planificadas (p.ej. 14). */
  totalCount?: number;
  /** Sub-etiqueta del hint de carga (p.ej. "zona óptima"). */
  hintSubLabel?: string;
}

export interface WeeklyPlannerDayVM {
  /** Número del día del mes (1-31). */
  dayNumber: number;
  /** Carga total TSS del día. */
  tss?: number;
}

export interface WeeklyPlannerSessionItemVM {
  id: string;
  title: string;
  time: string;
  detail: string;
  /** Etiqueta del estado canónico (Borrador · Confirmada · Completada · Saltada). */
  statusLabel: string;
  /** Índice del día de la semana (0=lunes…6=domingo). */
  dayIndex: number;
  /** Sport ID para icono y color. */
  sportId?: string;
  /** TSS de la sesión. */
  tss?: number;
}

export interface WeeklyPlannerLibraryItemVM {
  id: string;
  title: string;
  detail: string;
  sportId?: string;
}

export interface WeeklyPlannerLibrarySportVM {
  id: string;
  label: string;
  sportId: string;
}

export interface WeeklyPlannerViewProps {
  currentSeasonName: string;
  seasons: WeeklyPlannerSeasonOption[];
  nextSession: WeeklyPlannerNextSessionVM | null;
  load: WeeklyPlannerLoadVM | null;
  sessions: WeeklyPlannerSessionItemVM[];
  /** Datos por día de la semana actual (índice 0=lunes…6=domingo). */
  weekDays?: WeeklyPlannerDayVM[];
  /** Índice del día actual en la fila L–D (0=lunes … 6=domingo). */
  todayIndex: number;
  /** Sesión abierta en el editor. */
  selectedSessionId?: string | null;
  /** Abre una sesión del listado en el editor. */
  onSelectSession?: (id: string) => void;
  /** Alta de sesión (POST training-sessions) + navegación al editor, opcionalmente pasando plantilla o día destino. */
  onCreateSession?: (item?: WeeklyPlannerLibraryItemVM, dayIndex?: number) => void;
  /** Mueve una sesión existente a otro día de la semana. */
  onMoveSession?: (sessionId: string, targetDayIndex: number) => void;
  creating?: boolean;
  /** Items de la biblioteca de sesiones. */
  libraryItems?: WeeklyPlannerLibraryItemVM[];
  /** Sport seleccionado en la biblioteca. */
  selectedLibrarySportId?: string;
  /** Cambia el filtro de sport en la biblioteca. */
  onSelectLibrarySport?: (sportId: string) => void;
  /** Lista de deportes para el filtro de la biblioteca. */
  librarySportsList?: WeeklyPlannerLibrarySportVM[];
  /** Navega a la semana anterior. */
  onPrevPeriod?: () => void;
  /** Navega a la semana siguiente. */
  onNextPeriod?: () => void;
  /**
   * Tira una sesión de la semana. Lo dispara el propio planificador cuando se arrastra
   * una tarjeta fuera de las columnas de día y se confirma en el diálogo (o directamente,
   * si el usuario marcó "no volver a mostrar esta ventana").
   */
  onDiscardSession?: (sessionId: string) => void;
}
