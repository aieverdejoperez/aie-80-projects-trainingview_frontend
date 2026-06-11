# Documentación funcional — Recovery (/es/auth/recovery)

> Ticket: TV-627 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(auth)/auth/recovery/page.tsx`, `features/auth/pages/recovery-request-page.tsx`, `features/auth/components/recovery-request-container.tsx`, `features/auth/components/recovery-request-view.tsx`, `features/auth/api/contracts/recovery.contract.ts`, `features/auth/api/queries/use-recovery-request-mutation.ts`

## Funciones

- Paso único de solicitud de recuperación (frame Figma R01.C16): un solo campo **Email** (`type="email"`, `autoComplete="email"`, requerido) con hint debajo.
- Botón primario de envío (texto desde diccionario `RECOVERY_DICTIONARIES`).
- Enlace **"Volver a iniciar sesión"** hacia login.
- Dos estados de pantalla controlados por el flag `sent`:
  - **Formulario** (`sent === false`): título, subtítulo, campo email + hint, botón, posible `Alert` de error de servidor.
  - **Confirmación anti-enum** (`sent === true`): título y cuerpo de "enviado" + enlace de vuelta a login. Se muestra el **mismo mensaje exista o no la cuenta**.
- Validación cliente con `AuthRecoveryRequestSchema` (email válido); error inline en el campo (`emailError`).
- Layout split-hero responsive (móvil apilado, `lg` 50/50): hero "Recupera tu acceso" con `BrandLockup`, pill, titular y lead (solo desktop); panel derecho con la tarjeta.

## Propósito

Permitir a un usuario que ha olvidado su contraseña iniciar el proceso de restablecimiento sin filtrar si una dirección de email está registrada (diseño anti-enumeración). Es el primer tramo del flujo de reseteo; el segundo tramo (fijar nueva contraseña) ocurre tras pulsar el enlace con token del email.

## Comportamiento esperado

1. El usuario introduce su email y envía el formulario.
2. El container valida con `AuthRecoveryRequestSchema.safeParse`. Si falla, muestra `emailError` y aborta.
3. Si es válido, dispara `useRecoveryRequestMutation` → `recoveryRequestRequest` → `POST auth/forgot-password` con `{ email }`.
4. En éxito: **no navega**. Pone `sent = true` (muestra la confirmación anti-enum) y emite track `auth.password.recovery`. El backend responde siempre 200 con la misma forma exista o no la cuenta; el enlace de recuperación viaja por email.
5. En error de red/servidor: muestra `serverError` ("No hemos podido procesar la solicitud. Inténtalo de nuevo.") en un `Alert` tono danger, sin cambiar de estado.
6. El enlace del email lleva al flujo de verificación `/auth/recovery/verify/[token]` (contrato `recovery-verify.contract.ts`), donde el usuario fija la nueva contraseña — pantalla separada, fuera de este doc.

## Conexiones

- **Endpoint principal**: `POST auth/forgot-password` (contrato `recovery.contract.ts` → `recoveryRequestRequest`). Request `AuthRecoveryRequestSchema` `{ email }`. Respuesta `AuthRecoveryRequestResponseSchema` `{ sent: true, cooldown_seconds }` (acepta `cooldown_seconds` o `cooldownSeconds`).
- **Continuación del flujo**: enlace por email → `/es/auth/recovery/verify/[token]` (contratos `recovery-verify.contract.ts`, `use-verify-reset-token-query.ts`, `use-reset-password-with-token-mutation.ts`).
- **Navegación saliente**: `ROUTES.auth.login()` → `/es/auth/login` ("Volver a iniciar sesión", presente en ambos estados).
- **Analytics**: evento `auth.password.recovery` (en éxito y como `eventId` del botón de envío).

## Estado actual

- **Construido y funcional**: pantalla de solicitud completa con split view/container (TV-548, Fase 2A de migración UI auth), branding v2 responsive, validación cliente, estados formulario/enviado, anti-enumeración y manejo de error de servidor. El view mantiene el contrato de props original.
- **Backend real**: el flujo forgot/reset password está implementado en el backend (`auth/forgot-password` + reset con token), según la integración auth del repo.
- **Pendiente / observación**: el flujo de recuperación es de dos tramos; este doc cubre solo el paso de solicitud (`/auth/recovery`). El tramo de fijar nueva contraseña (`/auth/recovery/verify/[token]`) tiene sus propios componentes y contratos y debería documentarse por separado si se requiere.
