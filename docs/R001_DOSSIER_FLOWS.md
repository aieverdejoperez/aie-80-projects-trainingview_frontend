# R001 — DOSSIER de Flujos exhaustivos

> **Scope:** Bloque R001 (Landing pública + Auth + Registro + Recovery + Onboarding atleta R004 + acceso Dashboard /inicio R007).
> **Generado:** 2026-04-25 (basado en `auth.contract.ts`, `handlers.ts`, `middleware.ts` + R001_DOSSIER_DOCS/HANDOFF/FIGMA + Q&A canónicas).
> **Audiencia:** product · dev frontend · dev backend · QA · diseño · Jira.
> **Convención IDs flujos:** `FLW-<actor>-<from>-<action>` (snake_case).

---

## §1 — Tabla maestra (resumen)

Lectura: cada fila representa una transición discreta. Pre/post-condiciones se cruzan con §4. Edge cases en §3.

| ID | Actor | Acción | Entry | Frame chain | HTTP success | HTTP errors | Side-effect | Evento tracked |
|---|---|---|---|---|---|---|---|---|
| FLW-anon-landing-visit | visitante anónimo | Visita Landing | URL directa `/` (con/sin `?logout=1`) | C001 | 200 SSR | 500 | seed cookie `tv_mock_auth` · 301 `/help`→`/soporte` | `landing_view` |
| FLW-anon-landing-cta-register | visitante anónimo | Click CTA "Empieza gratis" | C001 Hero/Audiences/FinalCTA | C001 → C006 (R01.C06) | 200 | — | `router.push('/register')` | `cta_click {position}` |
| FLW-anon-landing-cta-login | visitante anónimo | Click "Iniciar sesión" | C001 TopBar/Footer | C001 → C001-Login (R01.C01) | 200 | — | `router.push('/login')` | `cta_click login` |
| FLW-anon-pricing-cta | visitante anónimo | Click CTA pricing card | C002 | C002 → R01.C06 (?plan=…) | 200 | — | `router.push('/register?plan=…')` | `pricing_cta {plan}` |
| FLW-anon-features-cta | visitante anónimo | Click "Pruébalo gratis 14 días Pro" | C003 | C003 → R01.C06 | 200 | — | `router.push('/register')` | `features_cta` |
| FLW-anon-faq-search | visitante anónimo | Buscar/filtrar FAQ | C004 | C004 (client-only) | n/a | — | `useState` filter + scroll | `faq_search {query}` |
| FLW-anon-faq-cta-contact | visitante anónimo | Click "¿No encuentras…?" | C004 footer | C004 → C005 | 200 | — | `router.push('/contact')` | `faq_cta_contact` |
| FLW-anon-contact-submit | visitante anónimo | Enviar mensaje contacto | C005 form | C005 → C005-success | 200 | 400 honeypot · 429 spam · 422 invalid | mock POST contact (deferred) | `contact_submit {reason}` |
| FLW-anon-cookie-accept-essentials | visitante anónimo | Aceptar cookies esenciales | C006 banner | C006 → dismiss | n/a | — | `tv_consent={essentials}` 1y SameSite=Lax · custom event `tv:consent-updated` | `cookie_consent {level=essential}` |
| FLW-anon-cookie-customize | visitante anónimo | Personalizar cookies | C006 → C007 | C006 → C007 modal | n/a | — | open modal | `cookie_customize_open` |
| FLW-anon-cookie-save-prefs | visitante anónimo | Guardar preferencias granulares | C007 modal | C007 → dismiss | n/a | — | `tv_consent={functional?, analytics?, marketing?}` | `cookie_consent {level=custom}` |
| FLW-anon-login-email-pwd-success | visitante anónimo | Login email+pwd válido | `/login` | R01.C01 → R07 `/inicio` | 200 `{user, token, requires_2fa:false}` | — | `setMockAuth(true)` · `useAuthStore.login(email)` · `router.push('/')` | `login_success {method=password}` |
| FLW-anon-login-email-pwd-error-401 | visitante anónimo | Login con `wrong@*` | `/login` | R01.C01 → R01.C01 (error state) | — | 401 `{error:invalid_credentials}` | set `errorKind` state · `<role=alert>` | `login_error {code=401}` |
| FLW-anon-login-email-pwd-error-429 | visitante anónimo | Login con `blocked@*` | `/login` | R01.C01 → R01.C01 (error state) | — | 429 `{error:account_blocked, retry_after_seconds:900}` | mostrar mensaje retry · disable CTA `retry_after_seconds` | `login_error {code=429}` |
| FLW-anon-login-email-pwd-requires-2fa | visitante anónimo | Login con `2fa@*` | `/login` | R01.C01 → R01.C04 `/login/2fa` | 200 `{requires_2fa:true, challenge_token}` | — | `router.push('/login/2fa?challenge=…')` | `login_requires_2fa` |
| FLW-anon-login-magic-link-request | visitante anónimo | Pedir magic link | R01.C01 → R01.C03 `/login/magic-link` | C03 form → C03 sent state | 200 `{sent:true, expires_at, cooldown_seconds}` | 400 invalid email | `setSent` state · cooldown timer | `magic_link_request` |
| FLW-anon-login-magic-link-callback | visitante anónimo | Click link en email | URL externa con `?token=…` (deferred Fase 2 backend) | callback page → R07 `/inicio` | 200 | 410 token expired | login + redirect | `magic_link_consume` |
| FLW-anon-login-sso-google-start | visitante anónimo | Click "Continuar con Google" | R01.C01 SSO btn | R01.C01 → external Google OAuth | 200 `{redirect_url, state}` | 400 oauth_failed | `window.location.href = redirect_url` | `sso_start {provider=google, intent=login}` |
| FLW-anon-login-sso-apple-start | visitante anónimo | Click "Continuar con Apple" | R01.C01 SSO btn | R01.C01 → external Apple Sign In | 200 | 400 | redirect | `sso_start {provider=apple}` |
| FLW-anon-login-sso-microsoft-start | visitante anónimo | Click "Continuar con Microsoft" | R01.C01 SSO btn | R01.C01 → external Azure AD | 200 (futuro) | — | redirect | `sso_start {provider=microsoft}` |
| FLW-anon-login-sso-callback | visitante anónimo | OAuth provider callback | URL `/auth/sso/callback?code=…&state=…` (deferred) | callback → R07 o R01.C06 si registro | 200 | 400 oauth_failed · 409 si email_already_registered | login or register flow | `sso_callback {result}` |
| FLW-anon-recovery-request | visitante anónimo | Pedir reset password | R01.C16 `/recovery` form | C16 form → C16 sent | 200 `{sent:true, cooldown_seconds:60}` (anti-enum siempre) | 400 invalid email | `setSent` state · cooldown · NO revela existencia email | `recovery_request` |
| FLW-anon-recovery-confirm-success | visitante anónimo | Set new password con token válido | R01.C17 `/recovery/confirm?token=…` | C17 form → R07 `/inicio` | 200 `{reset:true, user, token}` | — | `useAuthStore.login(email)` · `router.push('/')` | `recovery_confirm_success` |
| FLW-anon-recovery-confirm-token-expired | visitante anónimo | Token expirado | URL con `?token=expired*` | C17 → C17 (error state) | — | 410 `{error:token_expired}` | mostrar error + link "Pedir otro enlace" | `recovery_confirm_error {code=410}` |
| FLW-anon-recovery-confirm-token-invalid | visitante anónimo | Token < 10 chars o inválido | URL `?token=…` corto | C17 → C17 (error state) | — | 400 `{error:invalid_token}` | mostrar error genérico | `recovery_confirm_error {code=400}` |
| FLW-anon-recovery-confirm-pwd-mismatch | visitante anónimo | Confirmar password ≠ password | C17 form | C17 → C17 (validation) | — | client-side `passwords_do_not_match` | error en campo `new_password_confirm` | `recovery_confirm_validation_error` |
| FLW-anon-register-role-select | visitante anónimo | Elegir rol inicial | R01.C06 `/register` | C06 → C07 `/register/form` | n/a | — | `useRegisterStore.setRole(role)` · `router.push('/register/form')` | `register_role_select {role}` |
| FLW-anon-register-form-submit-success | visitante anónimo | Submit form registro | R01.C07 form | C07 → C08 `/register/verify` | 200 `{user_id, email, verification_required:true, verification_expires_at}` | — | `useRegisterStore.setAfterRegister` · `router.push('/register/verify')` | `register_submit {role}` |
| FLW-anon-register-form-error-409 | visitante anónimo | Email ya registrado (`exists@*`) | R01.C07 form | C07 → C07 (error) | — | 409 `{error:email_already_registered}` | `<role=alert>` con CTA "Ir a login" | `register_error {code=409}` |
| FLW-anon-register-form-pwd-mismatch | visitante anónimo | password ≠ password_confirm | R01.C07 form | C07 → C07 (validation) | — | client `passwords_do_not_match` | error en campo | — |
| FLW-anon-register-form-pwd-weak | visitante anónimo | Password zxcvbn <60 | R01.C07 form | C07 → C07 (validation) | — | client validation | meter visual + bloqueo submit | `register_pwd_weak` |
| FLW-anon-register-form-age-block | visitante anónimo | Age gate <14 (RGPD) | R01.C07 fecha nacimiento | C07 → C07 (validation) | — | client validation | mensaje "Edad mínima 14 años" + bloqueo | `register_age_block` |
| FLW-anon-register-form-terms-required | visitante anónimo | Sin aceptar T&C/Privacy | R01.C07 form | C07 → C07 (validation) | — | client `accepted_terms !== true` | submit bloqueado | — |
| FLW-anon-register-form-coupon-valid | visitante anónimo | Coupon code válido | R01.C07 form | C07 → C07 → C08 | (validación backend deferred) | — | aplicar discount post-checkout | `register_coupon_applied` |
| FLW-anon-register-form-license-kyc | visitante anónimo | License KYC pro (coach/health_pro) | R01.C07 form | C07 → C07 → C08 | (validación KYC deferred Veriff) | — | flag `kyc_pending` | `register_license_submit` |
| FLW-anon-register-sso | visitante anónimo | Registro vía SSO | R01.C07 SSO btn | C07 → external | 200 redirect | 400 oauth_failed | redirect | `sso_start {intent=register}` |
| FLW-anon-verify-email-success | atleta-pendiente-verificación | Submit code 6 dígitos válido | R01.C08 OTP | C08 → R007 (post-verificación → onboarding R004) | 200 `{verified:true, user, token}` | — | `useAuthStore.login(email)` · `useRegisterStore.reset()` · ⚠️ pending: redirect a R004.C001 onboarding (actualmente push `/`) | `register_verify_success {role}` |
| FLW-anon-verify-email-invalid-code | atleta-pendiente | Code `000000` | R01.C08 OTP | C08 → C08 (error) | — | 400 `{error:invalid_code}` | `<role=alert>` "Código incorrecto" · attempt counter | `register_verify_error {code=400}` |
| FLW-anon-verify-email-resend | atleta-pendiente | Click "Reenviar código" | R01.C08 link | C08 → C08 (cooldown) | 200 `{sent:true, cooldown_seconds:60}` | — | disable button por 60s · timer visible | `register_verify_resend` |
| FLW-anon-verify-email-change | atleta-pendiente | Click "Cambiar email" | R01.C08 link | C08 → C07 form | n/a | — | `useRegisterStore` mantiene role · reset email/password | `register_verify_change_email` |
| FLW-2fa-pending-verify-totp-success | atleta-2fa-pending | Submit TOTP 6 dígitos válido | R01.C04 OTP | C04 → R07 `/inicio` | 200 `{verified:true, user, token}` | — | `setMockAuth(true)` · `useAuthStore.login(email)` · `router.push('/')` | `2fa_verify_success` |
| FLW-2fa-pending-verify-totp-invalid | atleta-2fa-pending | Code `000000` | R01.C04 OTP | C04 → C04 (error) | — | 400 `{error:invalid_code}` | `<role=alert>` · attempt counter | `2fa_verify_error` |
| FLW-2fa-pending-recovery-code | atleta-2fa-pending | Click "Usar código de recuperación" | R01.C04 link | C04 → R01.Cxxx-2fa-recovery (gap UI) | n/a | — | `router.push('/login/2fa/recovery?challenge=…')` | `2fa_recovery_open` |
| FLW-2fa-pending-recovery-code-submit | atleta-2fa-pending | Submit recovery code (≥8 chars) | C04-recovery form (gap UI) | C04-recovery → R07 `/inicio` | 200 `{verified:true, user, token}` | 400 `{error:invalid_code}` | `setMockAuth(true)` · invalida code consumido (single-use) · `useAuthStore.login` | `2fa_recovery_consume` |
| FLW-2fa-pending-too-many-attempts | atleta-2fa-pending | >5 intentos fallidos | C04 | C04 → C04 (locked) | — | 429 `{error:too_many_attempts, retry_after_seconds}` | bloquear input · countdown | `2fa_locked` |
| FLW-onboarding-r004-welcome | atleta-recién-verificado | Llegada a Welcome-Atleta | post-FLW-anon-verify-email-success | R004.C001 (gap UI) | n/a | — | `user_role_assignments` insert `role=athlete` (RN-A-000) · NO en `users` insert | `onboarding_start` |
| FLW-onboarding-r004-profile | atleta-onboarding | Completar perfil base | R004.C001 → R004.C002 | C002 form (nombre/apellido/dob/género) (gap UI) | 200 (deferred) | 422 validation | persiste `users.profile_basic` | `onboarding_step {step=profile}` |
| FLW-onboarding-r004-sports | atleta-onboarding | Seleccionar deportes | R004.C002 → R004.C003 | C003 multi-select (8 deportes) (gap UI) | 200 (deferred) | — | persiste `user_sports[]` | `onboarding_step {step=sports}` |
| FLW-onboarding-r004-objective | atleta-onboarding | Objetivo principal | R004.C003 → R004.C004 | C004 single-select (gap UI) | 200 (deferred) | — | persiste `user_goals` | `onboarding_step {step=objective}` |
| FLW-onboarding-r004-equipment-optional | atleta-onboarding | Equipo opcional (skip OK) | R004.C004 → R004.C005 | C005 form (gap UI) | 200 (deferred) | — | persiste `user_equipment[]` | `onboarding_step {step=equipment}` |
| FLW-onboarding-r004-complete | atleta-onboarding | Cierre onboarding | R004.C005 → R007 | C005 → R007 `/inicio` | 200 (deferred) | — | flag `users.onboarding_completed_at` · `router.push('/inicio')` | `onboarding_complete` |
| FLW-onboarding-r004-skip | atleta-onboarding | Saltar onboarding | R004.C001 link "Saltar y entrar" | R004.C001 → R007 | 200 (deferred) | — | flag `onboarding_completed_at = null` (defaults) · `users.onboarding_skipped_at` · banner "Completa tu perfil" en /inicio | `onboarding_skip` |
| FLW-athlete-dashboard-load | atleta-autenticado | Carga `/inicio` | URL directa o post-onboarding | R007 | 200 `GET /auth/me` | 401 redirect a `/login` | render Hero + 4 stat cards + 4 widgets | `dashboard_view` |
| FLW-athlete-dashboard-cmdk-open | atleta-autenticado | Cmd+K abre paleta | R07 | R07 → R07 (overlay) | n/a | — | overlay `CMP-R06-FLOAT-CommandPalette` | `cmdk_open` |
| FLW-athlete-dashboard-theme-change | atleta-autenticado | Cambiar tema | R07 header palette | R07 → R07 | n/a | — | `applyTheme()` setea CSS vars + `localStorage` | `theme_change {theme}` |
| FLW-athlete-logout | atleta-autenticado | Click "Cerrar sesión" | R06 AvatarMenu | any-protected → C001 | 200 (server route) | — | `/logout` route: cookie `tv_mock_auth=false` · 307 redirect `/?logout=1` · middleware detecta `?logout=1` y NO reseed cookie · renderiza Landing | `logout` |
| FLW-athlete-upgrade-coach | atleta-autenticado | "Activar perfil profesional" | R047 Settings (deferred) | Settings → KYC banner → coach activation | 200 (deferred) | — | `user_role_assignments` insert `role=coach` · KYC pending Veriff | `role_upgrade {to=coach}` |
| FLW-athlete-create-org | atleta-autenticado | "Crear organización" | R047 Settings (deferred) | Settings → org form → KYB Stripe Connect | 200 (deferred) | 422 / 409 | `organizations` insert · `user_role_assignments` insert `role=org_admin` · KYB pending | `org_create` |
| FLW-athlete-2fa-enroll | atleta-autenticado | Activar 2FA TOTP (opcional) | R047 Settings (deferred) | Settings → QR code → 6-digit verify → recovery codes (10) | 200 (deferred) | 400 invalid code | `users.totp_secret` · `users.totp_recovery_codes[]` (hashed) | `2fa_enroll` |
| FLW-athlete-2fa-disable | atleta-autenticado | Desactivar 2FA | R047 Settings (deferred, no para admin/org_owner) | Settings → password reauth → confirm | 200 (deferred) | 403 si rol obligatorio | `users.totp_secret = null` | `2fa_disable` |
| FLW-anon-login-admin-strict | super-admin / platform-admin | Login estricto admin | URL `https://admin.trainingview.dev/login` (subdomain) | admin-C001 (stub) → admin-Dashboard | 200 si user.role ∈ {platform_admin, super_admin} | 401 generic anti-enum si user no es admin | `setMockAuth(true)` admin scope · cookie `tv_admin_auth` separada | `admin_login_attempt` |
| FLW-anon-login-admin-reject | usuario-normal | Login admin rechazado | admin subdomain con creds atleta válidas | admin-C001 → admin-C001 (error) | — | 401 `{error:invalid_credentials}` (mismo mensaje que pwd wrong, anti-enum) | sin diferencia de UX vs pwd error | `admin_login_reject` |
| FLW-intent-selector-pre-auth | visitante anónimo | Elegir intención antes de auth (opcional) | C001 cualquier CTA con intent | CMP-AUTH-INTENT-SELECTOR → R01.C06 con `?intent=…` | n/a | — | persiste `users.initial_intent` post-registro · NO altera flujo | `intent_select {value}` |

**Total flujos enumerados: 56.** Cada uno cubierto por al menos un test esperado en Playwright + un Story Jira.

---

## §2 — Sub-flujos detallados

### 2.1 — Visitante anónimo: Landing → registro → onboarding → dashboard

**Critical path completo:**

```
FLW-anon-landing-visit (C001)
    └─► click CTA "Empieza gratis" → FLW-anon-landing-cta-register
        └─► R01.C06 RoleSelect → FLW-anon-register-role-select
            └─► R01.C07 RegisterForm → FLW-anon-register-form-submit-success
                └─► R01.C08 VerifyEmail → FLW-anon-verify-email-success
                    ├─► (gap actual) push `/` con `useAuthStore.login`
                    └─► (target) push `/onboarding` → R004.C001 Welcome-Atleta
                        └─► FLW-onboarding-r004-welcome → R004.C002 Profile
                            └─► R004.C003 Sports → R004.C004 Objective
                                └─► R004.C005 Equipment (opcional) → FLW-onboarding-r004-complete
                                    └─► R007 `/inicio` Dashboard
```

### 2.2 — Login email+password (todos los códigos)

```
GET /login → R01.C01
  ├─ password válido + remember=false → POST /auth/login → 200 → R07
  ├─ wrong@* → POST /auth/login → 401 invalid_credentials → C01 error state
  ├─ blocked@* → POST /auth/login → 429 account_blocked + retry_after_seconds → C01 error con countdown
  └─ 2fa@* → POST /auth/login → 200 requires_2fa=true + challenge_token → push /login/2fa
```

### 2.3 — Login OAuth (Google · Apple · Microsoft)

```
R01.C01 SSO btn → POST /auth/sso/start { provider, intent:login }
  └─► 200 { redirect_url, state } → window.location.href = redirect_url
       └─► (provider OAuth) → callback /auth/sso/callback?code=…&state=…
            ├─ provider returns success + user existing → POST internal exchange → set cookie + push /inicio
            ├─ provider returns success + user not existing → push /register?sso=true&email=…
            └─ provider returns error → push /login?error=oauth_failed
```

**Nota Microsoft:** schema actual `AuthSsoProviderSchema` solo lista `google` y `apple`. Microsoft = pendiente extender enum (Q&A + CLAUDE.md §6 piden Microsoft). **OQ-FLOW-01:** Confirmar que Microsoft entra en MVP de SSO o se difiere.

### 2.4 — Login 2FA TOTP + Recovery codes

```
post-login con requires_2fa=true → push /login/2fa?challenge=<token>
  ├─ submit 6-digit TOTP → POST /auth/2fa/verify { challenge_token, code }
  │   ├─ válido → 200 { verified:true, user, token } → R07
  │   ├─ '000000' → 400 invalid_code → error state
  │   └─ >5 intentos → 429 too_many_attempts (futuro backend)
  └─ click "Usar código de recuperación" → push /login/2fa/recovery?challenge=<token>  (GAP UI actual)
       └─ submit recovery_code (≥8 chars) → POST /auth/2fa/recovery
            ├─ válido → 200 verified → R07 (code consumido single-use)
            └─ inválido → 400 invalid_code
```

### 2.5 — Magic Link (passwordless)

```
R01.C01 → click "Recibe un enlace por email" → push /login/magic-link → R01.C03
  └─ submit email → POST /auth/magic-link → 200 { sent:true, expires_at, cooldown_seconds }
       (anti-enum: misma respuesta exista o no el email)
       └─► email inbox → click link → /auth/magic-link/callback?token=… (DEFERRED Fase 2 backend)
            ├─ válido → set cookie + push /inicio
            └─ expired → push /login?error=token_expired
```

### 2.6 — Recovery contraseña (request + confirm)

```
R01.C01 → click "¿Olvidaste la contraseña?" → push /recovery → R01.C16
  └─ submit email → POST /auth/recovery/request → 200 { sent:true, cooldown_seconds:60 } (anti-enum)
       └─► email inbox → click link → /recovery/confirm?token=… → R01.C17
            ├─ válido + new_password=new_password_confirm + ≥8 chars
            │   └─► POST /auth/recovery/confirm → 200 { reset:true, user, token } → push /inicio
            ├─ token <10 chars → 400 invalid_token → error genérico
            ├─ token starts with 'expired' → 410 token_expired → CTA "Pedir otro enlace"
            └─ passwords mismatch → client validation error en campo
```

**Side-effect crítico (RN canónica):** reset password invalida TODAS las sesiones del usuario (refresh tokens revocados). Pendiente confirmar implementación backend.

### 2.7 — Registro nuevo (email + password)

```
GET /register → R01.C06 RoleSelect (3 cards: atleta · coach · org_admin)
  └─ select role → useRegisterStore.setRole(role) → push /register/form → R01.C07
       └─ submit form { email, password, password_confirm, role, accepted_terms:true,
                         accepted_privacy:true, marketing_opt_in?, coupon_code?, license_code? }
            ├─ validations client-side:
            │   • email RFC 5322
            │   • password 8-128 chars + zxcvbn ≥60
            │   • passwords match
            │   • accepted_terms = true (literal)
            │   • accepted_privacy = true (literal)
            │   • dob → age ≥14 (RGPD)
            │   • role ∈ enum válido
            ├─ exists@* → 409 email_already_registered → error state con CTA "Ir a login"
            └─ válido → POST /auth/register → 200 { user_id, email, verification_required:true,
                         verification_expires_at }
                  └─ useRegisterStore.setAfterRegister + push /register/verify → R01.C08
```

**Reglas RN-A-000 aplicadas (recordatorio):** `users` insert NO incluye role. `user_role_assignments(role='athlete')` se crea AL ENTRAR en R004.C001 (post-verify-email), NO en register submit. Upgrade a coach/health_pro/org_admin sólo desde Settings post-onboarding.

### 2.8 — Email verify post-registro

```
R01.C08 → user input 6-digit code from email
  ├─ submit { email, code } → POST /auth/verify-email
  │   ├─ '000000' → 400 invalid_code → error + attempt counter
  │   └─ válido → 200 { verified:true, user, token }
  │        └─ side-effects:
  │            • useAuthStore.login(email)
  │            • useRegisterStore.reset()
  │            • flag users.email_verified_at
  │            • crear user_role_assignments(role=role-elegido) — ⚠️ contradicción RN-A-000
  │              (RN dice 'athlete' siempre; rol elegido se aplica solo al primer rol activo)
  │              **OQ-FLOW-02:** confirmar lógica exacta DB + Backend.
  │            • push /onboarding (target) o '/' (actual gap)
  ├─ click "Reenviar código" (cooldown 60s) → POST /auth/resend-verification → 200 { sent, cooldown }
  └─ click "Cambiar email" → push /register/form (mantiene role en store)
```

### 2.9 — 2FA enroll/disable post-auth (DEFERRED Settings R047)

```
R047 Settings → "Seguridad" → "Configurar 2FA"
  └─ generate TOTP secret → QR code displayed
       └─ user scans + submit 6-digit verify → POST /auth/2fa/enroll (deferred contract)
            ├─ válido → 200 { totp_enabled:true, recovery_codes:[10 strings] } → mostrar codes una vez
            └─ inválido → 400 invalid_code

Disable (no obligatorio para roles admin/org_owner/business_owner):
  R047 → "Desactivar 2FA" → reauth password → confirm
       └─ POST /auth/2fa/disable → 200 → users.totp_secret = null
       (si rol obligatorio → 403 forbidden)
```

### 2.10 — Logout server route

```
cualquier ruta protegida → AvatarMenu → "Cerrar sesión"
  ├─ client: POST /auth/logout (mock) → 200 { ok:true }
  └─ next: GET /logout (server route)
       ├─ Set-Cookie tv_mock_auth=false; SameSite=Lax; Path=/
       └─ 307 redirect → /?logout=1
            └─ middleware:
                • detecta ?logout=1 → NO reseed cookie via NEXT_PUBLIC_MOCK_AUTH_DEFAULT
                • cookie ya marcada false → renderiza Landing R001.C001
```

### 2.11 — Onboarding atleta R004.C001+ (GAP UI completo)

**Estado:** NO implementado. `useAuthStore.login` redirige a `/` directamente. Target tras Fase D:

```
post-FLW-anon-verify-email-success → push /onboarding → R004.C001 Welcome-Atleta
  Welcome-Atleta:
    Layout: hero + bullets ("Tu primer mes incluye Pro 14 días") + CTA "Empezar" + link "Saltar"
    side-effect: user_role_assignments insert role=athlete (RN-A-000)

  R004.C002 Profile (4 fields: first_name, last_name, dob, gender)
    validations client + persist users.profile_basic

  R004.C003 Sports (multi-select 8 deportes: running · cycling · swimming · strength
                    · triathlon · trail · climbing · other)
    persist user_sports[]

  R004.C004 Objective (single-select 4-6 opciones: rendimiento · salud · competición · pérdida_peso · adherencia · otro)
    persist user_goals

  R004.C005 Equipment (opcional, multi-select: powermeter · HR strap · GPS watch · indoor trainer · gym membership · none)
    persist user_equipment[]

  Cierre: push /inicio + flag users.onboarding_completed_at = NOW()
  Skip en cualquier paso: push /inicio + flag users.onboarding_skipped_at = NOW() · banner persistente "Completa tu perfil"
```

**Frames Figma R004.C001-C005 → pendientes diseñar.** Incluir en Spike Figma R004 o asumir derivable de UIUX Spec §22 (onboarding atleta) sin frames.

### 2.12 — Admin login subdomain (Spike + stub)

```
admin.trainingview.dev (subdomain rewrite Vercel/CDN → app/(auth-admin)/)
  ├─ GET /login (admin) → admin-C001 stub (mock visual basado en R01.C01 con badge "Admin")
  │   └─ submit email+password → POST /auth/admin/login (handler MSW dedicado, deferred contract)
  │       ├─ user.role ∈ {platform_admin, super_admin} → 200 → cookie tv_admin_auth · push /admin/inicio
  │       ├─ creds wrong → 401 invalid_credentials (anti-enum, mismo mensaje que role mismatch)
  │       └─ user.role NOT admin → 401 invalid_credentials (anti-enum NO revela rol)
  └─ NO hay /register en admin (super-admin único insertado vía DB seed; resto creados por super-admin)
```

**Bloqueante real:** frames Figma admin no existen + super-admin model no existe en `UserRoleSchema` (solo `platform_admin`). Spike Jira: *Diseñar frames Figma admin + super-admin DB seed*.

---

## §3 — Edge cases por código HTTP/cliente

| Código | Mensaje schema | Cuándo ocurre | UX response | Reintento |
|---|---|---|---|---|
| 200 | success body | flujo válido | navegación normal | n/a |
| 400 | `invalid_credentials` (login sin body) · `invalid_token` (recovery <10) · `invalid_code` (verify/2fa `000000`) · `oauth_failed` (sso sin provider/intent) | input malformado | `<role=alert>` mensaje específico | manual user fix |
| 401 | `invalid_credentials` | login con `wrong@*` o admin con cred non-admin | error state form + mensaje genérico | manual |
| 403 | (futuro) `forbidden_by_role` | 2FA disable en rol obligatorio | toast + bloqueo CTA | n/a |
| 409 | `email_already_registered` | register con `exists@*` | error state + CTA "Ir a login" | manual |
| 410 | `token_expired` | recovery confirm con `token=expired*` | error state + CTA "Pedir otro enlace" | reenvío |
| 422 | (validación pesada futuro) `unprocessable_entity` | DB constraint | toast + log | manual |
| 429 | `account_blocked` (login `blocked@*`) · `too_many_attempts` (futuro 2FA) · `cooldown_active` | rate limit | error state + countdown `retry_after_seconds` | esperar |
| client | `passwords_do_not_match` · zxcvbn weak · age <14 · terms required · honeypot triggered | validación cliente Zod/RHF | error inline campo | manual fix |

**Convención backend → frontend:** todos los errores devuelven shape `AuthErrorSchema = { error, message?, retry_after_seconds? }`. Frontend mapea `error` enum → mensaje localizado vía `messages.ts` (i18n pendiente).

**Anti-enumeración:**
- Login: 401 sin distinguir `wrong password` vs `account no existe`.
- Recovery request: 200 siempre con `cooldown_seconds`, da igual existencia email.
- Magic link request: 200 siempre.
- Admin login: 401 sin distinguir `cred wrong` vs `not admin`.

---

## §4 — Requisitos previos por flujo

| Recurso | Owner | Cuándo se establece | Cuándo se requiere | TTL/scope |
|---|---|---|---|---|
| `tv_mock_auth` cookie | middleware.ts | first visit (seed) o login success | acceso a rutas protegidas (`/inicio`, etc.) | 30d, SameSite=Lax, httpOnly=false (DEV; prod debe ser httpOnly=true + Secure) |
| `tv_admin_auth` cookie (futuro) | admin server route | admin login success | admin subdomain routes | 8h sliding (TTL más corto que normal por sensibilidad) |
| JWT access | backend | login success o verify-email | API calls protegidas | 15min |
| JWT refresh | backend | login success | renovar access | 7d (default) o 90d (remember=true) |
| Email verified flag | backend | POST /auth/verify-email success | acceso a `/inicio` (futuro) | permanente |
| TOTP enrolled | backend | POST /auth/2fa/enroll success | requires_2fa=true en login | permanente hasta disable |
| Recovery codes (10) | backend | POST /auth/2fa/enroll | fallback 2FA | single-use cada |
| user_role_assignments(athlete) | backend | onboarding R004.C001 entry | RN-A-000 | permanente |
| user_role_assignments(coach/health_pro/etc.) | backend | Settings post-onboarding upgrade | features pro | permanente |
| KYC pending flag | backend | upgrade a profesional | banner KYC en Settings | hasta verificar Veriff/Sumsub |
| KYB pending flag (org) | backend | crear organización | bloqueo facturación Stripe Connect | hasta `charges_enabled=true` |
| Cookie consent (`tv_consent`) | client localStorage | C006 banner accept | render scripts analytics/marketing | 1y |
| `users.onboarding_completed_at` | backend | FLW-onboarding-r004-complete | bypass banner "Completa perfil" | permanente |
| `users.initial_intent` | backend | FLW-intent-selector-pre-auth | analítica · personalización primer login | permanente |

---

## §5 — Reglas de negocio canónicas aplicables

(Citas literales CLAUDE.md §6 + Q&A canónicas)

- **RN-A-000:** Todos los usuarios nacen `athlete`. `user_role_assignments(role='athlete')` insert al entrar R004.C001 (NO en `users` insert). Upgrade a coach/health_pro/org_owner/business_owner es post-registro vía Settings. R004.C001 = Welcome-Atleta (NO Role-Picker). R005/R006 = `placeholder_deferred` hasta cerrar atleta. `CMP-AUTH-INTENT-SELECTOR` guarda `users.initial_intent` pero NO cambia flujo.

- **Auth requirements:** email+password · OAuth Google/Apple/**Microsoft** (Microsoft pendiente schema) · zxcvbn ≥60 · reCAPTCHA v3 · anti-enumeración · JWT 15min + refresh 7/90d · RGPD edad mín **14**.

- **2FA:** TOTP **obligatorio** admin/org_owner/business_owner · opcional resto · 10 recovery codes single-use · reset password invalida sesiones.

- **Login admin separado:** subdomain `admin.trainingview.dev` · monorepo único · login estricto rechaza no-admins con fallo genérico (anti-enum). Super-admin único, resto admins creados por DB o super-admin.

- **Rate limit recovery:** 5 reset/usuario/hora.

- **Rate limit SMS Twilio:** 10/día/usuario (deferred).

- **Cookie consent:** banner C006 + modal C007 granular. `tv_consent` 1y SameSite=Lax. 4 categorías: necesarias (locked) · funcionales · analítica · marketing.

- **2FA recovery codes:** cada código single-use; al consumir uno, se decrementa `recovery_codes_remaining`. Cuando llegan a 0, banner forzar regeneración.

---

## §6 — Dependencias backend (tablas SQL · endpoints · servicios · webhooks)

### Endpoints implementados (mock MSW operativo, contrato Zod sólido)

| Endpoint | Método | Tabla SQL principal | Servicio externo | Webhook |
|---|---|---|---|---|
| `/auth/login` | POST | `users`, `user_sessions` | — | — |
| `/auth/logout` | POST | `user_sessions` (delete) | — | — |
| `/auth/me` | GET | `users`, `user_role_assignments` | — | — |
| `/auth/magic-link` | POST | `magic_link_tokens` | Email provider (SES/Postmark) | — |
| `/auth/sso/start` | POST | `oauth_states` | Google/Apple/Microsoft IdP | — |
| `/auth/register` | POST | `users` (insert), `verification_tokens` | Email provider | — |
| `/auth/verify-email` | POST | `users` (update email_verified_at), `user_role_assignments` insert (RN-A-000) | — | — |
| `/auth/resend-verification` | POST | `verification_tokens` | Email provider | — |
| `/auth/recovery/request` | POST | `password_reset_tokens` | Email provider | — |
| `/auth/recovery/confirm` | POST | `users` (update password_hash), `user_sessions` (delete all) | — | — |
| `/auth/2fa/verify` | POST | `users.totp_secret`, `mfa_challenge_tokens` | — | — |
| `/auth/2fa/recovery` | POST | `users.totp_recovery_codes[]` (mark consumed) | — | — |

### Endpoints pendientes de contrato + mock

| Endpoint | Método | Necesidad |
|---|---|---|
| `/auth/sso/callback` | GET | OAuth callback (intercambio code por tokens, registro o login) |
| `/auth/magic-link/callback` | GET | Consumir token magic link, login user |
| `/auth/admin/login` | POST | Login estricto admin con anti-enum |
| `/auth/2fa/enroll` | POST | Generar TOTP secret + QR + 10 recovery codes |
| `/auth/2fa/disable` | POST | Reauth password + revocar TOTP |
| `/onboarding/profile` | POST/PATCH | Persistir perfil base R004.C002 |
| `/onboarding/sports` | POST/PATCH | Persistir deportes R004.C003 |
| `/onboarding/objective` | POST/PATCH | Persistir objetivo R004.C004 |
| `/onboarding/equipment` | POST/PATCH | Persistir equipo R004.C005 |
| `/onboarding/complete` | POST | Cierre + flag `onboarding_completed_at` |
| `/onboarding/skip` | POST | Skip + flag `onboarding_skipped_at` |
| `/users/me/role-upgrade` | POST | Upgrade a coach/health_pro |
| `/orgs` | POST | Crear organización + KYB Stripe Connect |
| `/public/contact` | POST | Formulario contacto C005 |
| `/public/plans` | GET | Pricing data (deferred) |
| `/public/kb/categories` | GET | FAQ categorías C004 |
| `/public/kb/articles` | GET | FAQ artículos C004 |

### Servicios externos vinculados R001+R004+R007

| Servicio | Uso | Cuándo |
|---|---|---|
| Email provider (SES o Postmark) | verify-email · magic-link · recovery · welcome · `2FA enroll codes pdf` | post-register, post-recovery, post-magic-link |
| Google IdP | OAuth Google | login + register |
| Apple Sign In | OAuth Apple | login + register |
| Microsoft Azure AD | OAuth Microsoft (futuro) | login + register |
| reCAPTCHA v3 | anti-bot register/login/recovery | submit forms |
| Stripe Connect (futuro KYB) | crear organization | upgrade a org_owner |
| Veriff/Sumsub (futuro KYC) | banner profesional post-onboarding | upgrade a coach/health_pro |
| Twilio SMS (futuro) | 2FA SMS opcional | enroll alternativo |

### Webhooks que se reciben

| Webhook | De | Cuándo dispara | Side-effect |
|---|---|---|---|
| `checkout.session.completed` | Stripe | post-pago checkout pricing | activar suscripción · enviar bienvenida |
| `account.updated` | Stripe Connect | KYB org cambia estado | flag `charges_enabled` |
| (Veriff/Sumsub) | KYC provider | KYC verifica/rechaza | flag `kyc_status` |
| (Garmin/Strava futuro post-Train-Link) | OAuth refresh | — | — |

---

## §7 — Open Questions detectadas (cierran o se mueven a `14_OPEN_QUESTIONS`)

| ID | Pregunta | Severidad | Cierre target |
|---|---|---|---|
| OQ-FLOW-01 | Microsoft SSO entra en MVP o se difiere? Schema Zod actual solo lista `google` y `apple`. CLAUDE.md y Q&A piden Microsoft. | P1 | Confirmar con producto + extender `AuthSsoProviderSchema` |
| OQ-FLOW-02 | En `/auth/verify-email` success, ¿se crea `user_role_assignments(role=role-elegido)` o se respeta RN-A-000 estricto (siempre `athlete`)? | P0 | Backend definition + actualizar contrato |
| OQ-FLOW-03 | Tras verify-email, redirect destino: ¿`/onboarding` (ideal) o `/inicio` directo (actual)? | P0 | Decisión producto + implementar /onboarding |
| OQ-FLOW-04 | `/auth/sso/callback` y `/auth/magic-link/callback` — ¿stub frontend con MSW ahora o Spike backend Fase 2? | P1 | Decidir antes de Fase D auth |
| OQ-FLOW-05 | Admin subdomain — cookie `tv_admin_auth` separada vs scope dentro de `tv_mock_auth`? | P1 | Resolver en Spike admin |
| OQ-FLOW-06 | Microsoft Sign-In — ¿Azure AD enterprise (B2C) o personal MSA (LiveID)? | P2 | Confirmar producto |
| OQ-FLOW-07 | Email verify tiene 6 digitos OR link clickable? handlers.ts implementa solo OTP 6-digit. UIUX Spec mencionaba ambos. | P1 | Decidir flujo y/o oferte ambos (link + code) |
| OQ-FLOW-08 | Onboarding atleta R004 — ¿frames Figma diseñados? Si no, implementar desde UIUX Spec §22 sin Figma o crear Spike Figma R004 primero? | P0 | AskUser antes Fase D R004 |
| OQ-FLOW-09 | 2FA enroll/disable — ¿pertenece a R001 (post-registro inmediato) o a R047 Settings (deferred)? Plan dice Settings; ¿se ofrece prompt opcional post-onboarding? | P2 | Producto |
| OQ-FLOW-10 | reCAPTCHA v3 — ¿se integra ahora en register/login/recovery o se difiere? Falta provider `<RecaptchaProvider>` en App. | P1 | Setup Enabler ticket |
| OQ-FLOW-11 | RGPD age gate — ¿campo `dob` requerido en registro o sólo confirmación "tengo ≥14"? Schema actual no lo incluye. | P1 | Producto + extender schema register |
| OQ-FLOW-12 | Recovery confirm reseteo invalida sesiones — ¿se implementa server-side delete `user_sessions` o sólo invalidate refresh tokens? | P2 | Backend |

---

## §8 — Esquema actores

| Actor | Rol DB | Permisos R001 | Cookie scope |
|---|---|---|---|
| visitante anónimo | none | landing pública · login · register · recovery · magic-link | `tv_mock_auth=false` o ausente |
| atleta-pendiente-verificación | `users.email_verified_at IS NULL` | verify-email · resend · change-email | `tv_mock_auth=false` (sesión sin token) |
| atleta-2fa-pending | mid-login con `requires_2fa=true` | 2FA verify · 2FA recovery code · cancel-login | challenge_token en URL |
| atleta-recién-verificado | `users.email_verified_at IS NOT NULL` AND `users.onboarding_completed_at IS NULL` | onboarding R004 · skip · logout | `tv_mock_auth=true` |
| atleta-onboarding | mismo que arriba en pasos C001-C005 | siguientes pasos onboarding · skip | igual |
| atleta-autenticado | `users.email_verified_at IS NOT NULL` AND `users.onboarding_completed_at IS NOT NULL` (o skipped) | dashboard · features atleta · upgrade · logout | `tv_mock_auth=true` |
| coach (futuro) | `user_role_assignments` con `role='coach'` | features coach + atleta | `tv_mock_auth=true` |
| health_professional (futuro) | rol `health_professional` | features pro salud | igual |
| org_admin / business_owner (futuro) | rol `org_admin`/`business_owner` | features org + KYB | igual + 2FA obligatorio |
| platform_admin (futuro) | rol `platform_admin` | admin subdomain | `tv_admin_auth` separado · 2FA obligatorio |
| super_admin (futuro) | rol `super_admin` (no existe en schema actual) | admin subdomain + crear/eliminar otros admins | igual |

---

## §9 — Eventos analytics esperados

Todos los eventos van a destination único (TBD: PostHog · Amplitude · custom). Schema base:

```ts
{
  event: string,
  user_id: string | null,
  session_id: string,
  ts: ISO8601,
  page: string,
  props: Record<string, string | number | boolean>
}
```

**Lista R001+R004+R007:** `landing_view` · `cta_click` · `pricing_cta` · `features_cta` · `faq_search` · `faq_cta_contact` · `contact_submit` · `cookie_consent` · `cookie_customize_open` · `login_success` · `login_error` · `login_requires_2fa` · `magic_link_request` · `magic_link_consume` · `sso_start` · `sso_callback` · `recovery_request` · `recovery_confirm_success` · `recovery_confirm_error` · `register_role_select` · `register_submit` · `register_error` · `register_pwd_weak` · `register_age_block` · `register_coupon_applied` · `register_license_submit` · `register_verify_success` · `register_verify_error` · `register_verify_resend` · `register_verify_change_email` · `2fa_verify_success` · `2fa_verify_error` · `2fa_recovery_open` · `2fa_recovery_consume` · `2fa_locked` · `onboarding_start` · `onboarding_step` · `onboarding_complete` · `onboarding_skip` · `dashboard_view` · `cmdk_open` · `theme_change` · `logout` · `role_upgrade` · `org_create` · `2fa_enroll` · `2fa_disable` · `admin_login_attempt` · `admin_login_reject` · `intent_select`.

---

## §10 — Cierre

- Total flujos enumerados: **56**.
- Edge cases por código HTTP: **9** (200, 400, 401, 403, 409, 410, 422, 429 + cliente).
- Actores: **11**.
- OQ pendientes: **12** (P0×3, P1×6, P2×3).
- Endpoints implementados: **12** (auth core completo MSW).
- Endpoints pendientes: **17** (callbacks SSO + onboarding + admin + role upgrade + KYB).

**Siguiente paso:** este dossier alimenta `R001_DOSSIER_GAPS.md` (Fase B.2) y `R001_JIRA_PLAN.md` (Fase C). Cada flujo aquí enumerado debe tener su Story + Tasks correspondientes.
