// Sub-feature planning/sessions — sesiones de entrenamiento / editor.
export * from './api/contracts/sessions.contract';
export * from './api/queries';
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
