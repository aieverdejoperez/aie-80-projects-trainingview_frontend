// figma-frame: 18927-37670
// weekly-planner-view-props.ts — contrato visual del planificador semanal de sesiones.
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `weekly-planner-view.tsx` sin pisar este contrato (guard B10).
// Tipos VM propios: el view nunca importa contratos de api/ (guard B8); el
// container mapea TrainingSessionSummary / SeasonListItem → estos VM.

export interface WeeklyPlannerSeasonOption {
  id: string;
  name: string;
  slug: string;
}

export interface WeeklyPlannerNextSessionVM {
  title: string;
  /** Línea de metadatos ya formateada (fecha • hora • duración). */
  meta: string;
}

export interface WeeklyPlannerLoadVM {
  label: string;
  done: string;
  hint: string;
  /** 0–100, ancho de la barra de progreso. */
  percent: number;
}

export interface WeeklyPlannerSessionItemVM {
  id: string;
  title: string;
  time: string;
  detail: string;
  /** Etiqueta del estado canónico (Borrador · Confirmada · Completada · Saltada). */
  statusLabel: string;
}

export interface WeeklyPlannerViewProps {
  currentSeasonName: string;
  seasons: WeeklyPlannerSeasonOption[];
  nextSession: WeeklyPlannerNextSessionVM | null;
  load: WeeklyPlannerLoadVM | null;
  sessions: WeeklyPlannerSessionItemVM[];
  /** Índice del día actual en la fila L–D (0=lunes … 6=domingo). */
  todayIndex: number;
  /** Sesión abierta en el editor. */
  selectedSessionId?: string | null;
  /** Abre una sesión del listado en el editor. */
  onSelectSession?: (id: string) => void;
  /** Alta de sesión (POST training-sessions) + navegación al editor. */
  onCreateSession?: () => void;
  creating?: boolean;
}
