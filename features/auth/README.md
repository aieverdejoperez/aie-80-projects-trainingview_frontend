# `features/auth/`

Feature bounded: todo lo relacionado con autenticación de usuario — login, register, recovery, magic-link, SSO, 2FA, verificación de email, sesiones y cambio de contraseña.

## Layout

```text
features/auth/
├── api/
│   ├── contracts/<endpoint>.contract.ts    Esquemas Zod + funciones tipadas (1 por endpoint)
│   ├── mocks/                              Handlers MSW
│   └── queries/use-<thing>-mutation.ts     Hooks TanStack (useLogin, useMagicLink, useRecovery…)
├── components/
│   ├── <screen>-view.tsx                   ⭐ Visual puro (props in / events out)
│   ├── <screen>-container.tsx              Wiring (state + mutation + router + analytics)
│   └── <screen>-view.test.tsx              Test del view con props mock
├── pages/<screen>-page.tsx                 Composición a nivel de ruta
├── store.ts                                Estado cliente de auth (re-exports legacy)
├── index.ts                                Barrel público
└── README.md                               Estás aquí
```

## Estado de migración (Fase 2A · TV-526)

| Componente | Origen legacy | Destino canónico | Estado |
|---|---|---|---|
| `LoginForm` | `components/auth/login-form.tsx` | `features/auth/components/login-{view,container}.tsx` | ✅ TV-531 |
| `MagicLinkForm` | `components/auth/magic-link-form.tsx` | `features/auth/components/magic-link-{view,container}.tsx` | ✅ TV-547 |
| `RecoveryRequestForm` | `components/auth/recovery-request-form.tsx` | `features/auth/components/recovery-request-{view,container}.tsx` | ✅ TV-548 |
| `RecoveryConfirmForm` | `components/auth/recovery-confirm-form.tsx` | `features/auth/components/recovery-confirm-{view,container}.tsx` | ✅ TV-548 |
| `TwoFaForm` | `components/auth/two-fa-form.tsx` | `features/auth/components/two-fa-{view,container}.tsx` | ⏳ TV-549 |
| `VerifyEmailForm` | `components/auth/verify-email-form.tsx` | `features/auth/components/verify-email-{view,container}.tsx` | ⏳ TV-550 |
| `RegisterForm` (3 steps) | `components/auth/register-step{1,2,3}.tsx` | `features/auth/components/register-step{1,2,3}-{view,container}.tsx` | ⏳ TV-551 |
| `RegisterSso` | `components/auth/register-sso.tsx` | `features/auth/components/register-sso-{view,container}.tsx` | ⏳ TV-551 |
| `LoginSso` | `components/auth/login-sso.tsx` | inline en `login-view.tsx` como `<SsoBlock>` | ✅ TV-531 |
| `PasswordStrength` | `components/auth/password-strength.tsx` | `features/auth/components/password-strength.tsx` | ⏳ TV-552 |
| `RoleSelect` | `components/auth/role-select.tsx` | `features/auth/components/role-select.tsx` | ⏳ TV-552 |
| `PromoToggle` | `components/auth/promo-toggle.tsx` | `features/auth/components/promo-toggle.tsx` | ⏳ TV-552 |
| `AuthSplitShell` | `components/auth/auth-split-shell.tsx` | `features/auth/pages/auth-shell.tsx` | ⏳ TV-552 |

`features/auth-admin/` (login operador del backoffice) será una feature hermana cuando empiece la migración del backoffice.

## Patrón a seguir al migrar cada componente

Mira `features/auth/components/login-{view,container}.tsx` como template canónico. Cada componente migrado DEBE:

1. **Split view/container:**
   - `<x>-view.tsx`: solo `'use client'` + JSX + tokens + primitivas `@/shared/ui`. **Cero** imports de `api/`. Enforced por `npm run boundaries:audit` (regla B8).
   - `<x>-container.tsx`: `useState` + hooks de `../api/queries` + side effects (router, analytics, query invalidation).
2. **Primitivas:** usar `Button`, `Input`, `FormField`, `Card`, `Text`, `Alert` desde `@/shared/ui`. Nunca `<button>` o `<input>` crudo.
3. **Forms:** `useTypedForm({ schema, eventId, defaultValues, onSubmit })`. `useForm` directo está banneado.
4. **Eventos:** cada `<Button>` declara un `eventId: EventId` tipado. Registro en `@/shared/analytics/events.ts`.
5. **Contracts:** importar desde `../api/contracts` (relativo dentro de la feature) — nunca de `@/lib/api/contracts/...`.
6. **Mutations:** crear hook en `../api/queries/use-<thing>-mutation.ts` (TanStack). El container consume el hook; el view nunca.

## Cierre de migración (checklist por componente)

1. Crear `<x>-view.tsx` + `<x>-container.tsx` + `<x>-view.test.tsx` (props mock, sin MSW).
2. Crear hook `use-<x>-mutation.ts` (o query) si aún no existe.
3. Crear `<x>-page.tsx` en `pages/` con composición a nivel de ruta.
4. Actualizar `features/auth/index.ts` con los nuevos exports.
5. Actualizar `app/(auth)/<route>/page.tsx` para importar del barrel:
   ```tsx
   import { TwoFaPage } from '@/features/auth';
   export default TwoFaPage;
   ```
6. **Borrar** el archivo legacy bajo `components/auth/`.
7. Actualizar esta tabla de estado (marcar ✅ + TV-NNN).
8. Verificar `npm run audit:all` exit 0 y tests verdes.

## Convenciones del feature

- **Anti-enumeration:** los flujos públicos (recovery, magic-link) siempre responden 200 al usuario aunque el email no exista. La capa contract devuelve `{ ok: true }` independientemente del estado real.
- **Mock email prefixes:** `blocked@`, `wrong@`, `ratelimit@`, `2fa@` fuerzan distintas branches en MSW. Códigos `000000` / `111111` para 2FA inválido/caducado.
- **Logout:** siempre via server route `/logout` (borra cookies y redirige). Ningún componente borra estado de auth directamente.
- **Tokens:** `getAccessToken()` es el único lector. Refresh vive en `apiClient.afterResponse`.
