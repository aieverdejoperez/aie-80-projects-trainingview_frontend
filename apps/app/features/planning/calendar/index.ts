// Sub-feature planning/calendar — vista de calendario (multi-calendario, visión Martí).
export * from './api/contracts/calendar-view.contract';
export * from './api/contracts/calendars.contract';
export * from './api/contracts/calendar-summary.contract';
export * from './api/contracts/calendar-day.contract';
export * from './api/queries';
// Capa UI (split view/container): el view es puro (B8); el container cablea contrato.
// El page renderiza el container.
export type {
  CalendarApiSync,
  CalendarViewProps,
  CalendarViewTab,
  CalendarOption,
  CalendarMonthGrid,
  CalendarDayCell,
  CalendarDayChip,
  CalendarDayDetailVM,
  CalendarDaySessionVM,
  CalendarLoadLevel,
  // Compat (modelo por bloque legacy): se conservan para no romper consumidores.
  CalendarBlockGroup,
  CalendarBlockEvent,
  CalendarSummaryVM,
} from './components/calendar-view-props';
export { CalendarContainer } from './components/calendar-container';
