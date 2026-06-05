// Sub-feature planning/calendar — vista de calendario.
export * from './api/contracts/calendar-view.contract';
export * from './api/queries';
// Capa UI (split view/container): el view es puro (B8); el container cablea store +
// contrato. El page renderiza el container.
export type { CalendarApiSync, CalendarViewProps } from './components/calendar-view-props';
export { CalendarContainer } from './components/calendar-container';
