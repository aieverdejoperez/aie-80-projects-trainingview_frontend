// Sub-feature planning/activities — actividades (configurar, programar, catálogo,
// resultado R12/TV-863).
export * from './api/contracts/activities.contract';
export * from './api/contracts/activity-result.contract';
export * from './api/contracts/sports-disciplines.contract';
export * from './api/queries';
// Capa UI (split view/container): el view es puro (B8); el container cablea el
// catálogo local + contrato. El page renderiza el container.
export type {
  ActivitiesApiSync,
  ActivitiesCatalogViewProps,
} from './components/activities-catalog-view-props';
export { ActivitiesCatalogContainer } from './components/activities-catalog-container';
