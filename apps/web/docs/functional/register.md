# Documentación funcional — Register (/es/auth/sign-up)

> Ticket: TV-626 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(auth)/auth/sign-up/page.tsx`, `features/auth/pages/register-page.tsx`, `features/auth/components/register-container.tsx`, `features/auth/components/register-view.tsx`, `features/auth/components/register-schema.ts`, `features/auth/components/promo-toggle.tsx`, `features/auth/components/password-strength.tsx`, `features/auth/api/contracts/register.contract.ts`, `features/auth/api/contracts/validate-promo.contract.ts`, `features/auth/api/queries/use-register-mutation.ts`

## Funciones

- Paso 1 del wizard de registro (frame Figma R01.C07). Formulario gestionado con `useTypedForm` (`@/shared/forms`) sobre `RegisterFormSchema`.
- Campos: **Usuario/nombre** (`username`, 3–40 chars), **Email**, **Contraseña** (8–128 chars) con toggle mostrar/ocultar e indicador de fuerza (`password-strength.tsx`, niveles weak/fair/good/strong), **Confirmar contraseña** (debe coincidir).
- Selector de **intención inicial** (`intent`): `athlete` / `pro` / `business`. Se pre-rellena desde el query param `?intent=` si es uno de esos tres valores.
- Bloque **código promocional** (`promo-toggle.tsx`): toggle entre cupón (`coupon`) y licencia (`license`), con validación contra backend; el promo aplicado se guarda como `AppliedPromo`.
- Checkboxes legales: **aceptar términos** (`accepted_terms`, obligatorio `true`) y **aceptar privacidad** (`accepted_privacy`, obligatorio `true`); checkbox opcional **marketing** (`marketing_opt_in`).
- SSO con 4 proveedores (google, apple, microsoft, facebook), cada uno con estado de carga propio (`ssoLoading`).
- Botón de envío con estado `submitting`, enlace de pie **"¿Ya tienes cuenta? Inicia sesión"**.
- Todos los textos vienen del diccionario `REGISTER_DICTIONARIES` vía `useDict` (localizados); el objeto `texts: RegisterTexts` se arma en el container y se pasa al view.

## Propósito

Captar nuevos usuarios y crear su cuenta en menos de un paso de formulario, dirigiendo después a la verificación de email. Aplica la regla de negocio RN-A-000: **todos los usuarios nacen `athlete`**; `initial_intent` solo guía el onboarding sugerido, no asigna rol. Los upgrades de rol son post-registro vía Settings.

## Comportamiento esperado

1. El usuario rellena el formulario; `useTypedForm` valida con `RegisterFormSchema` (username 3–40, email válido, password 8–128, confirmación coincidente, términos y privacidad marcados).
2. Al enviar, el container llama `registerMutation.mutateAsync` → `registerRequest` → `POST auth/register`. El body backend se normaliza a camelCase: `username` (deriva de username/full_name/local-part del email si falta), `email`, `password`, `initialIntent`, `acceptedTerms: true`, `acceptedCommercialCommunications`.
3. En éxito: se persiste en `useRegisterStore` (`setInitialIntent`, `setAppliedPromo`, `setAfterRegister` con email, user_id, username, intent, promo y `verification_code`) y se redirige a `ROUTES.auth.signUp.verify()` (paso de verificación de email).
4. En error, `normalizeApiError`:
   - Mapea `fieldErrors` del backend a errores de campo concretos (`username`, `email`, `password`, `password_confirm`, `accepted_terms`, `accepted_privacy`) vía `formApi.setError`.
   - Si `duplicate_email` / status `409` / `email_already_registered` → `errorKind = 'email_exists'` (**anti-enumeración**: el formulario NO revela si el email existe; el caso duplicado se maneja server-side con 201 idéntico + aviso al dueño).
   - Resto → `errorKind = 'generic'` con mensaje del diccionario.
5. SSO: `handleSso(provider)` → `ssoStartRequest({ provider, intent: 'register', initial_intent })` → `window.location.href = redirect_url`. Si falla, error genérico y se limpia el loading.
6. La verificación inline de disponibilidad de email se eliminó deliberadamente por seguridad (anti-enum, RN-01-004).

## Conexiones

- **Endpoint principal**: `POST auth/register` (contrato `register.contract.ts` → `registerRequest`). Request `AuthRegisterRequestSchema` con refines: contraseñas coinciden + al menos username o full_name. Respuesta `AuthRegisterResponseSchema` → `{ user_id, email, verification_required: true, verification_code }`.
- **Promo**: `validate-promo.contract.ts` (`use-validate-promo-mutation.ts`) para validar cupón/licencia.
- **SSO**: `ssoStartRequest` (`sso.contract.ts`) → callback `/auth/login/sso`.
- **Navegación saliente**:
  - Éxito → `ROUTES.auth.signUp.verify()` → `/es/auth/sign-up/verify`.
  - Pie de formulario → `ROUTES.auth.login()` → `/es/auth/login`.
  - Subpáginas hermanas del wizard: `/auth/sign-up/verify`, `/auth/sign-up/welcome`, `/auth/sign-up/sso`.
- **Estado**: `useRegisterStore` (`lib/auth/register-store`) transporta los datos al paso de verificación.
- **Analytics**: `eventId: 'auth.register.submit'` (vía `useTypedForm`).

## Estado actual

- **Construido y funcional**: paso 1 del wizard con split view/container, validación cliente, indicador de fuerza de contraseña, bloque promo, manejo de errores con anti-enumeración, SSO start y persistencia hacia el paso de verificación. Migración inicial TV-176 + rebranding v2 (2026-06-01); el view incluye su propio shell (sin `AuthSplitShell` wrap).
- **Backend real**: `auth/register` está implementado (módulo `IdentityAccess`); el backend valida además fuerza zxcvbn ≥60 y unicidad de email.
- **Pendiente / mock-only**: validación de promo (cupón/licencia) y SSO golpean mocks transport-only del backend. El wizard tiene pasos adicionales (verify, welcome) documentados aparte; este doc cubre solo el paso 1.
