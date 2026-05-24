// Re-export legacy. El contenido vive ahora en
// `features/account/api/queries/use-me-profile-query.ts` (TV-528).
// Se borra en TV-533.

export {
  getProfileDisplayName,
  getProfileFullName,
  getProfileInitials,
  ME_PROFILE_QUERY_KEY,
  prefetchMeProfile,
  useMeProfileQuery,
} from '@/features/account/api/queries/use-me-profile-query';
