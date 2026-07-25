// Sub-feature planning/sessions — sesiones de entrenamiento / editor.
export * from './api/contracts/sessions.contract';
export * from './api/queries';
// Alta de sesión: valores por defecto del cuerpo del POST (los usa la página, que
// es quien resuelve el identificador de temporada).
export {
  NEW_SESSION_DEFAULT_SPORT_ID,
  NEW_SESSION_DEFAULT_TIME,
  buildNewSessionRequest,
  todayIso,
} from './lib/new-session';
// Capa UI (split view/container): el view es puro (B8); el container cablea store +
// contrato. El page renderiza el container.
export type {
  SessionApiSync,
  SessionEditorViewProps,
} from './components/session-editor-view-props';
export { SessionEditorContainer } from './components/session-editor-container';
export { SessionsEmptyState } from './components/sessions-empty-state';
export { SessionAssistantContainer } from './components/session-assistant-container';
export { WeeklyPlannerContainer } from './components/weekly-planner-container';
export { WeeklyPlannerView } from './components/weekly-planner-view';
