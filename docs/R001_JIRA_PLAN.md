# R001 — JIRA PLAN (Epic + Stories + Tasks + Spikes + Enablers + DAG)

> ⚠️ **AVISO 2026-04-26 — Jira reorg vinculante (post-publicación de este doc):**
> El proyecto TV se reorganizó por **bloque funcional** (no por fase). Lo siguiente quedó OBSOLETO en este doc:
> - **TV-31** "R001 Closure" → **DISCARDED**. Sus hijos se redistribuyeron a TV-10 (R001 Auth+Landing), TV-67 (R004 Onboarding), TV-68 (R007 Dashboard), TV-69 (R-admin).
> - **TV-25** "Fase 3 R001 Landing + R002 refactor" → **DISCARDED**. Sus hijos (TV-26, TV-27, TV-28, TV-30) se redistribuyeron a TV-10.
> - Toda referencia "TV-31" o "TV-25" en este doc debe leerse como **histórico**. Para estado actual ver `TrainingView_Frontend_Registry.xlsx` hojas `06_JIRA_MAP` + `10_EPIC_STRUCTURE`.
> - Refactor nomenclatura legacy `R01.Cnn` → `R001.Cnnn` ya NO está en TV-25; forma parte de TV-10 (R001 Auth & Landing) como tarea continua.

> **Generado:** 2026-04-25 — basado en `R001_DOSSIER_FLOWS.md` (56 flujos) + `R001_DOSSIER_GAPS.md` (30 gaps).
> **Cargado a Jira:** 2026-04-25 — 36 tickets nuevos creados (TV-31 a TV-66) + ~22 issue links DAG.
> **Cloud:** `8418d3d6-a628-4489-9976-f307c7d8696a` · **Project:** `TV` (id `10035`).
> **Workflow:** `Borrador → REFINEMENT BACKLOG → REFINEMENT → DEV READY → En curso → CODE REVIEW → QC → UAT → PENDING RELEASE → RELEASED`.
> **Issue types:** Epic 10014 · User Story 10013 · Technical Task 10011 · Enabler 10016 · Spike 10017 · Subtarea 10015.
> **Custom field 10077** Estado avance: 🟢 OK · 🟡 Riesgo · 🔴 Problema (default 🟢 OK).

---

## §0 — Tickets reales creados (ground truth)

### Epic raíz
- **TV-31** — Epic R001 Closure (Onboarding R004 + Dashboard R007 + Admin Spike + gaps auth post Fase A/B)
  - Linkeado `Relates` con TV-10 (Auth Fase 1) y TV-25 (Landing Fase 3).

### Spikes (4)
- **TV-32** — Spike: diseñar 5 frames Figma R004 onboarding atleta (C001-C005) · Blocks TV-37, TV-58
- **TV-33** — Spike: diseñar frames Figma admin (R-admin) + super-admin DB seed · Blocks TV-39, TV-61, TV-62
- **TV-34** — Spike: SSO real provider election (Google + Apple + Microsoft) · Blocks TV-41, TV-42
- **TV-35** — Spike: backend lógica user_role_assignments post-verify-email vs onboarding R004 · Blocks TV-37

### User Stories (12)
- **TV-36** — Login 2FA con recovery code · Blocks TV-53, TV-54 · Relates TV-11
- **TV-37** — Onboarding atleta inicial post-registro (R004.C001-C005) · Blocked by TV-32, TV-35 · Blocks TV-38, TV-55, TV-56, TV-57, TV-58, TV-59
- **TV-38** — Skip onboarding y entrar a /inicio con banner persistente · Blocked by TV-37
- **TV-39** — Login admin estricto anti-enum en subdomain · Blocked by TV-33 · Blocks TV-60, TV-61, TV-62
- **TV-40** — Dashboard /inicio R007 placeholder real con tokens · Blocks TV-63
- **TV-41** — Callbacks OAuth + Magic Link (stub frontend) · Blocked by TV-34
- **TV-42** — Login + Register con Microsoft (Azure AD/MSA) · Blocked by TV-34
- **TV-43** — Compliance RGPD edad mín 14 en register form · Blocks TV-64 · Relates TV-12
- **TV-44** — Anti-bot reCAPTCHA v3 en login + register + recovery + magic-link
- **TV-45** — Cookie tv_mock_auth httpOnly + secure en producción · Blocks TV-65
- **TV-46** — Email verify ofrece link clickable alternativo · Relates TV-13
- **TV-47** — Form contact con backend real + endpoint /public/contact · Blocks TV-66

### Enablers (5)
- **TV-48** — Playwright config + 12 specs e2e auth (R001) · Relates TV-31
- **TV-49** — Storybook setup + 8 stories componentes auth
- **TV-50** — next-intl activación + messages.ts ES base + ES/EN/CA prep
- **TV-51** — registry-validate script + pre-commit hook + CI gate · Relates TV-31
- **TV-52** — data-page-id + data-component-id audit + ESLint custom rule

### Technical Tasks (14 críticas, resto sprint planning)
- **TV-53** — frontend(R01.Cxxx-2fa-recovery): página /login/2fa/recovery + form recovery_code (parent TV-36)
- **TV-54** — frontend(CMP-R01.C04-AUTH-TwoFaForm): añadir link "Usar recovery code" (parent TV-36)
- **TV-55** — infra(middleware): proteger /onboarding/* (parent TV-37)
- **TV-56** — backend(onboarding.contract.ts): 6 contratos Zod (parent TV-37)
- **TV-57** — frontend(R004.C001): página Welcome-Atleta + skip link (parent TV-37)
- **TV-58** — frontend(R004.C002-C005): 4 pages onboarding (parent TV-37) · Blocked by TV-32
- **TV-59** — frontend(R01.C08-VerifyEmailForm): redirect post-verified a /onboarding (parent TV-37)
- **TV-60** — infra(subdomain rewrite): admin.trainingview.dev → app/(auth-admin)/ (parent TV-39)
- **TV-61** — frontend(R-admin.C001): página /admin/login estricta (parent TV-39) · Blocked by TV-33
- **TV-62** — backend(API-POST-auth-admin-login): contrato + handler MSW anti-enum (parent TV-39) · Blocked by TV-33
- **TV-63** — frontend(R007-Dashboard): refactor StatCard + WidgetCard a tokens 100% (parent TV-40)
- **TV-64** — backend+frontend(DTO-AuthRegisterRequest): añadir dob + age ≥14 RGPD (parent TV-43)
- **TV-65** — infra(middleware): cookie httpOnly:true + secure:true en NODE_ENV=production (parent TV-45)
- **TV-66** — backend+frontend(API-POST-public-contact): contrato Zod + handler MSW + integración (parent TV-47)

### Issue links DAG creados (~22)

```
TV-32 ─Blocks→ TV-37, TV-58
TV-33 ─Blocks→ TV-39, TV-61, TV-62
TV-34 ─Blocks→ TV-41, TV-42
TV-35 ─Blocks→ TV-37
TV-36 ─Blocks→ TV-53, TV-54
TV-37 ─Blocks→ TV-38, TV-55, TV-56, TV-57, TV-58, TV-59
TV-39 ─Blocks→ TV-60, TV-61, TV-62
TV-40 ─Blocks→ TV-63
TV-43 ─Blocks→ TV-64
TV-45 ─Blocks→ TV-65
TV-47 ─Blocks→ TV-66
TV-31 ─Relates→ TV-10, TV-25
TV-36 ─Relates→ TV-11
TV-43 ─Relates→ TV-12
TV-46 ─Relates→ TV-13
TV-48 ─Relates→ TV-31
TV-51 ─Relates→ TV-31
```

### Tickets pendientes Sprint planning (no creados aún)

Tasks adicionales por descomponer (~25 más): según §6 plan original, las Stories TV-41 (callbacks), TV-42 (Microsoft), TV-44 (reCAPTCHA), TV-46 (verify link), TV-49 (Storybook), TV-50 (next-intl) generarán Tasks adicionales en sprint planning. Los críticos (P0) ya están todos creados.

---

## §1 — Resumen tickets a crear

| Tipo | Count | Detalle |
|---|---|---|
| Epic | 1 | R001 Landing + Auth + Registro + Recovery + Onboarding |
| User Story | 13 | 5 P0 + 8 P1 (Stories funcionales cross-stack) |
| Spike | 6 | 4 este sprint (admin frames · admin model · SSO providers · role assignment) + 2 deferred (KYB Stripe Connect · KYC Veriff) |
| Enabler | 5 | Playwright · Storybook · next-intl · registry-validate · data-attrs audit |
| Technical Task | 30-40 | frontend/backend/connector/infra desglosados por Story |
| Total | 55-65 | |

---

## §2 — Epic raíz

### TV-EPIC-R001 (a crear)
- **Type:** Epic (10014)
- **Summary:** R001 — Landing + Auth + Registro + Recovery + Onboarding
- **Description:** Cubre todo el bloque de entrada del usuario: Landing pública (C001-C027) + Auth (login/register/recovery/2FA/magic-link/SSO) + Onboarding atleta R004 + acceso Dashboard /inicio R007 + Spike Admin Portal subdomain. Unifica RN-A-000 (atleta base), 12 SKUs pricing, RGPD age min 14, anti-enumeración, Stripe Checkout hosted, KYC profesional banner, KYB org pre-billing.
- **Labels:** `frontend, backend, both, fase-1, fase-3, auth, onboarding, landing, admin, row-r001`
- **Custom 10077:** 🟢 OK
- **Components:** Auth, Onboarding, Landing, Admin Portal

---

## §3 — User Stories funcionales (cross-stack)

### Story 1 (P0) — Login 2FA con recovery code
- **Type:** User Story (10013)
- **Summary:** Como atleta con 2FA activo quiero usar un recovery code si pierdo acceso al TOTP
- **Description (Gherkin):**
  ```
  Given user con requires_2fa=true en login response
  And ha agotado intentos TOTP o no tiene acceso al app TOTP
  When clica "Usar código de recuperación" en /login/2fa
  Then redirect a /login/2fa/recovery?challenge=<token>
  And puede submit recovery_code (≥8 chars)
  When recovery_code válido (no consumido)
  Then 200 verified=true · cookie set · push /inicio · code marcado consumido
  When recovery_code consumido o inválido
  Then 400 invalid_code · error <role=alert>
  ```
- **Labels:** `frontend, fase-1, auth, row-r001, security`
- **Acceptance criteria:**
  - Página `/login/2fa/recovery/page.tsx` existe y renderiza form
  - Form recovery_code (text input min 8) + submit + cancel link
  - Llamada `twoFaRecoveryRequest({ challenge_token, recovery_code })`
  - Error handling 400/429
  - ARIA: aria-invalid + role=alert + aria-describedby
  - Theme tokens compliance (no hex literals)
- **Cubre gap:** GAP-R001-01

### Story 2 (P0) — Onboarding atleta inicial post-registro
- **Type:** User Story
- **Summary:** Como atleta recién verificado quiero hacer un onboarding inicial guiado
- **Description (Gherkin):**
  ```
  Given user.email_verified_at IS NOT NULL AND user.onboarding_completed_at IS NULL
  When llega a /onboarding (post-verify-email redirect)
  Then ve R004.C001 Welcome-Atleta
  When clica "Empezar"
  Then user_role_assignments insert role=athlete (RN-A-000)
  And progresa por R004.C002 Profile → C003 Sports → C004 Objective → C005 Equipment
  And cada step persiste backend
  When completa C005
  Then flag onboarding_completed_at = NOW() · push /inicio
  ```
- **Labels:** `frontend, backend, fase-3, onboarding, row-r004`
- **Cubre gaps:** GAP-R001-02, GAP-R001-12, GAP-R001-20
- **Blocks:** Story 6 (dashboard accessible only after onboarding flow operational)

### Story 3 (P0) — Skip onboarding y entrar a /inicio
- **Type:** User Story
- **Summary:** Como atleta quiero saltar onboarding inicial y entrar a /inicio directamente
- **Description (Gherkin):**
  ```
  Given user en cualquier paso onboarding R004.C001-C005
  When clica "Saltar" link
  Then flag users.onboarding_skipped_at = NOW()
  And push /inicio
  And dashboard muestra banner persistente "Completa tu perfil"
  ```
- **Labels:** `frontend, backend, fase-3, onboarding, row-r004`
- **Cubre gap:** GAP-R001-02 (skip flow)

### Story 4 (P0) — Login admin estricto anti-enum (Spike + stub)
- **Type:** User Story
- **Summary:** Como super-admin/platform-admin quiero login estricto anti-enumeración en subdomain
- **Description (Gherkin):**
  ```
  Given subdomain admin.trainingview.dev
  When user normal intenta login con creds válidas
  Then 401 invalid_credentials (mismo mensaje genérico que pwd wrong)
  When admin login con creds válidas
  Then 200 + cookie tv_admin_auth (scope admin) · push /admin/inicio
  When pwd wrong
  Then 401 invalid_credentials (idéntico mensaje)
  ```
- **Labels:** `frontend, infra, fase-3, admin, row-r-admin, security`
- **Cubre gaps:** GAP-R001-03 (stub), GAP-R001-21
- **Blocked by:** Spike Figma admin + Spike super-admin model

### Story 5 (P0) — Backend confirma RN-A-000 lógica role assignment
- **Type:** User Story (Spike-like, decision-driven)
- **Summary:** Definir cuándo se crea user_role_assignments(role) — verify-email vs onboarding R004 entry
- **Description:** Backend define lógica exacta. Frontend ajusta MSW handler para reflejar. Resuelve OQ-FLOW-02.
- **Labels:** `backend, fase-3, auth, onboarding, row-r001, row-r004`
- **Cubre gap:** GAP-R001-11
- **Blocks:** Story 2 (onboarding R004 implementación final)

### Story 6 (P1) — Dashboard placeholder con tokens correctos
- **Type:** User Story
- **Summary:** Como atleta quiero un dashboard placeholder que cumpla design system y theme tokens
- **Description:**
  ```
  Given user llega a /inicio
  When dashboard renderiza
  Then Hero + 4 StatCards + 4 WidgetCards usan exclusivamente tokens (no hex literals)
  And data hardcoded marca claramente "[mock]" en cada widget
  And ARIA + focus management correcto
  And cross-theme test (signature + athletic-condensed + nature-trail) sin issues visuales
  ```
- **Labels:** `frontend, fase-2, dashboard, row-r007, performance`
- **Cubre gap:** GAP-R001-04

### Story 7 (P1) — Callback OAuth + Magic Link (stub frontend)
- **Type:** User Story
- **Summary:** Como atleta quiero callback OAuth + magic-link funcional con stub frontend MSW
- **Description (Gherkin):**
  ```
  Given user redirigido desde proveedor OAuth o desde email magic link
  When llega a /auth/sso/callback?code=…&state=… o /auth/magic-link/callback?token=…
  Then frontend valida con MSW handler stub
  And login si user existing · register si new user
  And error 410 token_expired manejado
  ```
- **Labels:** `frontend, fase-2, auth, row-r001, msw`
- **Cubre gap:** GAP-R001-05
- **Blocked by:** Spike SSO providers election

### Story 8 (P1) — Login con Microsoft
- **Type:** User Story
- **Summary:** Como atleta quiero login con Microsoft (Azure AD / MSA)
- **Description:** Extender `AuthSsoProviderSchema` enum con `microsoft`. Añadir SocialButton Microsoft en R01.C01 + R01.C07. Handler MSW soporta `provider=microsoft`.
- **Labels:** `frontend, backend, fase-2, auth, row-r001`
- **Cubre gap:** GAP-R001-06
- **Blocked by:** Spike SSO providers election (decisión Azure AD B2C vs MSA)

### Story 9 (P1) — Compliance RGPD edad mín 14 en register
- **Type:** User Story
- **Summary:** Compliance RGPD age gate ≥14 en registro
- **Description:**
  ```
  Given user en R01.C07 register form
  When user submit con dob calculando age <14
  Then validation client error "Edad mínima 14 años"
  And submit bloqueado
  When dob ausente
  Then validation "Fecha nacimiento requerida"
  ```
- **Labels:** `frontend, backend, fase-1, auth, row-r001, security, gdpr`
- **Cubre gap:** GAP-R001-08

### Story 10 (P1) — Anti-bot reCAPTCHA v3 en forms críticos
- **Type:** User Story
- **Summary:** Anti-bot reCAPTCHA v3 en login/register/recovery/magic-link
- **Description:** Setup `<RecaptchaProvider>` en App. Integración en 4 forms. Backend valida token. Errores `captcha_required` mapeados.
- **Labels:** `frontend, backend, infra, fase-1, auth, row-r001, security`
- **Cubre gap:** GAP-R001-09

### Story 11 (P1) — Cookie auth secure en producción
- **Type:** User Story
- **Summary:** Cookie tv_mock_auth httpOnly:true + secure:true en NODE_ENV=production
- **Description:** Middleware setea flags conditionally. Pre-commit semgrep `tv-cookie-security` valida. Tests integración.
- **Labels:** `infra, fase-1, auth, row-r001, security`
- **Cubre gap:** GAP-R001-10

### Story 12 (P1) — Email verify ofrece link clickable alternativo
- **Type:** User Story
- **Summary:** Email verify: opción link clickable + OTP 6-digit
- **Description:** Resuelve OQ-FLOW-07. Backend genera URL `/auth/verify-email/link?token=…` además de OTP. Frontend implementa callback que lee `?token=` y valida.
- **Labels:** `frontend, backend, fase-1, auth, row-r001`
- **Cubre gap:** GAP-R001-13

### Story 13 (P1) — Form contact con backend real
- **Type:** User Story
- **Summary:** Como visitante quiero contactar al equipo y que llegue a soporte
- **Description:** Endpoint `POST /public/contact` con DTO Zod (reason, name, email, company?, message, gdpr, honeypot). Handler MSW + fixture. Frontend RHF + zod resolver.
- **Labels:** `frontend, backend, connector, fase-1, landing, row-r001`
- **Cubre gap:** GAP-R001-23

---

## §4 — Spikes (decisiones bloqueantes)

### Spike 1 — Diseñar frames Figma R004 onboarding atleta
- **Summary:** Spike: diseñar 5 frames R004.C001-C005 (Welcome-Atleta · Profile · Sports · Objective · Equipment) en página `R001 A R007`
- **Labels:** `docs, fase-3, onboarding, row-r004`
- **Acceptance:** 5 frames creados con component instances DS, handoff Excel filas creadas, Figma export PNG/screenshot adjunto
- **Blocks:** Story 2

### Spike 2 — Diseñar frames Figma admin + super-admin DB seed
- **Summary:** Spike: diseñar 4-6 frames admin (Login estricto · Dashboard admin · User-list · Audit-log) + decidir super-admin DB seed strategy
- **Labels:** `docs, fase-3, admin, row-r-admin, security`
- **Acceptance:** Frames Figma admin + decisión documentada en CLAUDE.md §10 (super-admin único insertado vía DB script init · puede crear/eliminar otros admins)
- **Blocks:** Story 4

### Spike 3 — SSO real provider election
- **Summary:** Spike: elegir Google client_id + Apple Sign In + Microsoft (B2C vs MSA personal)
- **Labels:** `backend, infra, fase-2, auth, row-r001`
- **Acceptance:** Decisión documentada · client_ids registrados en .env.example · costes estimados
- **Blocks:** Story 7, Story 8

### Spike 4 — Backend lógica user_role_assignments post-verify-email
- **Summary:** Spike: definir SQL migration + lógica creación user_role_assignments. RN-A-000 dice 'athlete' siempre; rol elegido se aplica solo si onboarding flag.
- **Labels:** `backend, fase-3, auth, row-r001, row-r004`
- **Acceptance:** Migration SQL committed + lógica documentada + actualizar mock handler
- **Resuelve:** OQ-FLOW-02, GAP-R001-11
- **Blocks:** Story 2

### Spike 5 — Stripe Connect KYB flow (deferred Settings)
- **Summary:** Spike: KYB Stripe Connect para org_admin/business_owner crear organización
- **Labels:** `backend, connector, fase-4, settings, row-r047, deferred`
- **Acceptance:** Estructura Express Account · webhooks · UX banner KYB · onboarding link Stripe-hosted
- **Blocks:** Story Settings org create (futuro)

### Spike 6 — Veriff/Sumsub KYC integración (deferred Settings)
- **Summary:** Spike: provider KYC profesional (coach/health_pro)
- **Labels:** `backend, connector, fase-4, settings, row-r047, deferred`
- **Acceptance:** Provider elegido (Veriff vs Sumsub) · API integration · costes · UX banner post-onboarding
- **Blocks:** Story Settings KYC banner (futuro)

---

## §5 — Enablers (transversales)

### Enabler 1 — Playwright config + 12 specs auth
- **Summary:** Setup Playwright + escribir 12 specs e2e cubriendo todos los flows R001 (login email/sso/2fa, register, verify, recovery, magic-link, logout, onboarding skip)
- **Labels:** `infra, fase-1, auth, row-r001, ci-local, setup`
- **Acceptance:** `playwright.config.ts` · CI integration · 12 specs verdes · MSW activo en e2e
- **Cubre gap:** GAP-R001-07

### Enabler 2 — Storybook setup + 8 stories auth components
- **Summary:** Setup Storybook + stories para LoginForm, RegisterForm, RoleSelect, MagicLinkForm, TwoFaForm, VerifyEmailForm, RecoveryRequestForm, RecoveryConfirmForm
- **Labels:** `infra, fase-2, auth, row-r001, setup`
- **Acceptance:** Storybook live local · 8 stories con todos los estados (default, loading, error, success)
- **Cubre gap:** GAP-R001-14

### Enabler 3 — next-intl activación + messages base ES/EN/CA prep
- **Summary:** Activar `next-intl` provider · `messages/es.json` con keys auth + landing · stub `en.json` y `ca.json` · cambio idioma en LangPicker
- **Labels:** `frontend, infra, fase-2, i18n, row-r001`
- **Acceptance:** Provider en root layout · keys auth migradas · `useTranslations()` en componentes auth
- **Cubre gap:** GAP-R001-15

### Enabler 4 — registry-validate script + pre-commit hook
- **Summary:** Crear `frontend/scripts/registry-validate.mjs` que valida `registry.json` (schema, dangling refs, missing files) + integrar pre-commit + CI gate
- **Labels:** `infra, fase-1, docs, ci-local, setup`
- **Acceptance:** `npm run registry:validate` retorna 0 si OK · bloquea commit si fallos · GitHub Actions step
- **Cubre gap:** GAP-R001-28

### Enabler 5 — data-page-id / data-component-id audit + lint rule
- **Summary:** Audit existing pages/components añade `data-page-id`/`data-component-id` faltantes + ESLint rule custom valida en pre-commit
- **Labels:** `frontend, infra, fase-1, row-r001, docs`
- **Acceptance:** 100% pages tienen `data-page-id` · 100% top-level components tienen `data-component-id` · lint rule activa
- **Cubre gap:** GAP-R001-27

---

## §6 — Technical Tasks (por Story descomposición)

### Story 1 (2FA recovery) — 2 tasks
- T1.1: `frontend(R01.Cxxx-2fa-recovery): página /login/2fa/recovery + form recovery_code`
- T1.2: `frontend(CMP-R01.C04-AUTH-TwoFaForm): añadir link "Usar recovery code" navigando a nueva página`

### Story 2 (Onboarding R004) — 12 tasks
- T2.1: `infra(middleware): proteger /onboarding/* (auth + !onboarding_completed)`
- T2.2: `frontend(R004.C001-WelcomeAtleta): página + componente`
- T2.3: `frontend(R004.C002-Profile): form first_name+last_name+dob+gender + RHF+zod`
- T2.4: `frontend(R004.C003-Sports): multi-select 8 deportes`
- T2.5: `frontend(R004.C004-Objective): single-select 4-6 opciones`
- T2.6: `frontend(R004.C005-Equipment): multi-select opcional`
- T2.7: `backend(API-POST-onboarding-profile): contrato Zod + handler MSW`
- T2.8: `backend(API-POST-onboarding-sports): contrato + handler`
- T2.9: `backend(API-POST-onboarding-objective): contrato + handler`
- T2.10: `backend(API-POST-onboarding-equipment): contrato + handler`
- T2.11: `backend(API-POST-onboarding-complete): contrato + handler + flag onboarding_completed_at`
- T2.12: `frontend(R01.C08-VerifyEmailForm): cambiar redirect post-verified a /onboarding`

### Story 3 (Skip onboarding) — 2 tasks
- T3.1: `backend(API-POST-onboarding-skip): contrato + handler + flag onboarding_skipped_at`
- T3.2: `frontend(R007-DashboardBanner): banner "Completa tu perfil" si user.onboarding_skipped_at`

### Story 4 (Admin login stub) — 4 tasks
- T4.1: `infra(subdomain rewrite): Vercel/CDN subdomain admin.trainingview.dev → app/(auth-admin)/`
- T4.2: `frontend(R-admin.C001-LoginStrict): página + form anti-enum`
- T4.3: `backend(API-POST-auth-admin-login): contrato Zod + handler MSW dedicado anti-enum`
- T4.4: `frontend(layout admin): app/(auth-admin)/layout.tsx + cookie tv_admin_auth handling`

### Story 5 (RN-A-000 backend) — depende Spike 4
- T5.1: `backend(SQL migration): user_role_assignments insert logic en verify-email vs onboarding`
- T5.2: `backend(MSW handler verify-email): reflejar lógica final post-Spike`

### Story 6 (Dashboard placeholder) — 2 tasks
- T6.1: `frontend(PAGE-R07-home): refactor StatCards + WidgetCards a tokens 100%`
- T6.2: `frontend(R07): añadir marca "[mock]" visible en cada widget hardcoded`

### Story 7 (Callbacks OAuth/magic-link stub) — 4 tasks
- T7.1: `frontend(/auth/sso/callback): página handler con read query + login/register branch`
- T7.2: `frontend(/auth/magic-link/callback): página handler`
- T7.3: `backend(API-GET-auth-sso-callback): contrato + handler MSW`
- T7.4: `backend(API-GET-auth-magic-link-callback): contrato + handler MSW`

### Story 8 (Microsoft SSO) — 3 tasks
- T8.1: `backend(AuthSsoProviderSchema): extender enum con microsoft`
- T8.2: `frontend(SocialButton Microsoft): R01.C01 + R01.C07`
- T8.3: `connector(Azure AD): docs setup + .env.example client_id/secret`

### Story 9 (RGPD age gate) — 2 tasks
- T9.1: `backend(DTO-AuthRegisterRequest): añadir dob + age ≥14 refine validation`
- T9.2: `frontend(R01.C07-RegisterForm): DateInput dob + client validation`

### Story 10 (reCAPTCHA v3) — 3 tasks
- T10.1: `infra(RecaptchaProvider): setup root layout + env REACT_APP_RECAPTCHA_SITEKEY`
- T10.2: `frontend(forms login+register+recovery+magic-link): integrar useRecaptcha hook`
- T10.3: `backend(handlers): aceptar token + validate (mock skip si no live key)`

### Story 11 (Cookie secure prod) — 1 task
- T11.1: `infra(middleware): cookie httpOnly:true + secure:true en NODE_ENV=production + tests`

### Story 12 (Verify link alt) — 2 tasks
- T12.1: `backend(API-POST-auth-verify-email-link): contrato + handler GET con token`
- T12.2: `frontend(/register/verify/[token]): página handler link`

### Story 13 (Contact form backend) — 2 tasks
- T13.1: `backend(API-POST-public-contact): contrato Zod + handler MSW + fixture`
- T13.2: `frontend(R001.C005-ContactForm): conectar a contractFn en lugar de mock client-side`

**Subtotal Tasks: 39.**

---

## §7 — DAG dependencies (orden ejecución sugerido)

```
EPIC R001
├── Spike 1 (Figma R004) ──► Story 2 ──► Tasks T2.1-T2.12
├── Spike 2 (Figma admin + super-admin model) ──► Story 4 ──► Tasks T4.1-T4.4
├── Spike 3 (SSO providers) ──► Story 7 + Story 8
├── Spike 4 (RN-A-000) ──► Story 5 + Story 2
├── Story 1 (2FA recovery) [no deps]
├── Story 3 (skip onboarding) ──► after Story 2 backend tasks
├── Story 6 (dashboard placeholder) [no deps]
├── Story 9 (RGPD age) [no deps]
├── Story 10 (reCAPTCHA) [no deps but blocked-by Enabler 4 idéal]
├── Story 11 (cookie secure) [no deps]
├── Story 12 (verify link) [no deps]
├── Story 13 (contact backend) [no deps]
├── Enabler 1 (Playwright) ──► validation gate todas Stories
├── Enabler 2 (Storybook) [no deps]
├── Enabler 3 (next-intl) [no deps]
├── Enabler 4 (registry-validate) ──► gate todos cambios futuros
├── Enabler 5 (data-attrs audit) [no deps]
└── Spikes 5-6 (KYB Stripe + KYC Veriff) ──► Settings Epic deferred
```

**Critical path:** Spike 1 + Spike 4 → Story 2 (más bloqueantes para cierre flow extremo-a-extremo).

---

## §8 — Plan de ejecución MCP atlassian

Orden creación tickets (uno-a-uno):

1. Crear EPIC R001 → guardar `epic_key` (TV-XXX)
2. Crear 6 Spikes con `Epic Link = epic_key`
3. Crear 13 User Stories con `Epic Link = epic_key`
4. Crear 5 Enablers con `Epic Link = epic_key`
5. Crear ~39 Technical Tasks como subtarea o `parent_link` cada Story respectiva
6. Pasada `createIssueLink` para cada `Blocks` documentado en §7
7. Asignar `customfield_10077 = 🟢 OK` a Epic + Stories
8. Pasada `editJiraIssue` opcional Sprint asignación (cuando user lo decida)

**Tiempo estimado:** ~3-5min por ticket × ~64 tickets = 3-5h. Se puede paralelizar parcialmente (varios `createJiraIssue` MCP en mismo turn).

---

## §9 — Cierre

- Total tickets a crear: **64** (1 Epic + 6 Spikes + 13 Stories + 5 Enablers + 39 Tasks).
- Cubre 30 gaps (P0×6 + P1×11 + P2×11 + P3×1 + 1 GAP-30 ya cerrado en Fase B.1b).
- Preserva nomenclatura legacy `R01.Cnn` (refactor canónico TV-25 Fase 3 deferred).
- Compatible con DAG Stories funcionales cross-stack y Tasks por capa.
- Output Fase C: tickets cargados + JQL `project=TV AND labels=row-r001` retorna ≥64 issues.

**Siguiente paso:** ejecutar §8 plan de creación MCP con la orquestación correspondiente. Luego Fase D arranca con Spike 1 + Spike 2 + Spike 4 en paralelo, y critical path Story 2 cuando Spikes 1+4 estén closed.
