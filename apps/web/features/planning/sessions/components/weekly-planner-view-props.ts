// figma-frame: 18927-37670
// weekly-planner-view-props.ts — contrato visual del planificador semanal de sesiones.
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `weekly-planner-view.tsx` sin pisar este contrato (guard B10).

export interface WeeklyPlannerViewProps {
  /** Sesiones de la semana (tipo provisional hasta cablear el contrato real de Session). */
  sessions: unknown[];
  seasonSlug: string;
}
