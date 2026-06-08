// Auth TanStack Query hooks — barrel.
//
// Cada hook vive en su propio archivo (`use-*.ts`). Parte del vertical
// slicing iniciado en TV-526 / TV-528.

export * from './use-current-user-query';
export { useLoginMutation } from './use-login-mutation';
export type { UseLoginMutationOptions } from './use-login-mutation';
export { useMagicLinkMutation } from './use-magic-link-mutation';
export type { UseMagicLinkMutationOptions } from './use-magic-link-mutation';
export { useRecoveryRequestMutation } from './use-recovery-request-mutation';
export type { UseRecoveryRequestMutationOptions } from './use-recovery-request-mutation';
export { useRecoveryConfirmMutation } from './use-recovery-confirm-mutation';
export type { UseRecoveryConfirmMutationOptions } from './use-recovery-confirm-mutation';
export { useVerifyResetTokenQuery, resetTokenQueryKey } from './use-verify-reset-token-query';
export type { UseVerifyResetTokenQueryOptions } from './use-verify-reset-token-query';
export { useResetPasswordWithTokenMutation } from './use-reset-password-with-token-mutation';
export type { UseResetPasswordWithTokenMutationOptions } from './use-reset-password-with-token-mutation';
export { useTwoFaVerifyMutation } from './use-two-fa-verify-mutation';
export type { UseTwoFaVerifyMutationOptions } from './use-two-fa-verify-mutation';
export { useTwoFaRecoveryMutation } from './use-two-fa-recovery-mutation';
export type { UseTwoFaRecoveryMutationOptions } from './use-two-fa-recovery-mutation';
export { useVerifyEmailMutation } from './use-verify-email-mutation';
export type { UseVerifyEmailMutationOptions } from './use-verify-email-mutation';
export { useResendVerificationMutation } from './use-resend-verification-mutation';
export type { UseResendVerificationMutationOptions } from './use-resend-verification-mutation';
export { useRegisterMutation } from './use-register-mutation';
export type { UseRegisterMutationOptions } from './use-register-mutation';
export { useValidatePromoMutation } from './use-validate-promo-mutation';
export type { UseValidatePromoMutationOptions } from './use-validate-promo-mutation';
export { useLogoutMutation } from './use-logout-mutation';
export type { UseLogoutMutationOptions } from './use-logout-mutation';
