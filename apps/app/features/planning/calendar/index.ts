// Sub-feature planning/calendar — vista de calendario (multi-calendario, visión Martí).
export * from './api/contracts/calendar-view.contract';
export * from './api/contracts/calendars.contract';
export * from './api/contracts/calendar-summary.contract';
export * from './api/queries';
// Capa UI (split view/container): el view es puro (B8); el container cablea contrato.
// El page renderiza el container.
export type {
  CalendarApiSync,
  CalendarViewProps,
  CalendarBlockGroup,
  CalendarBlockEvent,
  CalendarSummaryVM,
  CalendarOption,
} from './components/calendar-view-props';
export { CalendarContainer } from './components/calendar-container';
