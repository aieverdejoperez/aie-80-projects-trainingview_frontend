# R025 — BACKOFFICE / ADMIN PORTAL — Plan de ejecución

> **Complementa:** [`R025_BACKOFFICE_SPEC.md`](R025_BACKOFFICE_SPEC.md) (estructura + skills por fase).
>
> **Propósito:** listado denso, ordenado, ejecutable de **toda** la implementación R025 (19 frames + acceso + shell + APIs + tests + docs + Jira + GitHub). Cada sesión Claude Code se mapea a una **EJECUCIÓN** numerada que produce entregables verificables. Diseñado para que un ingeniero frontend que NO ha tocado el código pueda arrancar desde la EJECUCIÓN 01 y avanzar.
>
> **Stack obligatorio por pieza:** TypeScript strict · Next.js 15 App Router · Tailwind 4 · Radix Primitives directo (NO shadcn) · cva variants · TanStack Query · Zustand · Zod · MSW · next-intl · Iconsax (variant `bold` admin).
>
> **Patrón JIRA por ruta** (CLAUDE.md§8 + naming §10): cada ruta canónica = 1 Epic. Stories planas hijas. Subtareas frontend+backend obligatorias.

---

## 0 · Pre-requisitos antes de EJECUCIÓN 01

- [ ] Spike TV-276 cerrado (super-admin model + DB seed script ejecutado).
- [ ] Backend confirma extensión `users.role` enum: `super_admin | platform_admin | compliance_officer | dpo` + tabla `portal_team_members`.
- [ ] Cookie domain `.trainingview.com` (prod) / `.localhost` (dev) configurada.
- [ ] DNS dev: `admin.localhost:3100` resuelve (`/etc/hosts` o equiv. Windows).
- [ ] `frontend/lib/components/admin/` directorio creado.
- [ ] `frontend/app/(auth-admin)/` directorio creado con `_middleware.ts` skeleton.

---

## 1 · Resumen plan por EJECUCIONES (visión de pájaro)

| Ej | Foco | Frames/Rutas | Output | Skills clave |
|---|---|---|---|---|
| 01 | Foundation: middleware + shell + theme admin | infraestructura | `(auth-admin)/_middleware.ts` + `AdminShell` + tokens | `/architect` `/nextjs-app-router-patterns` |
| 02 | Acceso 1/2: Login estricto anti-enum | R-admin.C001 + `/admin/login` | login form + Zod + MSW + lockout | `/broken-authentication` `/auth-implementation-patterns` `/xss-html-injection` `/impeccable` |
| 03 | Acceso 2/2: 2FA + recovery + step-up | R-admin.C002–C004 + `/admin/login/2fa` `/recovery` `/locked` | flujo TOTP + recovery codes + step-up | `/auth-implementation-patterns` `/secrets-management` `/ui-ux-pro-max` `/impeccable` |
| 04 | Permission system + audit emitter cliente | infraestructura | `useAdminPermissionStore` + `auditClient` + impersonate banner | `/idor-testing` `/api-security-best-practices` `/zustand-store-ts` |
| 05 | R25.C01 Dashboard | `/admin/dashboard` | 8 KPI cards + alertas + drill-down | `/data-visualization` `/kpi-dashboard-design` `/ui-ux-pro-max` `/impeccable` |
| 06 | R25.C02 Users management | `/admin/users` | tabla virtualizada + drawer + bulk + impersonate | `/react-component-performance` `/idor-testing` `/gdpr-data-handling` `/impeccable` |
| 07 | R25.C03 Moderation | `/admin/moderation` | cola split-screen + acciones + AI score | `/ui-pattern` (master-detail) `/impeccable` |
| 08 | R25.C04 Disputes | `/admin/disputes` | timeline + resolver + maker-checker | `/ux-flow` `/ui-ux-pro-max` `/impeccable` |
| 09 | R25.C05 Audit log + R25.C06 Security panel | `/admin/audit` `/admin/security/*` | 10 sub-tabs panel + visor + alertas | `/gdpr-data-handling` `/security-audit` `/impeccable` |
| 10 | R25.C07 Feature flags + R25.C08 Dictionaries | `/admin/feature-flags` `/admin/dictionaries` | CRUD + scope + history | `/ui-ux-pro-max` `/impeccable` |
| 11 | R25.C09 SIKU + R25.C10 Themes + R25.C11 i18n | `/admin/siku` `/admin/themes` `/admin/i18n` | config IA + theme editor + i18n editor | `/llm-ops` `/theme-factory` `/ui-ux-pro-max` `/impeccable` |
| 12 | R25.C12 Notifications + R25.C13 Billing | `/admin/notifications` `/admin/billing` | broadcast + Stripe Connect + refunds | `/stripe-integration` `/pci-compliance` `/impeccable` |
| 13 | R25.C14 Coupons + R25.C15 KYC | `/admin/coupons` `/admin/kyc` | promo CRUD + KYC queue | `/ui-ux-pro-max` `/impeccable` |
| 14 | R25.C16 KB + R25.C17 Tickets | `/admin/kb` `/admin/tickets` | MDX editor + ticket bandeja | `/copy-editing` `/ui-ux-pro-max` `/impeccable` |
| 15 | R25.C18 Events + R25.C19 Tokens + Marketplace | `/admin/events` `/admin/tokens` `/admin/marketplace` | aprobación queues | `/blockchain-developer` (tokens) `/impeccable` |
| 16 | E2E tests + visual regression + accesibilidad | tests | Playwright suites + a11y | `/playwright-skill` `/wcag-audit-patterns` `/screen-reader-testing` |
| 17 | Auditoría seguridad + RGPD + perf | audit | hallazgos + fixes P0/P1 | `/security-audit` `/gdpr-data-handling` `/web-performance-optimization` |
| 18 | Documentación + Jira bulk + GitHub PR + Excel | docs | dossiers · CSV bulk Jira · PR · regenera Excel | `/jira-automation` `/git-pr-workflows-pr-enhance` `/xlsx` |

**Total estimado:** 18 ejecuciones · ~3–6h cada una · ~70h trabajo dirigido.

---

## 2 · EJECUCIÓN 01 · Foundation backoffice (infraestructura)

### 2.1 Objetivo
Levantar la infraestructura mínima para que cualquier ruta `/admin/*` funcione: subdomain routing, middleware role-check, cookie domain, theme admin, AdminShell base.

### 2.2 Skills imperativas (5)
1. `/architect` — decisiones arquitectónicas subdomain routing
2. `/nextjs-app-router-patterns` — `app/(auth-admin)/` + intercepting routes para drawer
3. `/architecture-decision-records` — ADR-admin-001 a ADR-admin-005
4. `/zustand-store-ts` — `useAdminSessionStore` tipado
5. `/impeccable` — pase visual final shell

### 2.3 Tareas (orden estricto)

**T01.01** — Crear `app/(auth-admin)/layout.tsx` con `<AdminShell>` y theme provider forzado a `Summit`.
- Lenguaje: TSX
- Componentes: importa `AdminShell` (a crear T01.06)
- Verificación: `/admin/dummy` (página fake) renderiza shell

**T01.02** — Crear `app/(auth-admin)/_middleware.ts` (server middleware) con:
- Detect `host` header.
- Si host !== `admin.trainingview.com` (prod) / `admin.localhost:3100` (dev) → 404.
- Lectura cookie HttpOnly `tv_session`.
- Verificación rol via `/api/v1/auth/whoami` (role check `super_admin|platform_admin|compliance_officer|dpo|media_ops|partner_ops|sales_internal`).
- Si NO admin → redirect `/admin/login` con flag `?reason=invalid_role` (NO se distingue al usuario, es genérico).
- Si admin pero no 2FA verified en sesión → step-up `/admin/login/2fa?continue=...`.

**T01.03** — Crear ADR `frontend/docs/adrs/admin-001-subdomain-routing.md`.
**T01.04** — Crear ADR `frontend/docs/adrs/admin-002-sso-cookie-domain.md`.
**T01.05** — Crear ADR `frontend/docs/adrs/admin-003-impersonate-readonly-30min.md`.

**T01.06** — Implementar `lib/components/admin/AdminShell.tsx`:
- Props: `children`, opcional `pageTitle`.
- Estructura: `<aside>` Sidebar 240px fijo + `<header>` TopHeader 56px + `<main>` 1200×H scrollable + slot `<aside>` drawer parallel route.
- Tokens via CSS vars Summit theme.
- `data-page-id` y `data-component-id` obligatorios.
- a11y: `<nav aria-label="Admin navigation">`, `<main role="main">`, skip-link.

**T01.07** — Implementar `lib/components/admin/AdminSidebarNav.tsx`:
- Lista links 19 frames agrupados (Plataforma · Producto · Negocio · Seguridad · Sistema).
- Active state vía `usePathname()`.
- Iconos Iconsax variant `bold`.
- Colapso por sección con animación 200ms.

**T01.08** — Implementar `lib/components/admin/AdminTopHeader.tsx`:
- Brand "TrainingView Admin" + role badge dinámico.
- Slot impersonate banner (T04.04).
- UserMenu (avatar + dropdown: 2FA settings, theme switcher, logout).
- Cmd+K activador (CommandPalette T04.07).

**T01.09** — Implementar `lib/stores/admin-session-store.ts`:
```ts
export const useAdminSessionStore = create<{
  user: AdminUser | null
  twoFactorVerified: boolean
  setSession(user: AdminUser, tfa: boolean): void
  clear(): void
}>(...)
```

**T01.10** — Configurar `next.config.ts` para reconocer admin host: rewrites o variables `NEXT_PUBLIC_ADMIN_HOST`.

**T01.11** — Documentar arranque dev en `frontend/docs/R025_DOSSIER.md` (nuevo):
- Cómo correr `npm run dev` con `admin.localhost:3100`.
- `/etc/hosts` (Linux/Mac) o `C:\Windows\System32\drivers\etc\hosts` (Win).

### 2.4 Verificación EJ-01
- [ ] Visitar `http://admin.localhost:3100/admin/dashboard` sin sesión → redirect `/admin/login`.
- [ ] Visitar `http://localhost:3100/admin/dashboard` → 404.
- [ ] Lint + typecheck verdes.
- [ ] Pre-commit `npm run tokens:audit` verde (0 hardcoded hex).

### 2.5 Jira EJ-01
**Epic raíz:** `[Infra]   --->   (Backoffice subdomain + middleware + AdminShell)`
- Story `[Infra]   --->   (Subdomain routing app/(auth-admin) + host detect)` · subtareas: frontend (middleware+rewrite), backend (CORS whitelist)
- Story `[Infra]   --->   (AdminShell + Sidebar + TopHeader)` · subtareas: frontend (componentes), backend (endpoint `whoami` admin role)
- Story `[Infra]   --->   (ADRs admin-001/002/003)` · subtarea documentación

### 2.6 GitHub
- Branch `feature/TV-XXX-r025-foundation`
- Commits Conventional: `feat(R025): scaffold AdminShell + middleware`, `docs(adrs): admin subdomain routing decision`

---

## 3 · EJECUCIÓN 02 · Acceso 1/2 — Login estricto anti-enum (R-admin.C001)

### 3.1 Objetivo
`/admin/login` con login estricto anti-enumeración + lockout + UI premium institucional.

### 3.2 Skills imperativas (6)
1. `/broken-authentication` — OWASP A07
2. `/auth-implementation-patterns` — JWT 15m+refresh
3. `/xss-html-injection` — escape estricto inputs
4. `/zod-validation-expert` — schema con error map español genérico
5. `/ui-ux-pro-max` — UI institucional sobria
6. `/impeccable` — pase visual final

### 3.3 Tareas

**T02.01** — Crear contrato Zod `lib/api/contracts/auth-admin.contract.ts`:
```ts
export const AdminLoginRequest = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  rememberDevice: z.boolean().default(false),
})
export const AdminLoginResponse = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), requires2FA: z.boolean(), challenge: z.string().optional() }),
  z.object({ ok: z.literal(false), code: z.literal('invalid_credentials'), message: z.string() }),
  z.object({ ok: z.literal(false), code: z.literal('account_locked'), retryAfterSeconds: z.number() }),
])
```

**T02.02** — MSW handler `lib/mocks/handlers/admin-auth.ts`:
- `super.admin@trainingview.com` + `Test1234!` → `{ok:true, requires2FA:true, challenge:'mock-challenge'}`
- cualquier otro → `{ok:false, code:'invalid_credentials', message:'Invalid credentials'}` (genérico)
- Tras 5 fallos en 15min → `account_locked` 900s

**T02.03** — Implementar `app/(auth-admin)/login/page.tsx`:
- Layout split: izquierda branding `AdminBranding` (50%) + derecha form (50%) max-w-440px.
- Form fields: email, password, remember device toggle.
- Submit → `POST /api/v1/auth/admin/login` (mockeado).
- Error state → mensaje genérico "Credenciales no válidas." (NO distinguir email/password/rol).
- Locked state → countdown + texto "Cuenta bloqueada temporalmente. Reintenta en X."
- Success requires2FA → router.push `/admin/login/2fa?challenge=...`
- a11y: `aria-invalid` campos · `role="alert"` errores.

**T02.04** — Componente `lib/components/admin/AdminLoginForm.tsx` (reutilizable).
**T02.05** — Componente `lib/components/admin/AdminBranding.tsx` (logo + tagline + theme summit).
**T02.06** — Tests unitarios: schema válido/inválido, 5 fallos lockout, locale es-ES.
**T02.07** — Test E2E Playwright `/admin/login` happy + error + lockout.

**T02.08** — Auditoría seguridad sub-tarea:
- Aplicar `/broken-authentication` checklist:
  - [ ] No CSRF token en GET (form usa POST con CSRF cookie)
  - [ ] Rate limit 5/15min IP+email combinado
  - [ ] Password NO loggeado nunca
  - [ ] HTTP only secure cookie
  - [ ] Headers `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Strict-Transport-Security`

### 3.4 Verificación EJ-02
- [ ] Email inexistente → mismo mensaje que password mal
- [ ] 5 intentos → 15min lockout
- [ ] Locale es-ES correcto
- [ ] WCAG AA contraste validado
- [ ] No leaks PII en logs cliente

### 3.5 Jira EJ-02
**Epic:** `/admin/login   --->   (Login estricto anti-enum + lockout)`
- Story `/admin/login   --->   (Login form + Zod request)` · subtareas frontend (form+contract+MSW), backend (endpoint+rate-limit+lockout)
- Story `/admin/login   --->   (Estados error genéricos + lockout countdown)` · subtareas frontend (UI), backend (Redis lockout state)
- Story `/admin/login   --->   (Tests E2E happy/error/lockout)` · subtarea frontend (Playwright)

---

## 4 · EJECUCIÓN 03 · Acceso 2/2 — 2FA TOTP + Recovery + Step-up

### 4.1 Objetivo
Cerrar acceso completo: TOTP 2FA, recovery codes, step-up auth desde sesión global.

### 4.2 Skills imperativas (5)
1. `/auth-implementation-patterns` — TOTP RFC 6238
2. `/secrets-management` — almacenamiento secrets
3. `/zod-validation-expert` — schemas TOTP
4. `/ui-ux-pro-max` — UX flujo 2FA
5. `/impeccable`

### 4.3 Tareas

**T03.01** — Schemas Zod 2FA en `auth-admin.contract.ts`:
```ts
export const Admin2FAVerifyRequest = z.object({
  challenge: z.string(),
  code: z.string().length(6).regex(/^\d{6}$/),
})
export const AdminRecoveryRequest = z.object({
  challenge: z.string(),
  code: z.string().length(8).regex(/^[A-Z0-9]{8}$/),
})
```

**T03.02** — MSW handlers `/auth/admin/2fa/verify` + `/recovery`:
- code `123456` válido siempre (mock dev)
- recovery `MOCK1234` consume single-use

**T03.03** — `app/(auth-admin)/login/2fa/page.tsx`:
- Input 6 dígitos auto-focus + auto-advance entre celdas
- Link "Usar código de recuperación" → `/admin/login/recovery`
- Botón "Reintentar" si error
- Countdown 30s antes permitir reenvío (no aplica TOTP, solo SMS futuro)

**T03.04** — `app/(auth-admin)/login/recovery/page.tsx`:
- Input 8 chars auto-uppercase
- Mensaje "Quedan N códigos restantes" (info no bloqueante)
- Tras éxito → admin cambia password obligatorio (form siguiente)

**T03.05** — `app/(auth-admin)/login/locked/page.tsx`:
- Mensaje cuenta bloqueada permanente + contacto super_admin
- Si lockout temporal → countdown

**T03.06** — Lógica step-up: si user llega de sesión global app principal con `?stepUp=true`, mostrar 2FA sin re-pedir password.

**T03.07** — Componente `AdminTotpInput.tsx` (6 cells navegables con teclado).

**T03.08** — Tests:
- Happy path: login → 2FA correct → dashboard
- Recovery code → forced password change
- 5 fallos 2FA → lockout 24h
- Step-up: sesión global +2FA expirado → re-2FA sin password

### 4.4 Jira EJ-03
**Epic:** `/admin/login/2fa   --->   (TOTP + recovery + step-up + locked)`
- Stories planas hermanas: `/admin/login/2fa`, `/admin/login/recovery`, `/admin/login/locked`
- Cada Story 2 subtareas (frontend + backend)

---

## 5 · EJECUCIÓN 04 · Permission system + audit emitter + impersonate

### 5.1 Objetivo
Sistema de permisos client/server consistente + emisor audit_log + flujo impersonate read-only 30min con banner.

### 5.2 Skills imperativas (5)
1. `/idor-testing` — test cada endpoint con usuarios distintos
2. `/api-security-best-practices` — BOLA, BFLA
3. `/zustand-store-ts` — stores tipados
4. `/auth-implementation-patterns` — JWT scope claim view_only
5. `/impeccable`

### 5.3 Tareas

**T04.01** — `lib/stores/admin-permission-store.ts`:
```ts
type Permission = 'users.read'|'users.write'|'users.impersonate'|'audit.read'|'audit.export'|'feature_flags.write'|...
export const useAdminPermissionStore = create<{
  permissions: Set<Permission>
  has(p: Permission): boolean
  hasAny(...p: Permission[]): boolean
  hasAll(...p: Permission[]): boolean
}>(...)
```
Hidrata desde `whoami` response.

**T04.02** — Hook `useRequirePermission(p: Permission)` redirige a `/admin/forbidden` si no tiene.

**T04.03** — `lib/api/audit-client.ts`:
```ts
export async function emitAudit(action: string, entity: {type:string; id:string}, severity: Severity, before?: any, after?: any) { ... }
```
Llamado desde mutations admin tras success. Backend duplica server-side (no se confía en cliente).

**T04.04** — `lib/components/admin/AdminImpersonateBanner.tsx`:
- Visible solo si `useImpersonateStore().active === true`
- Sticky top, height 40px, color rojo `var(--color-error)`
- Texto: "Impersonating: {target.email} · ⏱ {countdown}"
- Botón "Salir" → revoca token impersonate + recarga app principal

**T04.05** — `lib/stores/impersonate-store.ts`:
```ts
export const useImpersonateStore = create<{
  active: boolean
  target: { id, email, role } | null
  expiresAt: number | null
  start(target, token, expiresAt): void
  end(): void
}>(...)
```

**T04.06** — Modal confirmación impersonate `lib/components/admin/AdminImpersonateConfirmModal.tsx`:
- Texto warning: "Estás a punto de actuar como {email}. Solo lectura. Caduca en 30min."
- Step-up 2FA prompt obligatorio
- Audit log emitido al confirmar

**T04.07** — `lib/components/admin/AdminCommandPalette.tsx` (Cmd+K global):
- Indexa: navigation links 19 secciones + búsqueda usuarios fuzzy + acciones rápidas (logout, theme switch).

**T04.08** — `lib/components/admin/AdminMakerCheckerModal.tsx`:
- Form con `actor1` (current user · auto), motivo (textarea), evidencia (upload opcional)
- Tras submit → estado `pending_approval`
- Notificación push WebSocket al pool admins con permiso aprobador

**T04.09** — `lib/components/admin/AdminConfirmDestructiveModal.tsx`:
- Input texto a teclear ("ELIMINAR" / "ANONIMIZAR" / "FORZAR")
- Checkbox "entiendo consecuencias" obligatorio
- Step-up 2FA si umbral

### 5.4 Verificación EJ-04
- [ ] Permission store hidrata desde whoami
- [ ] Impersonate banner aparece tras confirm
- [ ] Audit emitter envía evento a backend tras cada mutation
- [ ] Cmd+K abre palette con 19 secciones

### 5.5 Jira EJ-04
**Epic:** `[Infra]   --->   (Admin permission system + audit emitter + impersonate)`
- Story `[Infra]   --->   (Permission store + useRequirePermission hook)`
- Story `[Infra]   --->   (Audit client + emit on mutations)`
- Story `/admin/users   --->   (Impersonate flow read-only 30min + banner)` · subtareas frontend+backend
- Story `[Infra]   --->   (CommandPalette Cmd+K global)`
- Story `[Infra]   --->   (Maker-checker modal + confirm destructive)`

---

## 6 · EJECUCIÓN 05 · R25.C01 Dashboard `/admin/dashboard`

### 6.1 Skills (5)
`/data-visualization` · `/kpi-dashboard-design` · `/anthropic-skills:data-visualization` · `/ui-ux-pro-max` · `/impeccable`

### 6.2 Tareas

**T05.01** — Zod schema `AdminDashboardMetricsResponse`:
```ts
export const AdminDashboardMetricsResponse = z.object({
  range: z.object({ from: z.string(), to: z.string() }),
  kpis: z.object({
    mau: z.number(), dau: z.number(), mrr: z.number(), arr: z.number(),
    churnMonthly: z.number(), conversionTrial: z.number(),
    fillRate: z.number(), reviewBacklog: z.number(),
    timeToApproveMedianMinutes: z.number(), fraudRate: z.number(),
  }),
  alerts: z.array(z.object({
    id: z.string(), severity: z.enum(['CRITICAL','HIGH','MEDIUM','LOW']),
    title: z.string(), countdownSeconds: z.number().nullable(), href: z.string(),
  })),
  topAdvertisers: z.array(z.object({ id, name, revenue30d })),
  partnerPipeline: z.array(z.object({ stage, count })),
  payoutAging: z.array(z.object({ bucket: z.enum(['<30d','30-60d','60-90d','>90d']), amount })),
  systemHealth: z.object({ uptimePct, error5xxRate, latencyP95Ms }),
})
```

**T05.02** — MSW fixture `lib/mocks/admin/dashboard.json` con datos realistas.

**T05.03** — `app/(auth-admin)/dashboard/page.tsx` server component:
- Server fetch initial data (con cache 60s)
- Renderiza `<AdminDashboard data={...}/>`

**T05.04** — `lib/components/admin/dashboard/AdminDashboard.tsx`:
- Grid 12 cols, 4 rows (CSS grid)
- 4 KPI cards top (`AdminKpiCard`)
- Sticky alerts col right (`AdminAlertCard`)
- Charts via Vega-Lite o Recharts (decisión equipo)
- Drill-down click → `router.push('/admin/users')` etc.

**T05.05** — `AdminKpiCard.tsx` con sparkline 30d (mini SVG line chart inline).
**T05.06** — `AdminAlertCard.tsx` con countdown timer + CTA acción.
**T05.07** — Selector rango temporal (7d/30d/90d/custom) con datepicker Radix.
**T05.08** — Botón export CSV → genera CSV cliente con datos visibles.
**T05.09** — Tests: render con data · empty alerts · loading state · drill-down click.

### 6.3 Jira EJ-05
**Epic:** `/admin/dashboard   --->   (KPIs plataforma + alertas + drill-down)`

---

## 7 · EJECUCIÓN 06 · R25.C02 Users `/admin/users`

### 7.1 Skills (6)
`/react-component-performance` · `/idor-testing` · `/gdpr-data-handling` · `/tanstack-query-expert` · `/ui-ux-pro-max` · `/impeccable`

### 7.2 Tareas

**T06.01** — Zod contracts:
```ts
export const AdminUserListRequest = z.object({
  cursor: z.string().nullish(),
  limit: z.number().min(1).max(100).default(50),
  q: z.string().nullish(),
  filters: z.object({ role, status, country, plan, kyc, twoFA }).partial(),
  sort: z.enum(['created_desc','last_login_desc','email_asc']).default('created_desc'),
})
export const AdminUserListResponse = z.object({
  items: z.array(AdminUserListItem),
  nextCursor: z.string().nullable(),
  totalCount: z.number().optional(),
})
export const AdminImpersonateRequest = z.object({ targetUserId: z.string().uuid() })
export const AdminImpersonateResponse = z.object({
  ok: z.literal(true),
  scopedToken: z.string(), // JWT con scope=view_only, exp=now+30min
  expiresAt: z.string(),
})
```

**T06.02** — MSW handlers + fixture 200 usuarios mock.

**T06.03** — `app/(auth-admin)/users/page.tsx`:
- TanStack Query infinite con `getNextPageParam`
- Filtros en URL params (sincronizar con `useSearchParams`)
- Search debounced 300ms

**T06.04** — `lib/components/admin/users/AdminUsersTable.tsx`:
- Virtualizada con `@tanstack/react-virtual` (>1000 rows)
- Columnas: avatar, email, name, roles[], plan, country, is_active, is_2fa, last_login, created
- Row click → drawer
- Bulk select con checkbox column
- Sticky header

**T06.05** — `lib/components/admin/users/AdminUserDrawer.tsx`:
- Parallel route `app/(auth-admin)/users/@drawer/[id]/page.tsx` (Next.js intercepting + parallel)
- Tabs: Perfil · Suscripciones · Sesiones · Audit log usuario · Pagos · Reportes recibidos · Notas internas
- Cada tab consume API independiente

**T06.06** — Acciones row:
- Ver detalle (drawer)
- Impersonate (modal `AdminImpersonateConfirmModal` → step-up 2FA → POST `/users/:id/impersonate` → store + banner)
- Suspender (modal motivo obligatorio)
- Restaurar 2FA (modal confirma · email reset)
- Forzar logout global (revoca refresh tokens)
- Anonimizar RGPD (super_admin only · `AdminConfirmDestructiveModal` con texto "ANONIMIZAR" + 2FA)
- Exportar datos RGPD (background job · email cuando listo)

**T06.07** — `AdminBulkActionsToolbar.tsx` sticky bottom:
- Suspender, broadcast in-app, export segmentado, tag custom

**T06.08** — `AdminFilterBar.tsx` con chips filtros + saved filters localStorage.

**T06.09** — Tests E2E: search → filter → sort → click row → drawer → impersonate confirm → banner visible.

**T06.10** — Auditoría IDOR: cada mutation verifica server-side `target user accesible al admin actor`.

### 7.3 Jira EJ-06
**Epic:** `/admin/users   --->   (Tabla + drawer + impersonate + RGPD)`
- Stories planas: tabla, drawer detalle, impersonate flow, suspend/ban, RGPD export, RGPD anonymize, bulk actions

---

## 8 · EJECUCIÓN 07 · R25.C03 Moderation `/admin/moderation`

### 8.1 Skills (4)
`/ui-pattern` (master-detail) · `/ux-flow` · `/ui-ux-pro-max` · `/impeccable`

### 8.2 Tareas

**T07.01** — Zod `AdminModerationItem` discriminated union por `contentType` (review/post/chat-message/profile/exercise).
**T07.02** — Layout split-screen 300+rest.
**T07.03** — `AdminModerationQueue.tsx` lista con filtros severity/category/SLA.
**T07.04** — `AdminModerationDetail.tsx` preview render por contentType (Markdown render para review, embed para post, thread para chat).
**T07.05** — Acciones: Aprobar · Eliminar · Editar · Sancionar (escalera warning/timeout/ban) · Escalar · Falso reporte · Aplicar a similares (variant detection).
**T07.06** — AI score panel: 7 dimensiones (PII, ofensivo, spam, médico tercero, copyright, minor_safety, impersonation) con explicación textual.
**T07.07** — Atajos teclado: `j/k` siguiente/anterior · `a` aprobar · `r` rechazar · `s` sancionar.
**T07.08** — Tests: workflow completo + atajos teclado + rate limit acciones.

### 8.3 Jira EJ-07
**Epic:** `/admin/moderation   --->   (Cola moderación + AI score + acciones)`

---

## 9 · EJECUCIÓN 08 · R25.C04 Disputes `/admin/disputes`

### 9.1 Skills (4)
`/ux-flow` · `/ui-pattern` · `/ui-ux-pro-max` · `/impeccable`

### 9.2 Tareas

**T08.01** — Zod `AdminDispute`: agreement_id, parties[], status, evidence[], timeline[].
**T08.02** — Lista disputas filtrable por status (open/in_review/resolved/escalated) y aging.
**T08.03** — Detalle: timeline comunicaciones (todas las acciones loggeadas), adjuntos viewer (imágenes, mensajes, contratos).
**T08.04** — Acciones: Asignar mediador (dropdown admins) · Solicitar info (template) · Resolver con compensación (slider 0-100% + monto) · Escalar dirección · Marcar fraude.
**T08.05** — Compensación >500€ → `AdminMakerCheckerModal`.
**T08.06** — Trigger: resolver disputa → reabre ventana review post-disputa 90 días extra (RN-19-005).
**T08.07** — Tests workflow.

### 9.3 Jira EJ-08
**Epic:** `/admin/disputes   --->   (Mediación disputas + maker-checker)`

---

## 10 · EJECUCIÓN 09 · R25.C05 Audit + R25.C06 Security panel

### 10.1 Skills (5)
`/gdpr-data-handling` · `/security-audit` · `/data-visualization` · `/ui-ux-pro-max` · `/impeccable`

### 10.2 Tareas

**T09.01** — Zod `AuditLogQueryRequest` + `AuditLogQueryResponse` con cursor pagination.
**T09.02** — `app/(auth-admin)/audit/page.tsx` con tabla virtualizada (>10M rows).
**T09.03** — Filtros avanzados: date range, user_id (autocompletar email), action dropdown 50+ valores, entity_type, severity, ip_address, category.
**T09.04** — Columnas: timestamp · actor · action · entity · severity badge · ip · diff JSONB collapsible.
**T09.05** — Export CSV (≤10K) + JSON (≤100K · email cuando listo).
**T09.06** — Subscribe alerta combinación filtros → email diario.

**T09.07** — `app/(auth-admin)/security/layout.tsx` con tabs:
1. Dashboard (`/admin/security`)
2. Audit Log (`/admin/security/audit`)
3. Security Events (`/admin/security/events`)
4. Breaches (`/admin/security/breaches`)
5. DSR Requests (`/admin/security/dsr`)
6. Retention (`/admin/security/retention`)
7. Rate Limits (`/admin/security/rate-limits`)
8. DPA Providers (`/admin/security/dpa-providers`)
9. Data Processing (`/admin/security/data-processing`)
10. Config (`/admin/security/config`)

**T09.08** — Cada sub-tab implementación específica (8 sub-páginas).
**T09.09** — Dashboard tab: cards KPIs (DSR pendientes countdown, brechas timeline 72h, DPAs vencen <60d, alertas CRITICAL/HIGH 24h, volumen purga).
**T09.10** — Breaches: workflow incidentes RGPD Art.33 (detect→assess→notify AEPD→notify users→resolve→postmortem).
**T09.11** — DSR: workflow Art.15-22 (acceso/rectificación/supresión/oposición/portabilidad/limitación) · SLA 30 días · countdown · evidencia · PDF generado.
**T09.12** — Retention: tabla por categoría · botón "Ejecutar purga manual" (super_admin · 1/hora rate limit).
**T09.13** — Rate Limits: tabla endpoint × limit · editor inline · violations history.
**T09.14** — Tests cada sub-tab.

### 10.3 Jira EJ-09
**Epics:**
- `/admin/audit   --->   (Visor audit_log + export + alertas)`
- `/admin/security   --->   (Panel 18.14 RGPD + 10 sub-tabs)`

---

## 11 · EJECUCIÓN 10 · R25.C07 Feature flags + R25.C08 Dictionaries

### 11.1 Skills (3)
`/ui-ux-pro-max` · `/data:explore-data` · `/impeccable`

### 11.2 Tareas

**T10.01** — Zod `FeatureFlag`: name, description, scope (global/plan/user/region/cohort), rolloutPct, status, deps[], history[].
**T10.02** — Tabla flags con scope filter + status filter + search.
**T10.03** — Editor flag con preview impacto (usuarios afectados estimados).
**T10.04** — Kill-switch instant (NO maker-checker — incidentes).
**T10.05** — Activación nueva → maker-checker.
**T10.06** — History rollback (lista versiones · click revertir).

**T10.07** — Zod `DictionaryEntry` por tipo.
**T10.08** — Tabs por diccionario (8 dicts canónicos).
**T10.09** — Cada tab tabla CRUD con filtros · paginación · sort.
**T10.10** — Tab adicional `user_custom_exercises` cola moderación.
**T10.11** — Acciones: Crear · Editar · Desactivar · Reactivar · Traducir (link `/admin/i18n`) · Importar CSV.

### 11.3 Jira EJ-10
**Epics:**
- `/admin/feature-flags   --->   (CRUD + scope + history)`
- `/admin/dictionaries   --->   (8 diccionarios + moderación user-custom)`

---

## 12 · EJECUCIÓN 11 · R25.C09 SIKU + R25.C10 Themes + R25.C11 i18n

### 12.1 Skills (5)
`/llm-ops` · `/prompt-engineering` · `/theme-factory` · `/i18n-localization` · `/impeccable`

### 12.2 Tareas

**T11.01** — `/admin/siku`:
- Modelos LLM selector (Claude Opus/Sonnet/Haiku, GPT)
- Prompts maestros versionados con A/B testing
- Límites tokens/usuario/día por plan
- Kill-switch instantáneo
- Tracing Langfuse iframe embed
- Métricas tokens/coste/latencia/calidad

**T11.02** — `/admin/themes`:
- Lista 8 temas (Summit, Ocean, Track, Carbon, Midnight, Forest, Dawn, Eclipse)
- Editor con color picker × 26 tokens semánticos × Light/Dark = 52 colores/tema
- Preview Live iframe app principal
- A/B activación cohorte
- Export tokens JSON
- WCAG AA validator inline (4.5:1 mínimo)
- Reglas Q&A old: creación nuevos temas restringida `super_admin`

**T11.03** — `/admin/i18n`:
- Tree keys jerárquico
- Filtrar por locale
- Missing keys highlight rojo
- Machine translate suggest (DeepL API)
- Approve translation
- Diff history
- Export/Import JSON
- Deploy en caliente sin redeploy

### 12.3 Jira EJ-11
**Epics:**
- `/admin/siku   --->   (Config IA + prompts versionados + kill-switch)`
- `/admin/themes   --->   (Editor 8 temas + WCAG validator + A/B)`
- `/admin/i18n   --->   (Editor traducciones + machine translate + deploy live)`

---

## 13 · EJECUCIÓN 12 · R25.C12 Notifications + R25.C13 Billing

### 13.1 Skills (4)
`/stripe-integration` · `/pci-compliance` · `/ui-ux-pro-max` · `/impeccable`

### 13.2 Tareas

**T12.01** — `/admin/notifications`:
- Catálogo `notification_event_types` (event_code, channels, template).
- Template editor por canal (push/email/in-app/sms) con vars.
- Preview render tiempo real.
- A/B subject + win criteria.
- Test send (a admin self).
- Broadcast masivo: segmentación + sample preview + doble aprobación >100K destinatarios.

**T12.02** — `/admin/billing`:
- Suscripciones (active/cancelled/trial) tabla con filtros.
- MRR/ARR chart línea (Vega-Lite).
- Cola reembolsos pendientes · aprobar (2FA + motivo + maker-checker >100€).
- Override plan manual (justificación obligatoria).
- Stripe Connect status orgs (charges_enabled).
- Ajuste factura (regenera VeriFactu hash chain).

**T12.03** — Auditoría PCI: NO almacenar PAN en frontend. Stripe Elements para refunds (NO recoger datos card directo).

### 13.3 Jira EJ-12
**Epics:**
- `/admin/notifications   --->   (Catálogo events + templates + broadcast)`
- `/admin/billing   --->   (Suscripciones + reembolsos + Stripe Connect)`

---

## 14 · EJECUCIÓN 13 · R25.C14 Coupons + R25.C15 KYC

### 14.1 Skills (3)
`/ui-ux-pro-max` · `/idor-testing` (KYC docs por usuario) · `/impeccable`

### 14.2 Tareas

**T13.01** — `/admin/coupons`:
- CRUD `promo_codes` con form: code, type, value, vigencia, max_uses, max_uses_per_user, restricción plan/región/distribuidor, campaign_id link.
- Métricas redención · ROI · top usuarios.

**T13.02** — `/admin/kyc`:
- Cola con SLA timer (verde <24h, amarillo 24-72h, rojo >72h).
- Sub-colas: Profesionales · Distribuidores · Anunciantes · KYB Orgs.
- Detalle: Veriff/Sumsub iframe documentos · datos extraídos · scorecard riesgo · botones Aprobar/Rechazar/Solicitar info (templates).
- KYB approve → trigger Stripe Connect onboarding + `charges_enabled=true`.
- Audit log obligatorio cada decisión.

### 14.3 Jira EJ-13
**Epics:**
- `/admin/coupons   --->   (CRUD promo codes + métricas)`
- `/admin/kyc   --->   (Cola KYC + Veriff/Sumsub + KYB Stripe Connect)`

---

## 15 · EJECUCIÓN 14 · R25.C16 KB + R25.C17 Tickets

### 15.1 Skills (3)
`/copy-editing` · `/ui-ux-pro-max` · `/impeccable`

### 15.2 Tareas

**T14.01** — `/admin/kb`:
- Editor MDX con preview live.
- Categorías + versionado + publish/unpublish.
- Slug edit + meta SEO + canonical.
- Search internal Algolia índice.
- Métricas lecturas/artículo · helpful votes · ticket deflection rate.

**T14.02** — `/admin/tickets`:
- Bandeja tickets escalados desde `/support`.
- Asignar operador · SLA timer · plantillas respuesta.
- Merge tickets duplicados · link a KB · escalar a dev (Linear/Jira issue).
- Cerrar con resolución (template).

### 15.3 Jira EJ-14
**Epics:**
- `/admin/kb   --->   (Editor MDX + categorías + métricas)`
- `/admin/tickets   --->   (Bandeja escalados + SLA + plantillas)`

---

## 16 · EJECUCIÓN 15 · R25.C18 Events + R25.C19 Tokens + Marketplace

### 16.1 Skills (4)
`/blockchain-developer` (tokens audit) · `/ui-ux-pro-max` · `/impeccable` · `/api-security-best-practices`

### 16.2 Tareas

**T15.01** — `/admin/events`:
- Cola eventos pending review.
- Detalle: organizer KYC · capacidad · ingresos previstos · refund policy · ubicación · riesgo deportes alto-riesgo.
- Aprobar/Rechazar.

**T15.02** — `/admin/tokens`:
- Emisión tokens $HST (super_admin only · doble aprobación).
- Holders top 100 tabla.
- Transactions log con search por hash.
- Audit blockchain links.

**T15.03** — `/admin/marketplace`:
- Aprobación productos vendedores.
- Categorías CRUD.
- Comisiones por categoría.
- Disputas compradores (link a `/admin/disputes`).

### 16.3 Jira EJ-15
**Epics:**
- `/admin/events   --->   (Aprobación eventos + KYC organizer)`
- `/admin/tokens   --->   (Emisión $HST + holders + audit blockchain)`
- `/admin/marketplace   --->   (Aprobación productos + categorías + disputas)`

---

## 17 · EJECUCIÓN 16 · E2E tests + visual regression + accesibilidad

### 17.1 Skills (4)
`/playwright-skill` · `/wcag-audit-patterns` · `/screen-reader-testing` · `/ui-visual-validator`

### 17.2 Tareas

**T16.01** — Suite Playwright `tests/e2e/admin/`:
- `auth.spec.ts`: login → 2FA → dashboard happy path
- `auth-anti-enum.spec.ts`: error genérico email/password/role distinct
- `auth-lockout.spec.ts`: 5 fallos → lockout 15min
- `users.spec.ts`: search → filter → drawer → impersonate → banner visible → exit
- `users-rgpd.spec.ts`: export RGPD background job
- `moderation.spec.ts`: cola → approve → reject → appeal
- `disputes.spec.ts`: maker-checker doble aprobación
- `audit.spec.ts`: filtros + export CSV
- `security.spec.ts`: 10 sub-tabs navegables
- `feature-flags.spec.ts`: kill-switch instantáneo
- `kyc.spec.ts`: approve KYB → Stripe Connect onboarding mock
- ... (1 spec por C0NN)

**T16.02** — Visual regression Playwright snapshots por frame admin (19 snapshots Light + 19 Dark = 38).

**T16.03** — A11y audit `@axe-core/playwright`:
- 0 violations CRITICAL/SERIOUS por página admin
- WCAG 2.2 AA target

**T16.04** — Screen reader test manual (NVDA Win) por flow crítico:
- Login → 2FA
- Users table navigate + drawer
- Audit log filters

**T16.05** — Keyboard navigation test:
- Tab order coherente
- Cmd+K abre palette
- Escape cierra modales/drawers
- Atajos j/k navegación filas

### 17.3 Jira EJ-16
**Epic:** `[Infra]   --->   (E2E + visual regression + a11y backoffice)`

---

## 18 · EJECUCIÓN 17 · Auditoría seguridad + RGPD + perf

### 18.1 Skills (5)
`/security-audit` · `/gdpr-data-handling` · `/web-performance-optimization` · `/threat-modeling-expert` · `/secrets-management`

### 18.2 Tareas

**T17.01** — `/security-audit` full sobre `app/(auth-admin)/`:
- IDOR test cada endpoint con usuarios distintos
- BOLA/BFLA (object/function level)
- XSS test inputs (forms admin)
- CSRF test mutations
- Mass assignment
- SSRF test fetch externos
- Headers HTTP (CSP, HSTS, X-Frame, X-CTO)
- Rate limit verificación

**T17.02** — Threat modeling STRIDE por componente admin:
- Spoofing: 2FA mandatorio + cookie HttpOnly
- Tampering: audit_log inmutable + maker-checker
- Repudiation: actor_user_id + ip + timestamp
- Information disclosure: anti-enum login + permisos granulares
- Denial of service: rate limit Tier Admin
- Elevation of privilege: super_admin único + role check server-side

**T17.03** — RGPD checklist:
- DSR workflow funcional Art.15-22
- Retention purge automática + manual super_admin
- Audit log accesible 7 años (cold storage)
- Lawful basis documentado por endpoint
- DPA proveedores (Veriff, Sumsub, Stripe, AWS) registrados

**T17.04** — Performance audit:
- Lighthouse admin pages (LCP <2.5s, INP <200ms, CLS <0.1)
- Bundle size budget (<200KB per route gzipped)
- Tabla virtualizada perf con 10K rows mock
- Drawer lazy load tabs

**T17.05** — Fixes P0/P1 inline (correcciones directas).

### 18.3 Jira EJ-17
**Epic:** `[Infra]   --->   (Auditoría seguridad + RGPD + perf backoffice)`

---

## 19 · EJECUCIÓN 18 · Documentación + Jira bulk + GitHub PR + Excel

### 19.1 Skills (5)
`/jira-automation` · `/git-pr-workflows-pr-enhance` · `/xlsx` · `/doc-updater` · `/docs-architect`

### 19.2 Tareas

**T18.01** — Generar dossiers complementarios:
- `R025_DOSSIER.md` (índice)
- `R025_DOSSIER_FIGMA.md` (specs Figma extraídos por frame)
- `R025_DOSSIER_FLOWS.md` (mermaid sequence + state diagrams)
- `R025_DOSSIER_HANDOFF.md` (specs Figma↔código)
- `R025_DOSSIER_GAPS.md` (pendientes)
- `R025_DOSSIER_DOCS.md` (referencias PRD/UIUX/Q&A)

**T18.02** — Actualizar `registry.json` añadiendo 19 entradas R025.C01–C19 con páginas, componentes, APIs, mocks, flows, Jira refs.

**T18.03** — Regenerar `TrainingView_Frontend_Registry.xlsx` desde `registry.json` (script scripts/registry-to-excel.ts).

**T18.04** — Bulk Jira CSV `frontend/docs/R025_jira_bulk.csv` con 19+ Epics + ~80 Stories + ~160 Subtareas + Spike TV-276 cierre. Columnas: Project, Issue Type, Summary, Description, Epic Link, Assignee, Labels, Story Points, Sprint.

**T18.05** — Si CSV >5 issues → `/jira-automation` con import bulk.

**T18.06** — `R025_JIRA_PLAN.md` resumen ejecutivo Jira para super_admin.

**T18.07** — Branch `feature/TV-XXX-r025-backoffice-complete`:
- Squash commits agrupados por C0NN
- PR con descripción que explica el porqué (no el qué)
- Checklist test plan
- Screenshots/GIFs por frame

**T18.08** — Actualizar `CLAUDE.md` §10 Updates globales con bullet:
> "2026-XX-XX · R025 Backoffice completo (19 frames C01–C19) · subdomain admin.trainingview.com · 2FA obligatorio · maker-checker · audit_log universal · RGPD panel 18.14 · Stripe Connect billing · referencia [`R025_BACKOFFICE_SPEC.md`](frontend/docs/R025_BACKOFFICE_SPEC.md)."

**T18.09** — PR review request a CTO supervisor + backend owner.

### 19.3 Verificación EJ-18
- [ ] 19 frames documentados en registry.json
- [ ] Excel regenerado consistente
- [ ] Bulk Jira importado verde
- [ ] PR aprobado + mergeado a `destrozos_marti`
- [ ] CLAUDE.md actualizado
- [ ] Push doble destino confirmado (Repo A frontend + Repo B raíz proyecto · §10 CLAUDE.md)

---

## 20 · Inventario completo · referencia técnica

### 20.1 Total piezas a construir

| Categoría | Cantidad |
|---|---|
| Páginas Next.js (`page.tsx`) | 32 (login flow 5 + dashboard 1 + 19 frames + security 10 sub-tabs - 3 solapan) |
| Layouts admin | 3 (auth-admin root, security tabs, drawer parallel) |
| Componentes admin nuevos | ≥25 (shell + KPI + table + drawer + modals + filters + ...) |
| Stores Zustand | 4 (session, permission, impersonate, ui-prefs) |
| Zod contracts | ≥45 (request+response per endpoint) |
| MSW handlers | ≥45 |
| Fixtures JSON | ≥30 |
| Tests E2E | ≥19 specs |
| ADRs | ≥10 |
| Epics Jira | ≥22 (uno por ruta canónica + infra) |
| Stories Jira | ≥80 |
| Subtareas Jira | ≥160 (frontend + backend pares) |

### 20.2 Lenguajes por pieza
| Pieza | Lenguaje |
|---|---|
| Páginas, layouts, componentes | TypeScript + TSX (Next.js 15 App Router) |
| Stores, hooks | TypeScript |
| Estilos | Tailwind 4 + CSS vars (NO SCSS, NO CSS-in-JS) |
| Variants componentes | `cva` (class-variance-authority) |
| Schemas validación | Zod |
| Mocks server | MSW (TypeScript handlers) |
| Tests unitarios | Vitest + Testing Library |
| Tests E2E | Playwright TypeScript |
| Tests a11y | @axe-core/playwright |
| ADRs/dossiers | Markdown |
| Diagrams | Mermaid (flows + sequence + state) |
| Excel registry | XLSX (regenerado from `registry.json` Node script) |
| Bulk Jira | CSV (UTF-8 BOM) |
| OpenAPI spec admin | YAML 3.1 |

### 20.3 Convenciones canónicas (sincronizar)

| Doc fuente | Aplicación |
|---|---|
| `FRONTEND_ID_SCHEMA.md` | Naming `PAGE-/CMP-/API-/DTO-/MOCK-/FLW-` |
| `ROUTES.md` | Añadir `/admin/*` matriz pública/protegida |
| `BRAND_SYSTEM.md` | Theme `Summit` admin · Iconsax `bold` · NO hardcoded |
| `SECURITY_PROTOCOL.md` | Reglas Semgrep custom · pre-commit · on-demand audit |
| `JIRA_TASK_SPEC.md` + CLAUDE.md§10 | Naming `<ruta>   --->   (<contexto>)` |
| `EXCEL_SCHEMAS.md` | Regenerar `TrainingView_Frontend_Registry.xlsx` |
| `THEME_TOKEN_COMPLIANCE.md` | 0 hardcoded hex · `var(--color-*)` |
| `SPORT_ICONS.md` | Si hay deportes en alguna página admin → wrappers `<SportIcon>`/`<ActivityIcon>` |
| `SESSION_SCHEMATIC_MODEL.md` | Si admin gestiona sesiones (no aplica directo R025) |

---

## 21 · Definición de "hecho" (Definition of Done) por sub-tarea técnica

Una subtarea frontend NO se cierra hasta que cumple TODOS:

1. ✅ Código TypeScript strict, sin `any` salvo `unknown` con narrowing.
2. ✅ Tailwind 4 + cva variants · NO inline styles · NO hardcoded hex.
3. ✅ a11y: focus visible, ARIA correcto, keyboard navigable, target ≥44px.
4. ✅ Tests unitarios cubren happy + error + edge case.
5. ✅ Test E2E en su Spec correspondiente.
6. ✅ Audit log emitido en mutations.
7. ✅ Permission check client + server.
8. ✅ Estados visuales: default, loading, empty, error, success.
9. ✅ i18n: NO strings hardcoded · todo via next-intl.
10. ✅ Lint + typecheck verdes.
11. ✅ Pre-commit `npm run security:scan` verde.
12. ✅ Pre-commit `npm run tokens:audit` verde.
13. ✅ `data-page-id` y `data-component-id` presentes.
14. ✅ Documentación inline mínima si lógica no obvia (CLAUDE.md§9: WHY no obvio).
15. ✅ PR review aprobado por ≥1 admin distinto del autor.

---

## 22 · Comunicación con backend (Pedro González)

Por cada Story `frontend` se crea Subtarea `backend` linkeada vía Jira `Blocks`. El frontend define el contrato Zod en descripción Story · backend implementa el endpoint cumpliendo schema. Cierre subtarea frontend desbloquea backend.

**Documentos a entregar al backend:**
- `frontend/docs/contracts/admin/*.contract.ts` (Zod schemas autoritativos)
- OpenAPI spec admin generada `frontend/docs/admin-openapi.yaml`
- Lista endpoints con auth/rate-limit/audit requirements
- `R025_BACKOFFICE_SPEC.md` §5 endpoints completos

---

## 23 · Onboarding ingeniero nuevo (zero-to-first-PR <3h)

1. Lee [`CLAUDE.md`](../../CLAUDE.md) (top-down).
2. Lee [`R025_BACKOFFICE_SPEC.md`](R025_BACKOFFICE_SPEC.md) (este dossier complemento).
3. Lee este `R025_BACKOFFICE_EXECUTION_PLAN.md` §0 pre-requisitos + EJECUCIÓN actual.
4. Setup local: `git pull` · `npm install` · configurar `/etc/hosts` (`admin.localhost`) · `npm run dev`.
5. Visita `http://admin.localhost:3100/admin/login` (si EJ-02 mergeada · si no, fallback `/admin/dashboard` mock).
6. Lee la Story Jira asignada · subtareas técnicas linkeadas.
7. Crea branch `feature/TV-XXX-<slug>`.
8. Implementa siguiendo Definition of Done §21.
9. PR + review.

---

**Owner ejecución:** Carles Siles · **Coordinación dailies:** José Luis Moll · **Sponsor:** Martí Verdejo.

**Cuándo ejecutar:** EJECUCIÓN 01 arranca tras Spike TV-276 cerrado. Cada EJECUCIÓN ≈ 1 sesión Claude Code (3–6h). Plan completo R025 ≈ 4 semanas calendario al ritmo daily 2026-04-29.

**Documento vivo:** actualizar tras cada EJECUCIÓN cerrada con lecciones aprendidas + ajustes a plan restante.
