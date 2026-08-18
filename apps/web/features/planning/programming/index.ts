// Sub-feature planning/programming — vista de programmingio del usuario.
//
// UN solo contrato de red: GET /activities/calendar (el único endpoint de programmingio que
// existe en el backend). Los nodos Day y Summary y el multi-programmingio se retiraron: no
// existen en el dominio. Todo lo agregado se deriva en cliente desde `lib/programming-derive`.
export * from './api/contracts/programming-view.contract';
export * from './api/queries';
export {
  NO_SEASON_KEY,
  buildDayDetail,
  dedupeEvents,
  eventDateISO,
  eventStartInstant,
  eventsOfSeason,
  groupEventsByDay,
  groupEventsBySeason,
  toChipStatus,
} from './lib/programming-derive';
// Capa UI (split view/container): el view es puro (B8); el container cablea contrato.
// El page renderiza el container.
export type {
  ProgrammingApiSync,
  ProgrammingViewProps,
  ProgrammingViewTab,
  ProgrammingSport,
  ProgrammingSportGlyph,
  ProgrammingMonthGrid,
  ProgrammingDayCell,
  ProgrammingDayChip,
  ProgrammingDayDetailVM,
  ProgrammingDaySessionVM,
  ProgrammingLoadLevel,
} from './components/programming-view-props';
export { ProgrammingContainer } from './components/programming-container';
// Pestañas de detalle de actividad. Se exportan porque la capa de composición
// (`components/sesiones/*`) las reutiliza en el editor de sesión del planificador: son el
// MISMO contenido, y duplicarlo garantizaría que las dos copias se separen con el tiempo.
export { SessionDetailGraficaTab } from './components/session-detail-tabs/session-detail-grafica-tab';
export { SessionDetailMaterialTab } from './components/session-detail-tabs/session-detail-material-tab';
export { SessionDetailPerformanceTab } from './components/session-detail-tabs/session-detail-performance-tab';
export { SessionDetailSocialTab } from './components/session-detail-tabs/session-detail-social-tab';
export { SessionDetailTrayectoTab } from './components/session-detail-tabs/session-detail-trayecto-tab';
