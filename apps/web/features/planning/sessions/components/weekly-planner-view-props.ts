// figma-frame: 18308-12948 (node actualizado para Planificador Semanal con Grid + Biblioteca)
// weekly-planner-view-props.ts — contrato visual del planificador semanal de sesiones.

/** Unidad de navegación de las flechas: la que se esté viendo. */
export type PlannerPeriodUnit = 'week' | 'month';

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
  /** Carga total Carga del día. */
  load?: number;
}

export interface WeeklyPlannerSessionItemVM {
  id: string;
  title: string;
  time: string;
  detail: string;
  /** Etiqueta del estado canónico (Borrador · Confirmada · Completada · Saltada). */
  statusLabel: string;
  /** Índice del día de la semana (0=lunes…6=domingo) dentro de la semana visible. */
  dayIndex: number;
  /**
   * Fecha real de la sesión (YYYY-MM-DD). La vista de MES casa por fecha: con `dayIndex`
   * a secas, una sesión del miércoles se pintaba en los cinco miércoles del mes.
   */
  date?: string;
  /** Sport ID para icono y color. */
  sportId?: string;
  /** Carga del día en minutos (el contrato aún no expone Carga · docs/BACKEND_GAPS.md § G1). */
  load?: number;
  /** Si true, la sesión muestra un botón "Play" indicando que se puede iniciar/programar. */
  isPlayable?: boolean;
  /** Tridimensional Load Breakdown (SIKU) */
  neuromuscularLoad?: number;
  cardiovascularLoad?: number;
  metabolicLoad?: number;
}

export interface WeeklyPlannerLibraryItemVM {
  id: string;
  title: string;
  detail: string;
  sportId?: string;
  colorHex?: string | null;
}

export interface WeeklyPlannerLibrarySportVM {
  id: string;
  label: string;
  sportId: string;
  colorHex?: string | null;
}

// La temporada activa NO entra aquí: la manda el selector del top-nav (sub-nav de la
// sección Temporada) y el planificador solo pinta lo que le llega del slug de la ruta.
export interface WeeklyPlannerViewProps {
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
  /**
   * Alta de sesión. `dayIndex` la sitúa en la semana visible; `dateISO` la sitúa en una
   * fecha exacta y es lo que usa la vista de mes, donde el día de la semana no basta.
   */
  onCreateSession?: (
    item?: WeeklyPlannerLibraryItemVM,
    dayIndex?: number,
    dateISO?: string,
  ) => void;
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
  /**
   * Navega al periodo anterior. La vista dice en qué unidad está mirando: en semanal salta
   * 7 días; en mensual, un mes entero (si no, en el mes hay que pulsar cuatro veces para
   * que la rejilla cambie de mes).
   */
  onPrevPeriod?: (unit: PlannerPeriodUnit) => void;
  /** Navega al periodo siguiente. Misma unidad que `onPrevPeriod`. */
  onNextPeriod?: (unit: PlannerPeriodUnit) => void;
  /**
   * Fecha ISO (YYYY-MM-DD) del lunes de la semana visible. La vista de MES la usa para
   * saber qué mes pintar y para dar a cada celda su fecha real: sin esto, el grid mensual
   * solo puede razonar en días de la semana y una sesión aparece en las 5 celdas de su
   * columna.
   */
  monthAnchorISO?: string;
  /**
   * Sesiones del MES al que pertenece la semana visible. La vista de mes no puede usar
   * `sessions` (que son solo las de la semana) sin volver a inventarse el reparto por día
   * de la semana.
   */
  monthSessions?: WeeklyPlannerSessionItemVM[];
  /**
   * Mueve una sesión a una FECHA concreta (vista de mes). Es distinto de `onMoveSession`,
   * que mueve dentro de la semana visible por índice de día.
   */
  onMoveSessionToDate?: (sessionId: string, dateISO: string) => void;
  /**
   * Tira una sesión de la semana. Lo dispara el propio planificador cuando se arrastra
   * una tarjeta fuera de las columnas de día y se confirma en el diálogo (o directamente,
   * si el usuario marcó "no volver a mostrar esta ventana").
   */
  onDiscardSession?: (sessionId: string) => void;
}
