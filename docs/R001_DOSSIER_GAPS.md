# R001 — DOSSIER de GAPS (auditoría drift docs ↔ código ↔ Figma ↔ Jira)

> **Generado:** 2026-04-25 — cruzando `R001_DOSSIER_FLOWS.md` (target) vs estado real código (`frontend/`) + `registry.json` post-sync + Figma frames + tickets Jira existentes.
> **Scope:** R001 (Landing + Auth + Recovery + Register + Verify) + R004 (Onboarding atleta) + R007 (Dashboard /inicio) + R-admin (Subdomain login Spike).
> **Lectura:** cada gap tiene severidad (P0 bloqueante MVP funcional · P1 importante no-bloqueante · P2 mejora · P3 deferred), bloqueante sí/no, ticket target Jira (a crear en Fase C), y su flow de origen.

---

## §1 — Tabla resumen de gaps

| ID | Gap | Severidad | Bloqueante | Flow afectado | Ticket target |
|---|---|---|---|---|---|
| GAP-R001-01 | Página `/login/2fa/recovery` UI no existe (schema Zod + handler MSW operativos) | **P0** | No (UI exclusiva) | FLW-2fa-pending-recovery-code-submit | Story `Como atleta quiero login 2FA con recovery code` + Task `frontend(R01.Cxxx-2fa-recovery-page)` |
| GAP-R001-02 | Onboarding atleta R004.C001-C005 sin frames Figma diseñados ni implementación | **P0** | Sí (cierra flow registro→onboarding→/inicio) | FLW-onboarding-r004-* (welcome, profile, sports, objective, equipment, complete, skip) | Spike `Diseño frames Figma R004 onboarding atleta` + Story `Como atleta quiero hacer onboarding inicial` + 6 Tasks frontend + 6 Tasks backend (contratos Zod) |
| GAP-R001-03 | Admin Portal subdomain `admin.trainingview.dev` — sin frames Figma, sin Epic, sin route auth-admin, sin super_admin model en UserRoleSchema | **P0** | Sí (decisión scope: Spike + stub aprobado) | FLW-anon-login-admin-strict, FLW-anon-login-admin-reject | Spike `Diseñar frames Figma admin + super-admin DB seed` + Spike `SSO real provider election` + Task `frontend(R-admin.C001-login-stub)` + Task `infra(subdomain rewrite Vercel)` |
| GAP-R001-04 | Dashboard `/inicio` R007 = placeholder con datos hardcoded "Martí" — widgets sin API real (StatCards y Widgets sin contratos GET-sessions-next, GET-coach-info, GET-recent-activity, GET-group) | **P1** | No (placeholder funcional aceptable transitorio) | FLW-athlete-dashboard-load | Story `Como atleta quiero dashboard placeholder con tokens correctos` + Tasks frontend (limpiar hardcode + theme tokens) + Spike backend (contratos Fase 2) |
| GAP-R001-05 | OAuth callbacks `/auth/sso/callback` y `/auth/magic-link/callback` no existen (frontend ni backend; schemas no incluyen callbacks) | **P1** | No (Fase 2 backend, stub frontend pendiente) | FLW-anon-login-magic-link-callback, FLW-anon-login-sso-callback | Spike backend `Definir contratos sso/callback + magic-link/callback` + Stub frontend con MSW + Task `frontend(R01-callbacks-stub)` |
| GAP-R001-06 | Microsoft SSO no soportado en `AuthSsoProviderSchema` (solo `google` y `apple`). CLAUDE.md §6 + Q&A piden Microsoft | **P1** | No (Q&A canónica) | FLW-anon-login-sso-microsoft-start | Task `backend(API-POST-auth-sso-start): extender enum provider con microsoft` + Task `frontend(R01.C01-sso-microsoft-button)` |
| GAP-R001-07 | Tests Playwright ausentes — no existe `e2e/`, no hay specs auth, no hay configuración Playwright | **P1** | No (calidad) | Todos los flows R001 | Enabler `Playwright config + 12 specs auth (login email/sso/2fa, register, verify, recovery, logout)` |
| GAP-R001-08 | RGPD age gate (`dob` field para verificar ≥14) no presente en `AuthRegisterRequestSchema`. Q&A canónica RGPD edad mín 14 | **P1** | Sí (compliance RGPD MVP) | FLW-anon-register-form-age-block | Task `backend(DTO-AuthRegisterRequest): añadir dob + validación age ≥14` + Task `frontend(R01.C07-RegisterForm): DateInput dob + client validation` |
| GAP-R001-09 | reCAPTCHA v3 no integrado. Q&A canónica anti-bot register/login/recovery | **P1** | No (post-MVP aceptable; RN canónica lo pide para producción) | FLW login + register + recovery + magic-link | Enabler `reCAPTCHA v3 setup + RecaptchaProvider` + Tasks frontend integración 4 forms |
| GAP-R001-10 | Cookie `tv_mock_auth` actualmente `httpOnly=false` — válido para DEV pero NO para producción. CLAUDE.md menciona; semgrep `tv-cookie-security` debe alertar | **P1** | Sí (seguridad producción) | FLW logout + middleware | Task `infra(middleware): cookie httpOnly:true + secure:true en NODE_ENV=production` + Test semgrep validation |
| GAP-R001-11 | Email verify success NO crea `user_role_assignments(role=role-elegido)` según schema actual (mock no lo simula). RN-A-000 estricto dice siempre `athlete`; lógica producción ambigua | **P0** | Sí (lógica negocio crítica) | FLW-anon-verify-email-success | Spike `Backend: lógica creación user_role_assignments en verify-email vs onboarding R004 entry` (resuelve OQ-FLOW-02) |
| GAP-R001-12 | Tras verify-email, redirect actual = `/` (Landing pública si !auth o /inicio si auth). Target = `/onboarding` para flujo extremo-a-extremo | **P0** | Sí (cierra flow) | FLW-anon-verify-email-success → FLW-onboarding-r004-welcome | Task `frontend(R01.C08-VerifyEmailForm): cambiar redirect a /onboarding tras verified` + middleware ruta `/onboarding/*` (auth, !onboarding_completed) |
| GAP-R001-13 | Email verify NO ofrece link clickable alternative — solo OTP 6-digit. UIUX Spec mencionaba ambos (OQ-FLOW-07) | **P1** | No | FLW-anon-verify-email-success | Spike `Producto: OTP vs link en email verify` |
| GAP-R001-14 | Storybook stories ausentes — sin `*.stories.tsx`, sin documentación visual componentes auth | **P2** | No | Componentes auth (LoginForm, RegisterForm, etc.) | Enabler `Storybook setup + 8 stories auth components` |
| GAP-R001-15 | i18n provider no activo — todo hardcoded ES. `next-intl` declarada en stack pero no integrada | **P2** | No | Toda UI R001 | Enabler `next-intl activación + messages.ts ES base + ES/EN/CA prep` |
| GAP-R001-16 | 2FA enroll/disable post-auth UI (Settings R047) deferred | **P2** | No | FLW-athlete-2fa-enroll, FLW-athlete-2fa-disable | Story `Settings R047 — 2FA enroll/disable` (deferred Epic Settings) |
| GAP-R001-17 | KYC banner post-onboarding lazy (Veriff/Sumsub) — diferido | **P2** | No | FLW-athlete-upgrade-coach | Story `Settings — KYC banner pro` (deferred Epic) |
| GAP-R001-18 | Crear organización + KYB (Stripe Connect) — diferido Epic Settings | **P2** | No | FLW-athlete-create-org | Story `Settings — Crear organización + KYB` (deferred Epic) |
| GAP-R001-19 | Drift nomenclatura legacy `R01.Cnn` en código auth vs canónica `R001.Cnnn` Figma. TV-25 Fase 3 deferred per decisión | **P2** | No | Refactor IDs componentes auth | TV-25 Epic existente (Fase 3) |
| GAP-R001-20 | Endpoints onboarding (`/onboarding/profile`, `/onboarding/sports`, `/onboarding/objective`, `/onboarding/equipment`, `/onboarding/complete`, `/onboarding/skip`) — sin contrato Zod, sin handler MSW | **P0** | Sí (funcional onboarding) | FLW-onboarding-r004-* | 6 Tasks `backend/connector(API-POST-onboarding-*)` con DTO Zod + MSW handlers + fixtures |
| GAP-R001-21 | Endpoint `/auth/admin/login` no existe (sin contrato Zod, sin handler MSW dedicado) | **P1** | No (Spike scope) | FLW-anon-login-admin-strict | Task `backend(API-POST-auth-admin-login)` con DTO Zod + handler MSW anti-enum |
| GAP-R001-22 | Endpoints role upgrade (`/users/me/role-upgrade`) y org create (`/orgs`) — diferidos Settings | **P2** | No | FLW-athlete-upgrade-coach, FLW-athlete-create-org | Settings Epic |
| GAP-R001-23 | Endpoint `/public/contact` deferred (form C005 hace mock client-side) | **P1** | No | FLW-anon-contact-submit | Task `backend(API-POST-public-contact)` + handler MSW |
| GAP-R001-24 | Endpoints `/public/kb/categories` y `/public/kb/articles` deferred (FAQ C004 + Help C018 hardcoded) | **P2** | No | FLW-anon-faq-search, FLW-R001.C018-search | Tasks backend KB content + handlers MSW |
| GAP-R001-25 | Endpoint `/public/plans` deferred (Pricing C002 hardcoded) | **P2** | No | (no flow asignado, página estática) | Task `backend(API-GET-public-plans)` + handler MSW (post-MVP cuando Stripe Catalog live) |
| GAP-R001-26 | Newsletter subscribe deferred (Blog C019 sin endpoint) | **P3** | No | FLW-R001.C019-newsletter-subscribe | Task connector (Mailchimp/Brevo) |
| GAP-R001-27 | Atributos DOM `data-page-id` + `data-component-id` no auditados — required per FRONTEND_ID_SCHEMA.md | **P2** | No (calidad) | Toda UI | Enabler `pre-commit hook valida data-* attributes en pages/components` + Task `audit existing components` |
| GAP-R001-28 | `npm run registry:validate` script mencionado en FRONTEND_ID_SCHEMA.md — NO EXISTE en `package.json` ni `scripts/` | **P2** | No | Validación drift continuo | Enabler `Crear scripts/registry-validate.mjs + integrar pre-commit + CI` |
| GAP-R001-29 | Excel handoff `TrainingView_Design_Handoff_Master.xlsx` — pendiente sync hojas 04_FLOW_MATRIX, 06_ROUTE_MAP, 15_MODULE_SPEC, 16_DEV_PLAN, 13_CHANGELOG con entradas R001 nuevas | **P1** | No | Sincronización docs | Task docs `Sync handoff Excel R001 (Fase B.1c este sprint)` |
| GAP-R001-30 | Excel frontend `TrainingView_Frontend_Registry.xlsx` — regenerar con `python frontend/scripts/create_registry_xlsx.py` post-cambios registry.json | **P0** | Sí (cierra Fase B.1) | Sincronización SSoT | Task docs `Regenerar Excel frontend (Fase B.1b este sprint)` |

---

## §2 — Distribución por severidad

| Severidad | Count | % | Bloqueantes |
|---|---|---|---|
| P0 (bloqueante MVP funcional) | 6 | 20% | GAP-01, 02, 03, 11, 12, 20, 30 |
| P1 (importante no-bloqueante) | 11 | 37% | GAP-04, 05, 06, 07, 08, 09, 10, 13, 21, 23, 29 |
| P2 (mejora) | 11 | 37% | GAP-14..19, 22, 24, 25, 27, 28 |
| P3 (deferred) | 1 | 3% | GAP-26 |
| Total | 30 | 100% | — |

---

## §3 — Distribución por flow afectado (cobertura)

| Flow / grupo | Gaps |
|---|---|
| Login email+pwd | (cubierto, sin gaps) |
| Login OAuth | GAP-05, 06 |
| Login 2FA verify | (cubierto) |
| Login 2FA recovery | GAP-01 |
| Magic link request + callback | GAP-05 |
| Register form | GAP-08, 09, 11 |
| Email verify | GAP-11, 12, 13 |
| Recovery request + confirm | (cubierto, GAP-09 reCAPTCHA) |
| Onboarding R004 | GAP-02, 12, 20 |
| Dashboard /inicio R007 | GAP-04 |
| Logout | GAP-10 (cookie security) |
| Admin login subdomain | GAP-03, 21 |
| Settings 2FA enroll/disable | GAP-16 |
| Settings role upgrade | GAP-17, 22 |
| Settings org create + KYB | GAP-18, 22 |
| Landing C015-C027 | GAP-23, 24, 25, 26 |
| Calidad/tooling transversal | GAP-07, 14, 15, 19, 27, 28, 29, 30 |

---

## §4 — Distribución por capa

| Capa | Count | Gaps |
|---|---|---|
| Frontend (UI/UX) | 9 | GAP-01, 02 (parcial), 04 (parcial), 06 (parcial), 12, 13, 14, 16, 27 |
| Backend (contratos + lógica) | 10 | GAP-02 (parcial), 05, 08, 11, 20, 21, 22, 23, 24, 25 |
| Infra/middleware/CI | 4 | GAP-09, 10, 28, 30 |
| Docs/sync | 3 | GAP-19, 29, 30 |
| Spike (decisión) | 4 | GAP-02 (Figma), 03 (Figma + admin model), 05, 11 |

---

## §5 — Acciones inmediatas (Fase C tickets Jira a crear)

### Spikes (resolver decisiones bloqueantes)

1. **Spike: Diseñar frames Figma R004 onboarding atleta** — bloquea GAP-02. Output: 5 frames (C001-C005) en página `R001 A R007` + componentes `0 — Design System` + handoff Excel.
2. **Spike: Diseñar frames Figma admin + super-admin DB seed** — bloquea GAP-03. Output: 4-6 frames admin + decisión seed strategy.
3. **Spike: SSO real provider election** — Microsoft Azure AD (B2C vs MSA personal), Google client_id, Apple Sign In. Bloquea GAP-06 + GAP-05 implementación real.
4. **Spike: Backend lógica `user_role_assignments` post-verify-email** — resuelve OQ-FLOW-02 + GAP-11.
5. **Spike: Stripe Connect KYB flow** — bloquea GAP-18 (Settings, NO este sprint).
6. **Spike: Veriff/Sumsub KYC integración** — bloquea GAP-17 (Settings, NO este sprint).

### Stories (P0 bloqueantes este sprint)

- **Story 1:** Como atleta quiero login 2FA con recovery code (cubre GAP-01).
- **Story 2:** Como atleta quiero hacer onboarding inicial post-registro (cubre GAP-02 + GAP-12 + GAP-20).
- **Story 3:** Como atleta quiero saltar onboarding y acceder a /inicio (cubre GAP-02 skip flow).
- **Story 4:** Como super-admin quiero login estricto anti-enum en subdomain (cubre GAP-03 + GAP-21 stub).
- **Story 5:** Backend confirma RN-A-000 lógica role assignment (cubre GAP-11).

### Stories (P1)

- **Story 6:** Como atleta quiero dashboard placeholder con tokens correctos (cubre GAP-04).
- **Story 7:** Como atleta quiero callback OAuth post-redirect funcional (stub frontend) (cubre GAP-05 stub).
- **Story 8:** Como atleta quiero login con Microsoft (cubre GAP-06).
- **Story 9:** Compliance RGPD edad mínima 14 en register (cubre GAP-08).
- **Story 10:** Anti-bot reCAPTCHA v3 en forms críticos (cubre GAP-09).
- **Story 11:** Cookie auth secure en producción (cubre GAP-10).
- **Story 12:** Email verify ofrece link clickable alternativo (cubre GAP-13).
- **Story 13:** Como visitante quiero contactar al equipo con backend real (cubre GAP-23).

### Enablers (transversales)

- **Enabler 1:** Playwright config + 12 specs auth (GAP-07).
- **Enabler 2:** Storybook setup + stories auth (GAP-14).
- **Enabler 3:** next-intl activación + messages base (GAP-15).
- **Enabler 4:** registry:validate script + pre-commit hook (GAP-28).
- **Enabler 5:** data-page-id / data-component-id audit + lint rule (GAP-27).

### Tasks docs (sync inmediato Fase B)

- **Task B.1b:** Regenerar Excel frontend (GAP-30).
- **Task B.1c:** Sync hojas Excel handoff R001 (GAP-29).

### Deferred (NO este sprint)

- **TV-25 Fase 3:** Refactor nomenclatura R01.Cnn → R001.Cnnn (GAP-19).
- **Settings Epic:** Story 2FA enroll/disable, KYC banner, role upgrade, org create + KYB (GAP-16, 17, 18, 22).
- **Post-MVP:** Public plans/KB/Newsletter (GAP-24, 25, 26).

---

## §6 — Cierre

- **Total gaps detectados:** 30.
- **P0 a resolver este sprint:** 7 (incluido GAP-30 Fase B.1b sync que se cierra hoy).
- **P1 importantes este sprint:** 11.
- **P2/P3 diferidos coherentemente:** 12.
- **Spikes a crear:** 6 (4 este sprint, 2 deferred Settings).

**Output esperado de Fase C (siguiente):** crear en Jira:
- 1 Epic R001
- ~13 User Stories (5 P0 + 8 P1)
- 6 Spikes
- 5 Enablers
- ~20-30 Technical Tasks (frontend + backend + connector + infra)
- = total ~45-55 tickets para R001 sprint, NO 120 inicialmente estimados (la auditoría revela trabajo más concentrado del previsto). Tickets adicionales para C015-C027 frame-a-frame en Fase D incrementan a ~80-100.

**Métricas de éxito post-Fase C:** 100% de gaps mapeados a tickets, DAG `Blocks/Blocked-by` documentado, custom_field_10077 inicial = `🟢 OK`.
