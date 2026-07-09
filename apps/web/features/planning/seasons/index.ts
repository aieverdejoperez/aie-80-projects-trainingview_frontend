// Sub-feature planning/seasons — Temporada (Season) + Planificación (Plan).
// Doctrina Temporada≠Planificación (docs/SEASON_PLANNING_MODEL.md).
export * from './api/contracts/_shared';
export * from './api/contracts/season-list.contract';
export * from './api/contracts/season-create.contract';
export * from './api/contracts/season-actions.contract';
export * from './api/contracts/plan-detail.contract';
export * from './api/contracts/plan-versions.contract';
export * from './api/queries';
// Capa UI (split view/container): el view es puro (B8); el container cablea store +
// contrato. El page renderiza el container.
export type {
  SeasonRow,
  SeasonAthleteOption,
  SeasonsViewProps,
} from './components/seasons-view-props';
export type { SeasonDetailViewProps } from './components/season-detail-view-props';
export { SeasonsContainer } from './components/seasons-container';
export { SeasonDetailContainer } from './components/season-detail-container';
export { NewSeasonModal } from './components/new-season-modal';
export type { NewSeasonModalProps } from './components/new-season-modal';
// Store del creator — consumido también fuera del feature (selector de temporada
// de la sub-nav en components/nav/top-nav.tsx).
export { usePlanningCreatorStore } from './store';
// Slug de temporada (/season/<seasonSlug>/…) + puente legacy sin slug.
export {
  SEASON_SLUG_TOKEN,
  buildSeasonSlug,
  extractSeasonSubpath,
  replaceSeasonSlugInPathname,
  resolveSeasonIdFromSlug,
  withSeasonSlug,
} from './lib/season-slug';
export { SeasonPathRedirect } from './components/season-path-redirect';
export { SeasonsToPlanRedirect } from './components/seasons-to-plan-redirect';
