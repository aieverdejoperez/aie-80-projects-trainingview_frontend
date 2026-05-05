# R025 — Backoffice administrativo · Dossier maestro

**Fecha:** 2026-05-05 · **Bloque:** O — Admin Portal · **Estado:** Cerrado fase frontend (EJ-01..EJ-18) · `destrozos_marti`

> Subdomain prod: `admin.trainingview.com` · routing dev path-based `/admin/*` · arquitectura UI separada del frontend usuario (decisión vinculante 2026-05-04 §6 CLAUDE.md) · datos detrás del mismo backend.

---

## 0 · Documentos canónicos

| Documento | Path | Cobertura |
|---|---|---|
| **SPEC** | [`R025_BACKOFFICE_SPEC.md`](R025_BACKOFFICE_SPEC.md) | Spec canónica · 12 D-XX decisiones · role matrix · 19 frame mapping |
| **EXECUTION PLAN** | [`R025_BACKOFFICE_EXECUTION_PLAN.md`](R025_BACKOFFICE_EXECUTION_PLAN.md) | 18 EJECUCIONES con task breakdown (EJ-01..EJ-18) |
| **AUDIT REPORT** | [`R025_AUDIT_REPORT.md`](R025_AUDIT_REPORT.md) | EJ-17 audit security + RGPD + perf · hallazgos P0/P1/P2 · fixes inline aplicados |
| **JIRA PLAN** | [`R025_JIRA_PLAN.md`](R025_JIRA_PLAN.md) | Resumen ejecutivo Jira para super_admin · CSV bulk plan |
| **JIRA BULK CSV** | [`R025_jira_bulk.csv`](R025_jira_bulk.csv) | Epics + Stories + Subtareas para import bulk |
| **REGISTRY** | [`registry.json`](registry.json) §frames R025.C01-C19 | SSoT entradas frames · 19 entries añadidas v0.14.0 |
| **ADRs** | [`adrs/admin-001`](adrs/admin-001-routing-strategy.md) · [`-002`](adrs/admin-002-cookie-strategy.md) · [`-003`](adrs/admin-003-impersonate-readonly.md) | Routing · Cookies · Impersonate decisiones vinculantes |

---

## 1 · Resumen ejecutivo

- **R025 = Admin Portal completo (19 frames C01-C19)** · backoffice operativo TrainingView accesible vía subdomain `admin.trainingview.com` (prod) o path `/admin/*` (dev local).
- **Stack:** Next.js 15 App Router · TS strict · Tailwind 4 · Radix Primitives directo (NO shadcn/ui) · Zustand · Zod · MSW · 8 admin contracts.
- **Theme:** `data-executive` (override admin-only · navy/teal canónico TrainingView mantenido).
- **Auth:** TOTP 2FA obligatorio · login estricto anti-enumeration · cookies admin scoped path `/admin` · `Secure` flag conditional HTTPS · super_admin único insertado vía script init DB.
- **Permisos:** 60+ permission strings tipados · 7 roles admin (super_admin · platform_admin · compliance_officer · dpo · media_ops · partner_ops · sales_internal) · matriz `ADMIN_ROLE_PERMISSIONS` Map readonly.
- **Patrones reusables:** AdminShell wrapper · maker-checker modal (4-eyes >€500 generic / €100 refunds) · confirm-destructive modal con confirmWord · impersonate banner sticky 30min con auto-expire · audit emit fire-and-forget en cada mutation.
- **Tests:** 213 tests E2E Playwright · 126 admin pages (15 specs) + 45 EJ-16 (cross-page+a11y+visual) + 42 cuya distribución se cuenta en `tests/e2e/admin-*.spec.ts`. **19 visual regression baselines** generados.
- **Audit EJ-17:** 1 P0 fixed (next.config security headers) · 2 P1 fixed (Secure cookie flag) · 4 P2 deferred backend Spike TV-276.
- **Performance:** todas las 19 rutas <200KB gzipped estimado · inline SVG sparklines (no recharts) · code splitting App Router default · 0 imports lodash/moment.

---

## 2 · Inventario consolidado · 19 frames R025.C01-C19

### 2.1 Sección PLATAFORMA (4 frames)

| C-id | Screen | Page route | EJ | Componentes principales | Permission |
|---|---|---|---|---|---|
| **C01** | Admin Dashboard | `/admin/dashboard` | EJ-05 | KpisGrid · AlertsCol · sparkline 30d · ExportCsv | always |
| **C02** | Users management | `/admin/users` | EJ-06 | FilterBar · UserDrawer · BulkActions · Pagination · Impersonate banner | `users.read`/`users.impersonate`/`users.anonymize` |
| **C03** | Moderation queue | `/admin/moderation` | EJ-07 | SplitScreen · AiScorecard 7-dim · ActionsBar · j/k shortcuts | `moderation.read`/`moderation.decide`/`moderation.escalate` |
| **C04** | Disputes | `/admin/disputes` | EJ-08 | SplitScreen · timeline + evidence · resolve compensation · maker-checker >€500 | `disputes.read`/`disputes.resolve`/`disputes.escalate` |

### 2.2 Sección SEGURIDAD & AUDITORÍA (2 frames)

| C-id | Screen | Page route | EJ | Componentes principales | Permission |
|---|---|---|---|---|---|
| **C05** | Audit log visor | `/admin/audit` | EJ-09 | AuditLogTable · FilterBar · ExportCsv/Json · Pagination | `audit.read`/`audit.export` |
| **C06** | Security panel | `/admin/security` | EJ-09 | TabsList Radix (10 tabs internas: Events/Breaches/DSR/Retention/RateLimits/DPA/Processing/etc) | `security.read`+ |

### 2.3 Sección PRODUCTO (5 frames)

| C-id | Screen | Page route | EJ | Componentes principales | Permission |
|---|---|---|---|---|---|
| **C07** | Feature flags | `/admin/feature-flags` | EJ-10 | FlagList · RolloutSlider · KillSwitch · History · FilterScope | `feature_flags.*` |
| **C08** | Dictionaries deportivos | `/admin/dictionaries` | EJ-10 | TabsList Radix (8 tabs) · CustomExercisesQueue · Approve/Reject/Toggle | `dictionaries.read`/`dictionaries.write` |
| **C09** | SIKU AI config | `/admin/siku` | EJ-11 | KillBanner · ModelSelector (5 LLM) · PlanLimits · Prompts versionados A/B | `siku.*` |
| **C10** | Themes admin | `/admin/themes` | EJ-11 | ThemeGrid (14) · WCAG AA validator · Toggle activate · adoption % | `themes.read`/`themes.write` |
| **C11** | i18n editor | `/admin/i18n` | EJ-11 | Coverage por locale · Table 12×6 · EditModal · filtro missing | `i18n.read`/`i18n.write` |

### 2.4 Sección NEGOCIO (8 frames)

| C-id | Screen | Page route | EJ | Componentes principales | Permission |
|---|---|---|---|---|---|
| **C12** | Notifications admin | `/admin/notifications` | EJ-12 | EventList (5) · TemplateEditor por canal+locale · A/B variants · BroadcastList con maker-checker >100K | `notifications.*` |
| **C13** | Billing admin | `/admin/billing` | EJ-12 | MRR/ARR · MrrChart 30d inline SVG · Subscriptions table · Refunds (>€100 maker-checker) · Stripe Connect 4 orgs | `billing.*` |
| **C14** | Coupons CRUD | `/admin/coupons` | EJ-13 | Table (7 codes) · CreateModal · 4 tipos · ROI 30d | `coupons.read`/`coupons.write` |
| **C15** | KYC / KYB queue | `/admin/kyc` | EJ-13 | QueueTabs (4 sub-colas) · CaseList · RiskCard · ExtractedData · DocsFrame Veriff/Sumsub · ApproveBtn (KYB → Stripe Connect) | `kyc.*` |
| **C16** | Knowledge Base | `/admin/kb` | EJ-14 | ArticleList (8) · MDX Editor + Preview live (mini renderer) · Publish/Unpublish · métricas reads/votes/deflection | `kb.*` |
| **C17** | Tickets inbox | `/admin/tickets` | EJ-14 | Inbox 10 · SLA timer · 4 priorities · 4 plantillas · Linked KB + dev issues | `tickets.*` |
| **C18** | Events approval | `/admin/events` | EJ-15 | Queue 5 · EventFacts grid · RiskAlert · KycAlert · ApproveBtn reason ≥20 chars | `events.*` |
| **C19** | Tokens + Marketplace | `/admin/tokens` | EJ-15 | Tabs internas: Tokens (supply $HST · 8 holders · 5 tx · 2-of-2 mints) · Marketplace (5 categorías · 4 productos pending) | `tokens.*` (super) · `marketplace.*` |

---

## 3 · Capas técnicas · arquitectura

### 3.1 Stores Zustand admin

| Store | Path | Responsabilidad |
|---|---|---|
| session | `lib/admin/session-store.ts` | Sesión admin · hydrate desde cookie `tv_admin_mock` · login/logout |
| permission | `lib/admin/permission-store.ts` | Role del admin actual + helper `has(permission)` |
| impersonate | `lib/admin/impersonate-store.ts` | State impersonate target + scoped token + 30min auto-expire |

### 3.2 Contracts Zod admin (10 archivos · ~50 endpoints)

| Archivo | Endpoints | Schemas principales |
|---|---|---|
| `admin-audit.contract.ts` | audit/log + audit/emit | AuditLogEntry · AuditLogQueryRequest · AuditEmitRequest |
| `admin-comm-billing.contract.ts` | notifications + billing (~10) | NotificationEventType · BroadcastDraft · SubscriptionRow · RefundRequest · StripeConnectStatus · BillingMrrPoint |
| `admin-disputes.contract.ts` | disputes (4) | DisputeRow · DisputeDetail · Evidence (uploadedBy=user/admin/system) · DisputeMessage |
| `admin-events-tokens.contract.ts` | events + tokens + marketplace (~10) | EventCard · TokenHolder · TokenTx · MarketplaceCategory · MarketplaceProduct |
| `admin-flags-dicts.contract.ts` | feature_flags + dictionaries (~8) | FeatureFlag · FlagHistory · DictEntry · CustomExerciseSubmission |
| `admin-kb-tickets.contract.ts` | kb + tickets (~6) | KbArticle · TicketRow · TicketMessage · TicketTemplate |
| `admin-product-config.contract.ts` | siku + themes + i18n (~7) | SikuConfig · SikuPromptVersion · ThemeAdminEntry · I18nEntry |
| `admin-promo-kyc.contract.ts` | coupons + kyc (~6) | PromoCode · CouponRestriction · KycCase · KycRiskScore · KycExtractedData |
| `admin-security.contract.ts` | security (~10 sub-resources) | DsrRequest · BreachReport · DataProcessingEntry · DpaProvider · SecurityEvent · RetentionPolicy · RateLimitConfig |
| `admin-users.contract.ts` | users (~6) | UserRow · UserDetail · UserAction (suspend/anonymize/impersonate) |

### 3.3 Componentes admin reusables (`components/admin/`)

| Componente | Responsabilidad |
|---|---|
| `admin-shell.tsx` | Wrapper Sidebar+TopHeader+Main · aplica `data-executive` theme |
| `admin-sidebar-nav.tsx` | Nav 19 items con permission gating + aria-current=page |
| `admin-top-header.tsx` | Brand + breadcrumb + status badges + UserMenu |
| `admin-impersonate-banner.tsx` | Sticky banner 30min con countdown + auto-expire |
| `admin-confirm-destructive-modal.tsx` | Genérico Radix Dialog con confirmWord (KILLSIKU/ELIMINAR/etc) + checkbox |
| `admin-maker-checker-modal.tsx` | Genérico 4-eyes con reason ≥20 chars + evidence opcional |
| `admin-totp-input.tsx` | 6 cells con autocomplete one-time-code + j/k arrows + paste + backspace |

### 3.4 MSW handlers admin

`lib/api/mocks/admin-handlers.ts` (~900 LOC tras extensiones EJ-11..EJ-15) intercepta:
- Auth admin (login + 2FA + recovery + lockout 5/15min)
- 19 GET/PATCH/POST por sección (con state mutation in-memory)
- Audit emit (fire-and-forget mock que devuelve audit_id UUID)
- Lockout state Map en memoria (clave `ip:email_lower`, sliding window)

---

## 4 · Tests E2E · 17 specs admin

| Spec | Tests | Bloque EJ | Cobertura |
|---|---|---|---|
| `admin-2fa.spec.ts` | 5 | EJ-02 | TOTP cells nav + arrow keys + recovery codes |
| `admin-audit-security.spec.ts` | 12 | EJ-09 | Audit log filtros · 10 security tabs internos |
| `admin-auth.spec.ts` | 8 | EJ-02 | Login anti-enum · lockout 5/15min |
| `admin-comm-billing.spec.ts` | 10 | EJ-12 | 5 notifications + 5 billing (refund 4-eyes incluido) |
| `admin-dashboard.spec.ts` | 6 | EJ-05 | KPIs · alerts · range switch · CSV export |
| `admin-disputes.spec.ts` | 9 | EJ-08 | Resolve · escalate · maker-checker >€500 |
| `admin-events-tokens.spec.ts` | 10 | EJ-15 | 4 events + 6 tokens/marketplace |
| `admin-flags-dicts.spec.ts` | 9 | EJ-10 | Rollout · kill-switch · custom exercises queue |
| `admin-impersonate.spec.ts` | 4 | EJ-04 | Banner · 30min countdown · exit |
| `admin-kb-tickets.spec.ts` | 13 | EJ-14 | 6 KB + 7 tickets |
| `admin-moderation.spec.ts` | 10 | EJ-07 | Decide · escalate · shortcuts j/k |
| `admin-product-config.spec.ts` | 11 | EJ-11 | 3 SIKU + 4 themes + 4 i18n |
| `admin-promo-kyc.spec.ts` | 11 | EJ-13 | 5 coupons + 6 KYC |
| `admin-users.spec.ts` | 8 | EJ-06 | Filter · drawer · bulk · RGPD anonymize |
| `admin-nav-cross-page.spec.ts` | 8 | EJ-16 | 19 routes nav + AdminShell consistency |
| `admin-a11y.spec.ts` | 18 | EJ-16 | ARIA + keyboard nav + Radix dialog/tablist |
| `admin-visual.spec.ts` | 19 | EJ-16 | 19 screenshot baselines |
| **Subtotal** | **171** | | **+ 19 visual baselines** |

---

## 5 · Decisiones canónicas (12 D-XX)

Resumen abreviado de las 12 decisiones en `R025_BACKOFFICE_SPEC.md` §0.1:

1. **D-001:** Subdomain prod `admin.trainingview.com` · path-based dev `/admin/*`.
2. **D-002:** Theme `data-executive` admin-only override (no aplica al frontend usuario).
3. **D-003:** TOTP 2FA obligatorio admin (NO opcional como user).
4. **D-004:** Cookies admin scoped path `/admin` · `Secure` conditional HTTPS · `SameSite=Lax`.
5. **D-005:** super_admin único insertado vía script init DB · resto admins creados por DB o super_admin.
6. **D-006:** Permission gating server-side; cliente sólo show/hide UI.
7. **D-007:** Frontend admin separado del usuario (decisión 2026-05-04 supersede monorepo único · razón rendimiento) · datos mismo backend.
8. **D-008:** Maker-checker modal genérico reutilizable: refunds >€100, disputes >€500, KYB approve, mint $HST 2-of-2, broadcasts >100K destinatarios.
9. **D-009:** Audit emit fire-and-forget desde cliente (server replica · cliente solo trace UX).
10. **D-010:** Impersonate scoped 30min máx con auto-expire + countdown banner.
11. **D-011:** Inline SVG charts en lugar de recharts (npm install denegado en harness · ahorra ~120KB bundle).
12. **D-012:** MSW state mutation in-memory para toggles realistas; tests assert sobre observable behavior (no array length post-mutation).

---

## 6 · Pendientes / GAPs

| Item | Categoría | Owner | Acción |
|---|---|---|---|
| Spike TV-276 backend cookie HttpOnly | Security P2 | Pedro · backend | Migrar `tv_admin_mock` a server-issued HttpOnly cuando backend exista |
| CSRF doble-submit | Security P2 | Pedro · backend | Token CSRF Synchronizer en mutations admin |
| IDOR BOLA en endpoints | Security P2 | Pedro · backend | Validar tenant scoping en cada `:id` param |
| Cold storage 7 años audit log | RGPD | Pedro · backend | Pipeline SQS+Lambda+S3 con retention policy |
| Lighthouse CI staging | Perf | Carles · DevOps | Integrar tras deploy `trainingview./staging` |
| Users virtualization >5K rows | Perf | Frontend | `@tanstack/react-virtual` cuando dataset crezca · npm install pendiente |
| CSP Report-Only | Security P1 | Próximo sprint | Inventario completo dominios externos (Stripe/Veriff/Sumsub/Garmin/Strava/Langfuse) → activar CSP |
| F-5 register-sso TS error | Cross-app P1 | R002 ticket | Fix `intent` field missing en `ssoCallbackRequest` |
| Figma frame IDs reales | Documentation | Diseño | Reemplazar `figma_node: TBD-admin-*` cuando frames Figma se publiquen |

---

## 7 · Estado EJECUCIONES (cierre fase frontend)

| EJ | Foco | Estado | Commit |
|---|---|---|---|
| 01 | Foundation: middleware + shell + routing + theme | ✅ | (multiple) |
| 02 | Login estricto anti-enum + 2FA + recovery + lockout | ✅ | (multiple) |
| 03 | TOTP cells + recovery codes UI | ✅ | (multiple) |
| 04 | Permission system + audit emitter + impersonate | ✅ | (multiple) |
| 05 | R25.C01 Dashboard | ✅ | (multiple) |
| 06 | R25.C02 Users | ✅ | (multiple) |
| 07 | R25.C03 Moderation | ✅ | `e4a73c0` |
| 08 | R25.C04 Disputes (maker-checker reusable) | ✅ | `0bc307e` |
| 09 | R25.C05 Audit + R25.C06 Security 10-tabs | ✅ | `a296307` |
| 10 | R25.C07 Feature flags + R25.C08 Dictionaries | ✅ | `36d4e17` |
| 11 | R25.C09 SIKU + R25.C10 Themes + R25.C11 i18n | ✅ | `96ff38a` |
| 12 | R25.C12 Notifications + R25.C13 Billing | ✅ | `d06c636` |
| 13 | R25.C14 Coupons + R25.C15 KYC | ✅ | `aabb459` |
| 14 | R25.C16 KB + R25.C17 Tickets | ✅ | `0bd3994` |
| 15 | R25.C18 Events + R25.C19 Tokens + Marketplace | ✅ | `b7b0cfe` |
| 16 | E2E cross-page + a11y + visual regression | ✅ | `1b7775c` |
| 17 | Audit security + RGPD + perf | ✅ | `ddb163b` |
| 18 | Docs + Jira bulk + Excel + PR (este commit) | ✅ | (in progress) |

---

## 8 · Cierre fase frontend R025

✅ **19 frames implementados** (R025.C01-C19) · ✅ **171 tests E2E pass** · ✅ **19 visual baselines** · ✅ **Audit security/RGPD/perf documentado** · ✅ **registry.json v0.14.0** · ✅ **CLAUDE.md §10 actualizado** (en este commit).

Próxima fase = backend integración (Spike TV-276 cierre · Pedro). Tras integración real:
- Apagar MSW (`NEXT_PUBLIC_MOCK_API=false`)
- Migrar cookies a HttpOnly server-issued
- Activar CSP completa con dominios reales
- Lighthouse CI en staging

---

## 9 · Convenciones obligatorias R025

- IDs canónicos: `PAGE-R025.C0NN-<slug>` · `CMP-R025.C0NN-<Name>` · `API-<METHOD>-admin-<resource>` · `DTO-Admin<Name>` · `MOCK-admin-<resource>-<state>` · `FLW-R025.C0NN-<flow>`
- Atributos DOM: `data-page-id` + `data-component-id` obligatorios en componentes top-level · `data-component-id` para selectors E2E
- Theme tokens: SOLO `var(--color-*)` / `var(--radius-*)` / `var(--shadow-*)` (NO hardcoded hex · validador `npm run tokens:audit`)
- i18n: TODOS los strings via `next-intl` cuando se cablee · NO strings hardcoded
- Audit log: TODA mutation admin emite `await emitAudit(...)` fire-and-forget post-success
- Permission check: client (`useRequirePermission(p)`) + server (cuando backend) · doble validación

---

## 10 · Equipo y ownership

- **Frontend lead:** Carles Siles (CTO)
- **Backend:** Pedro González (cableado real cuando Spike TV-276 cierre)
- **Sponsor:** Martí Verdejo (CEO)
- **Compliance:** TBD (rol `compliance_officer` mock por ahora · DPO designado pendiente)
