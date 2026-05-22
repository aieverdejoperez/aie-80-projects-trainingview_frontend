# `features/auth/`

Bounded feature: everything user-facing authentication — login, register, recovery, magic-link, SSO, 2FA enrollment, email verification, sessions, password change.

## Layout

```
features/auth/
├── api/
│   ├── contracts.ts       Zod schemas + typed call functions (Login, Register, SSO, …)
│   └── queries.ts         TanStack hooks (useAuthMeQuery, prefetchAuthMe)
├── components/            Feature components consuming primitives from @/shared/ui
│   └── login-form.tsx     ⭐ Canonical reference. Other forms follow this shape.
├── pages/                 Route composition. The app/ router renders these.
│   └── login-page.tsx
├── store.ts               Auth client state re-exports (legacy location for now)
├── index.ts               Public barrel — only re-exports here cross feature boundaries
└── README.md              You are here
```

## Migration status

| Component | Current location | Target | Status |
|---|---|---|---|
| `LoginForm` | `components/auth/login-form.tsx` (301 lines) | `features/auth/components/login-form.tsx` | ✅ New canonical version landed |
| `RegisterForm` (3 steps) | `components/auth/register-step{1,2,3}.tsx` | `features/auth/components/register-form.tsx` | ⏳ |
| `MagicLinkForm` | `components/auth/magic-link-form.tsx` | `features/auth/components/magic-link-form.tsx` | ⏳ |
| `TwoFaForm` | `components/auth/two-fa-form.tsx` | `features/auth/components/two-fa-form.tsx` | ⏳ |
| `VerifyEmailForm` | `components/auth/verify-email-form.tsx` | `features/auth/components/verify-email-form.tsx` | ⏳ |
| `RecoveryRequestForm` + `RecoveryConfirmForm` | `components/auth/recovery-*.tsx` | `features/auth/components/` | ⏳ |
| `LoginSso` / `RegisterSso` | `components/auth/login-sso.tsx`, `register-sso.tsx` | inlined into `login-form.tsx` as `<SsoBlock>` | ✅ for login |
| `PasswordStrength` | `components/auth/password-strength.tsx` | `features/auth/components/password-strength.tsx` | ⏳ |
| `RoleSelect` | `components/auth/role-select.tsx` | `features/auth/components/role-select.tsx` | ⏳ |
| `PromoToggle` | `components/auth/promo-toggle.tsx` | `features/auth/components/promo-toggle.tsx` | ⏳ |
| `AuthSplitShell` | `components/auth/auth-split-shell.tsx` | `features/auth/pages/auth-shell.tsx` | ⏳ |

`features/auth-admin/` (backoffice operator login) will be a sibling feature when the backoffice migration lands.

## Pattern to follow when migrating each component

Look at `components/login-form.tsx` as the canonical template. Each migrated component MUST:

1. Use primitives from `@/shared/ui` (`Button`, `Input`, `FormField`, `Card`, `Text`). Never raw `<button>` / `<input>`.
2. Use `useTypedForm({ schema, eventId, defaultValues, onSubmit })` for forms — direct `useForm` is banned (PR #6 ESLint rule).
3. Declare a typed `eventId` on every Button. Events live in `@/shared/analytics/events.ts`.
4. Import contracts from `../api/contracts` (relative inside the feature) — never from `@/lib/api/contracts/...`.
5. Stay client-side only if interactivity demands it (`'use client'` at the file top). Server-side parts live in `pages/`.

## When the migration of a screen is complete

1. Delete the old file under `components/auth/`.
2. Update the `app/(auth)/<route>/page.tsx` to import from the feature barrel:
   ```tsx
   import { LoginPage } from '@/features/auth'
   export default LoginPage
   ```
3. Update this README's migration status table.
4. Add a Vitest test under `features/auth/tests/<name>.test.tsx` covering happy path + main error states.
