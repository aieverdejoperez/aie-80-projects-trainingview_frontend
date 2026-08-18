# Documentación funcional — Login (/es/auth/login)

> Ticket: TV-625 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(auth)/auth/login/page.tsx`, `features/auth/components/login-container.tsx`, `features/auth/components/login-view.tsx`, `features/auth/components/login-view-props.ts`, `features/auth/api/contracts/login.contract.ts`, `features/auth/api/contracts/_shared.ts`, `features/auth/api/queries/use-login-mutation.ts`, `features/auth/store.ts`

## Funciones

- Formulario de inicio de sesión con dos campos: **Usuario** (email, `type="email"`, `autoComplete="email"`) y **Contraseña** (`type="password"` con toggle mostrar/ocultar mediante iconos `Eye`/`EyeOff`).
- Checkbox **"Mantener sesión activa por 24h"** (`remember`, por defecto `false`).
- Botón primario **"Entrar ahora"** que envía el formulario (estado `loading` muestra `…` y `aria-busy`).
- Enlace **"¿Olvidaste tu contraseña?"** hacia recovery, y enlace **"Entrar con enlace mágico"** (solo visible en móvil).
- Bloque SSO **"o continúa con"** con 4 proveedores: `google`, `apple`, `microsoft`, `facebook` (componente `SocialButton`).
- Enlace de pie **"¿No tienes cuenta? Regístrate"** hacia sign-up.
- Validación cliente con Zod (`AuthLoginRequestSchema`): `email` formato email válido, `password` mínimo 1 carácter. Los errores de campo se pintan inline por campo (`emailError` / `passwordError`).
- Banner de error de servidor (`serverError`) traducido por locale; nunca expone el mensaje crudo del backend.
- Layout split-hero 50/50 (frame Figma R002.C001): hero izquierdo con foto de atleta, wordmark `BrandLockup`, titular "Supera tus límites." y pill "Performance"; panel derecho con el formulario. Responsive: en móvil se apila vertical con backdrop superior.

## Propósito

Permitir que un usuario existente acceda a su cuenta de TrainingView (plan, sesiones y datos) introduciendo credenciales o usando un proveedor SSO. Es el punto de entrada principal al área autenticada del producto.

## Comportamiento esperado

1. El usuario rellena email y contraseña y pulsa "Entrar ahora" (o envía el `<form>`).
2. El container valida con `AuthLoginRequestSchema.safeParse`. Si falla, mapea los issues a `emailError`/`passwordError` y aborta sin llamar a red.
3. Si es válido, dispara `useLoginMutation` → `loginRequest` → `POST auth/login` (body backend: `email`, `password`, `remember`, `initialIntent` por defecto `'athlete'`).
4. En éxito:
   - Si la respuesta trae `access_token`, se guarda en memoria vía `setAccessToken` (`features/auth/store.ts`).
   - Si `requires_2fa` es `true` (reto 2FA): track `auth.login.success {next:'2fa'}` y redirect a `ROUTES.auth.login.twoFa()` con `?challenge=<challenge_token>`.
   - Si no, invalida la query `AUTH_ME_QUERY_KEY` y redirige a `params.get('next')` o, en su defecto, a `ROUTES.app.home()`.
5. En error, `mapErrorCode` clasifica el código (`invalid_credentials`, `too_many_attempts`/`captcha_required`, `account_blocked`, o genérico/red) y `humanMessage` muestra el texto traducido del diccionario auth. Se emite track `auth.login.error {reason}`.
6. El toggle de contraseña (`showPassword`) es estado de UI local del view, no toca red.
7. SSO: al pulsar un proveedor se hace `ssoStartRequest({ provider, intent: 'login' })` y se redirige a `redirect_url`. Track `auth.login.submit {method:'sso'}`.

## Conexiones

- **Endpoint principal**: `POST auth/login` (contrato `login.contract.ts` → `loginRequest`). Respuesta validada por `AuthLoginResponseSchema` (`_shared.ts`): unión de `AuthSessionResponseSchema` (sesión válida, strict, camelCase) o `AuthTwoFaChallengeSchema` (reto 2FA, real cuando `auth` está activado y también servido por MSW en dev).
- **SSO**: `ssoStartRequest` (contrato `sso.contract.ts`) → redirige al callback `/auth/login/sso`.
- **Navegación saliente**:
  - `ROUTES.auth.recovery()` → `/es/auth/recovery` (¿Olvidaste tu contraseña?).
  - `ROUTES.auth.login.magicLink()` → `/es/auth/login/magic-link` (solo móvil).
  - `ROUTES.auth.signUp()` → `/es/auth/sign-up` (Regístrate).
  - `ROUTES.auth.login.twoFa()` → `/es/auth/login/2fa` (cuando hay reto 2FA).
  - Éxito → `ROUTES.app.home()` o el `next` de la query.
- **Sesión**: `setAccessToken` (token en memoria, regla de seguridad del repo), invalidación de `AUTH_ME_QUERY_KEY`.
- **Analytics**: eventos `auth.login.submit`, `auth.login.success`, `auth.login.error`, `auth.login.toggle_password`.

## Estado actual

- **Construido y funcional**: vista v2 (rediseño fiel a Figma R002.C001), container con wiring completo, validación Zod, mutación, manejo de errores traducidos, SSO start y ramificación 2FA. Patrón split view/container (piloto TV-531 del refactor TV-526), con contrato de props en `login-view-props.ts`.
- **Backend real**: el endpoint `auth/login` está implementado en el backend (módulo `IdentityAccess`); `AuthSessionResponseSchema` es el contrato canónico (5 campos camelCase, refresh en cookie httpOnly).
- **2FA login**: el reto 2FA (`AuthTwoFaChallengeSchema`) ya está alineado con backend + MSW. Cuando `NEXT_PUBLIC_REAL_APP_MODULES` incluye `auth`, el login puede devolver `requires2fa=true` y el container redirige a `/es/auth/login/2fa`; en dev offline, MSW sigue sirviendo el mismo envelope.
- **SSO**: sigue golpeando mocks transport-only del backend.
