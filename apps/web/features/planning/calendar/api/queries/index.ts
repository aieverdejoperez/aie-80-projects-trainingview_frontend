// planning/calendar — TanStack Query hooks (barrel).
//
// Solo queda la query del ÚNICO endpoint real de calendario. Los hooks de multi-calendario
// (`useCalendarsQuery` + CRUD) y los de los nodos Day/Summary se retiraron con sus
// contratos: llamaban a rutas que el backend no tiene ni tendrá.
export { useCalendarViewQuery } from './use-calendar-view';
export {
  useActivityVisibilityQuery,
  useSetActivityVisibilityMutation,
} from './activity-visibility.queries';
