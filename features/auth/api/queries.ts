// Auth TanStack Query hooks.
//
// Re-export the existing `useAuthMe` query for now, and add new hooks here as
// the feature grows. Every TanStack hook for this feature lives in this file.

export {
  useAuthMeQuery,
  prefetchAuthMe,
  getAuthDisplayName,
  AUTH_ME_QUERY_KEY,
} from '@/lib/api/queries/auth-me.query'
