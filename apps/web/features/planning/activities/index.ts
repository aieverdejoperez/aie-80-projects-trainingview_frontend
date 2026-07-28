// Sub-feature planning/activities — actividades (configurar, programar, catálogo,
// resultado R12/TV-863).
export * from './api/contracts/activities.contract';
export * from './api/contracts/activity-result.contract';
// El catálogo deportivo YA NO se re-exporta aquí: es dato de referencia transversal
// y vive en `@/shared/sports-catalog` (B1 impedía que otras features lo importaran
// desde esta feature). Los consumidores tiran del módulo compartido.
export * from './api/queries';
// Capa UI (split view/container): el view es puro (B8); el container cablea el
// catálogo local + contrato. El page renderiza el container.
export type {
  ActivitiesApiSync,
  ActivitiesCatalogViewProps,
} from './components/activities-catalog-view-props';
export { ActivitiesCatalogContainer } from './components/activities-catalog-container';
