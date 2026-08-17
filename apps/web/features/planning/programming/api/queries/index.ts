// planning/programming — TanStack Query hooks (barrel).
//
// Solo queda la query del ÚNICO endpoint real de programmingio. Los hooks de multi-programmingio
// (`useProgrammingsQuery` + CRUD) y los de los nodos Day/Summary se retiraron con sus
// contratos: llamaban a rutas que el backend no tiene ni tendrá.
export { useProgrammingViewQuery } from './use-programming-view';
export {
  useActivityVisibilityQuery,
  useSetActivityVisibilityMutation,
} from './activity-visibility.queries';
