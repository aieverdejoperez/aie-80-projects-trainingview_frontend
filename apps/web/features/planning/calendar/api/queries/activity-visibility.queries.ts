// API/query boundary for VP-03. Kept as a named module so consumers can use the
// same visibility root as season and planification without importing another feature.
export {
  TRAINING_VISIBILITY_KEY,
  activityVisibilityKey,
  useActivityVisibilityQuery,
  useSetActivityVisibilityMutation,
} from './use-activity-visibility';
