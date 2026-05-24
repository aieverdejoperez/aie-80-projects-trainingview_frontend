// Re-export legacy. El contenido vive ahora en
// `features/auth/api/queries/use-current-user-query.ts` (TV-528).
// Se borra en TV-533.

export {
  AUTH_ME_QUERY_KEY,
  getAuthDisplayName,
  prefetchAuthMe,
  useAuthMeQuery,
} from '@/features/auth/api/queries/use-current-user-query';
