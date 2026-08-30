// Sub-feature planning/seasons — Temporada (Season) + Planificación (Plan).
// Doctrina Temporada≠Planificación (docs/SEASON_PLANNING_MODEL.md).
export * from './api/contracts/_shared';
export * from './api/contracts/season-list.contract';
export * from './api/contracts/season-create.contract';
export * from './api/contracts/season-actions.contract';
export * from './api/contracts/season-visibility.contract';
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

export { SeasonsContainer } from './components/seasons-container';
// Contenedor del LISTADO (lo monta SeasonsContainer en su rama sin slug).
export { SeasonsListContainer } from './components/seasons-list';

export { NewSeasonModal } from './components/new-season-modal';
export type { NewSeasonModalProps } from './components/new-season-modal';
export { DeleteSeasonModal } from './components/delete-season-modal';
export type { DeleteSeasonModalProps } from './components/delete-season-modal';

// Store de TEMPORADAS (identidad: lista del servidor + activa) — F2. Lo consumen
// el top-nav (selector), el layout del slug y los enlaces con slug de temporada.
export {
  DEFAULT_SEASON_ID,
  useActiveSeason,
  useHydrateSeasons,
  useOwnedSeasons,
  useSeasonStore,
  useSeasonsHydrated,
  useSubjectActiveSeason,
  useSubjectSeasons,
} from './season-store';
export { SeasonEmptyState } from './components/season-empty-state';
export type { SeasonRef, SeasonStoreState } from './season-store';
// Store del creator (ÁRBOL editable, localStorage) — consumido también por SIKU S3.
export { usePlanningCreatorStore } from './store';
// Slug de temporada (/season/<seasonSlug>/…) + puente legacy sin slug.
export {
  SEASON_SLUG_TOKEN,
  buildSeasonSlug,
  extractSeasonSubpath,
  extractSlugHash,
  replaceSeasonSlugInUrl,
  replaceSeasonSlugInPathname,
  resolveSeasonIdFromSlug,
  withSeasonSlug,
} from './lib/season-slug';
export { SeasonPathRedirect } from './components/season-path-redirect';
export { SeasonsToPlanRedirect } from './components/seasons-to-plan-redirect';
