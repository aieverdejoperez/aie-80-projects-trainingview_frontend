// Auth TanStack Query hooks — barrel.
//
// Cada hook vive en su propio archivo (`use-*.ts`). Parte del vertical
// slicing iniciado en TV-526 / TV-528.

export * from './use-current-user-query';
export { useLoginMutation } from './use-login-mutation';
export type { UseLoginMutationOptions } from './use-login-mutation';
export { useMagicLinkMutation } from './use-magic-link-mutation';
export type { UseMagicLinkMutationOptions } from './use-magic-link-mutation';
