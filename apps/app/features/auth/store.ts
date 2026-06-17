// Auth client store — re-export from legacy location during migration.
// Once PR #12 sweeps `lib/auth/`, the slice moves physically here.

export { useAuthStore } from '@/lib/auth/store';
export {
  getAccessToken,
  setAccessToken,
  getAccessTokenExpiresAt,
  clearAccessToken,
  clearAuthSession,
  setSessionFlag,
  getSessionFlag,
  clearSessionFlag,
} from '@/lib/auth/session';
export { refreshSession } from '@/lib/auth/refresh-session';
