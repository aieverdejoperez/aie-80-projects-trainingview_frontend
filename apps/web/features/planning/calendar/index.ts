// Sub-feature planning/calendar — vista de calendario del usuario.
//
// UN solo contrato de red: GET /activities/calendar (el único endpoint de calendario que
// existe en el backend). Los nodos Day y Summary y el multi-calendario se retiraron: no
// existen en el dominio. Todo lo agregado se deriva en cliente desde `lib/calendar-derive`.
export * from './api/contracts/calendar-view.contract';
export * from './api/queries';
export {
  NO_SEASON_KEY,
  buildDayDetail,
  buildSeasonSummary,
  dedupeEvents,
  eventDateISO,
  eventStartInstant,
  eventsOfSeason,
  groupEventsByDay,
  groupEventsBySeason,
  toChipStatus,
} from './lib/calendar-derive';
// Capa UI (split view/container): el view es puro (B8); el container cablea contrato.
// El page renderiza el container.
export type {
  CalendarApiSync,
  CalendarViewProps,
  CalendarViewTab,
  CalendarSport,
  CalendarSportGlyph,
  CalendarMonthGrid,
  CalendarDayCell,
  CalendarDayChip,
  CalendarDayDetailVM,
  CalendarDaySessionVM,
  CalendarLoadLevel,
  CalendarSeasonSummaryVM,
} from './components/calendar-view-props';
export { CalendarContainer } from './components/calendar-container';
// Pestañas de detalle de actividad. Se exportan porque la capa de composición
// (`components/sesiones/*`) las reutiliza en el editor de sesión del planificador: son el
// MISMO contenido, y duplicarlo garantizaría que las dos copias se separen con el tiempo.
export { SessionDetailGraficaTab } from './components/session-detail-tabs/session-detail-grafica-tab';
export { SessionDetailMaterialTab } from './components/session-detail-tabs/session-detail-material-tab';
export { SessionDetailPerformanceTab } from './components/session-detail-tabs/session-detail-performance-tab';
export { SessionDetailSocialTab } from './components/session-detail-tabs/session-detail-social-tab';
export { SessionDetailTrayectoTab } from './components/session-detail-tabs/session-detail-trayecto-tab';
