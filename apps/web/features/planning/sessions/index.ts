// Sub-feature planning/sessions — sesiones de entrenamiento / editor.
// El contrato de sesiones RE-EXPORTA el modelo de ámbito (personal vs grupo,
// procedencia, sobrescritura, exclusión), así que con este `export *` ya sale todo.
// Volver a exportar `session-scope.contract` aquí dejaría los mismos nombres entrando
// por dos caminos, que es como se consiguen los `export *` ambiguos.
export * from './api/contracts/sessions.contract';
// Lo que el contrato no re-exporta porque sólo lo usa quien inspecciona una fila.
export {
  isGroupScoped,
  SessionExceptionKindSchema,
} from './api/contracts/session-scope.contract';
export type { SessionExceptionKind } from './api/contracts/session-scope.contract';
export * from './api/queries';
// Resolución del calendario de un atleta. Pura y sin red: la exporta la feature porque
// la capa de composición (`components/`) la necesita para previsualizar en cliente sin
// pedirle otra vuelta al backend.
export {
  type ResolvedSession,
  type ResolvedProvenance,
  type ScopedSessionRecord,
  type TrainingGroupMembership,
  listGroupSessionDeviations,
  resolveAthleteSessions,
  resolveGroupSessions,
} from './lib/resolve-athlete-sessions';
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
