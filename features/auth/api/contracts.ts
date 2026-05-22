// Auth API contracts — public surface of the feature.
//
// During the migration this file re-exports from the legacy location to keep
// every existing import working (`@/lib/api/contracts/auth.contract`). Once
// PR #12 sweeps the legacy folder, the schemas move physically into this file.
//
// New code should import from `@/features/auth/api/contracts` (or
// `@/features/auth` barrel), NOT from `@/lib/api/contracts/auth.contract`.

export * from '@/lib/api/contracts/auth.contract'
