// Auth TanStack Query hooks — barrel.
//
// Cada hook vive en su propio archivo (`use-*.ts`). Esto es parte del
// vertical slicing iniciado en TV-526 / TV-528. Durante la migración
// también re-exportamos los hooks legacy de `lib/api/queries/` para no
// romper imports existentes.

// Legacy re-exports (se borran en TV-533 cuando todos los importadores
// apunten a `@/features/auth/api/queries`).
export {
  useAuthMeQuery,
  prefetchAuthMe,
  getAuthDisplayName,
  AUTH_ME_QUERY_KEY,
} from '@/lib/api/queries/auth-me.query';

// Hooks canónicos del feature.
export { useLoginMutation } from './use-login-mutation';
export type { UseLoginMutationOptions } from './use-login-mutation';
