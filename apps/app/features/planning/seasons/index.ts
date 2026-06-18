// Sub-feature planning/seasons — periodización (temporadas, planning board).
export * from './api/contracts/_shared';
export * from './api/contracts/planning-list.contract';
export * from './api/contracts/planning-create.contract';
export * from './api/contracts/planning-detail.contract';
export * from './api/contracts/planning-actions.contract';
export * from './api/queries';
// Capa UI (split view/container): el view es puro (B8); el container cablea store +
// contrato. El page renderiza el container.
export type {
  SeasonsApiSync,
  SeasonsPlanningSummary,
  SeasonsViewProps,
} from './components/seasons-view-props';
export { SeasonsContainer } from './components/seasons-container';
