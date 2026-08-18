# Security audit · Frontend · 2026-05-21

**Auditor:** Claude Code (AI engineering review) · session triggered by CTO Carles Siles.
**Scope:** sensitive data exposure surface of `frontend/` — env vars, token storage, cookies, console logs, error pages, security headers, route guards, XSS sinks, URL parameters, source maps, RBAC client checks, CSP.
**Status:** ✅ 12/12 FIXED (2026-06-04). El último, **H4**, cerrado en el FE (TV-673): el callback SSO ya no mete el access token en la URL; usa un `challenge_token` dedicado. Queda un follow-up **backend** (TV-679) para poblar ese `challenge_token` en la respuesta SSO real — sin él el flujo SSO+2FA no se completa, pero **no hay fuga**. Tracking: Necesidad TV-540 (FASE 0: C1/C2/C3/H1/H2) + Necesidad TV-671 (FASE 2: H3/H4/M1-M5). Listo para mover este archivo a `docs/audits/archive/` (cuando se confirme el cierre en review).

## Summary

| Severity | Count | Status |
|---|---|---|
| 🔴 Critical | 3 | 3 / 3 fixed |
| 🟠 High | 4 | 4 / 4 fixed |
| 🟡 Medium | 5 | 5 / 5 fixed |
| 🟢 OK (validated clean) | 7 | n/a |

Total findings to remediate: **12 — todos ✅ cerrados (2026-06-04)**. Verificación en código (2026-06-07): C1 gate `NODE_ENV` en login-form, C2 token solo en memoria (sin `sessionStorage`/`localStorage`), C3/H1 cookies `httpOnly: true`, H2 CSP Report-Only + `productionBrowserSourceMaps: false`, H4 SSO sin token en URL. `npm audit` = 0 vulnerabilidades de dependencias. Único follow-up abierto: **backend TV-679** (poblar `challenge_token` en la respuesta SSO real) — no es fuga, es completitud del flujo SSO+2FA.

---

## 🔴 Critical

### [x] C1 · Hardcoded dev credentials shipping in the production bundle · ✅ FIXED en TV-541 (2026-05-24)

- **Files:**
  - [`components/auth/login-form.tsx:101-102`](../../components/auth/login-form.tsx#L101-L102)
  - [`components/auth/login-split.tsx:53-54`](../../components/auth/login-split.tsx#L53-L54)
  - [`.env.example:18-20`](../../.env.example#L18-L20)
- **What leaks:** the string fallbacks `'marti.verdejo@trainingview.es'` (real team email) and `'123456789'` (password-shaped literal) are inlined as the `??` default when `NEXT_PUBLIC_DEV_PREFILL_*` env vars are not set. Webpack/Turbopack embed these literals in every JS chunk that imports the file, regardless of build mode. Any production user can open DevTools → Sources → search and find them.
- **Risk:** information disclosure (team member email), credential pattern hint, supply-chain reputation.
- **Fix sketch:**
  ```tsx
  const isDev = process.env.NODE_ENV !== 'production'
  const devPrefill = isDev && process.env.NEXT_PUBLIC_DEV_PREFILL_LOGIN === 'true'
  const devEmail = devPrefill ? process.env.NEXT_PUBLIC_DEV_PREFILL_EMAIL ?? '' : ''
  const devPassword = devPrefill ? process.env.NEXT_PUBLIC_DEV_PREFILL_PASSWORD ?? '' : ''
  ```
  Tree-shaker removes the branch in production. Also strip hardcoded values from `.env.example`.
- **PR title:** `fix(security): gate dev prefill credentials behind NODE_ENV`

### [x] C2 · Access token persisted in `sessionStorage` (XSS-readable) · ✅ FIXED en TV-542 (2026-05-24)

- **Files:** [`lib/auth/session.ts:69-87`](../../lib/auth/session.ts#L69-L87)
- **What leaks:** the JWT access token is written to `sessionStorage` under `tv_access_token` plus its expiry under `tv_access_token_expires_at`. Any successful XSS reads them with `sessionStorage.getItem('tv_access_token')` and exfiltrates the bearer.
- **Risk:** account takeover via any XSS sink, even reflected ones that would normally be harmless.
- **Doctrine conflict:** [`frontend/CLAUDE.md §7`](../../CLAUDE.md) states *"Access tokens live in memory, never in localStorage."* The current code contradicts that statement.
- **Fix sketch:** keep the token only inside the Zustand store (memory). On hard refresh, `refresh-session.ts` already calls `/auth/refresh` with `credentials: 'include'` and the HttpOnly refresh cookie hands back a fresh access token. Delete all `sessionStorage.*ACCESS_TOKEN*` calls; replace with module-scoped `let` plus `setState`.
- **PR title:** `fix(security): move access token out of sessionStorage into memory`

### [x] C3 · Auth cookies set with `httpOnly: false` · ✅ FIXED en TV-543 (2026-05-24) para `tv_mock_auth`. `tv_admin_mock` requiere refactor server-side flow admin login → ticket dedicado TV-545.

- **Files:**
  - [`middleware.ts:130-134`](../../middleware.ts#L130) — seed of `tv_mock_auth`
  - [`app/logout/route.ts:11-16`](../../app/logout/route.ts#L11) — logout clear of `tv_mock_auth`
- **What leaks:** `httpOnly: false` means JS reads and writes the cookie freely. A single XSS can flip `tv_mock_auth=true` and bypass every middleware redirect. The cookie is the runtime auth gate in dev and would be the gate in prod too if the pattern survives.
- **Risk:** authentication bypass through XSS, no horizontal escalation needed.
- **Fix sketch:**
  ```ts
  response.cookies.set(AUTH_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  })
  ```
  Client code that needs to know "am I logged in?" reads the Zustand session store (populated from `/auth/me`), not the cookie directly.
- **PR title:** `fix(security): httpOnly + secure on tv_mock_auth + tv_admin_mock cookies`

---

## 🟠 High

### [x] H1 · `tv_admin_mock` (backoffice cookie) inherits the same insecure pattern · ✅ FIXED en TV-545 (2026-05-24)

- **Files:** [`middleware.ts:88-95`](../../middleware.ts#L88-L95) — read path. The cookie is never set inside this repo (it is set by `components/admin/admin-login-form.tsx` flow or by mocks). Audit the setter too.
- **Risk:** same as C3 but for operator sessions — escalation is worse.
- **Fix sketch:** apply the C3 fix everywhere the cookie is set. Add a Semgrep rule that fails any `cookies.set('tv_*', ..., { httpOnly: false })`.
- **PR title:** rolled into C3.

### [x] H2 · Content-Security-Policy header is absent · ✅ FIXED en TV-544 (2026-05-24) modo Report-Only. Promover a enforcing tras 2 semanas observando `/api/csp-report` en staging sin violations.

- **Files:** [`next.config.mjs`](../../next.config.mjs) — the comment in `securityHeaders` mentions CSP report-only "para staging" but no CSP header is actually emitted.
- **Risk:** no defence-in-depth against XSS. CSP is the line of defence that limits damage when other layers fail.
- **Fix sketch:** add a Report-Only header initially, then promote to enforcing after 2 weeks of clean reports.
  ```js
  {
    key: 'Content-Security-Policy-Report-Only',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://eu.posthog.com https://www.googletagmanager.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' http://localhost:5174 http://localhost:5274 https://*.supabase.co https://eu.posthog.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "report-uri /api/csp-report",
    ].join('; '),
  }
  ```
- **PR title:** `feat(security): add CSP report-only header`

### [x] H3 · Production source maps not explicitly disabled · ✅ FIXED en TV-672 (2026-06-04)

- **Files:** [`next.config.mjs`](../../next.config.mjs) — `productionBrowserSourceMaps` not set. Next.js default for prod is `false`, but explicit beats implicit.
- **Risk:** if the flag ever flips, source maps publish original TS, secrets, and internal paths to anyone with DevTools.
- **Fix sketch:** add `productionBrowserSourceMaps: false` to the config object next to `reactStrictMode`.
- **PR title:** rolled into H2.

### [x] H4 · Challenge / access token passed in URL search params · ✅ FIXED en TV-673 (2026-06-04, FE)

- **Files:** [`components/auth/login-sso.tsx:81`](../../components/auth/login-sso.tsx#L81)
  ```ts
  const params = new URLSearchParams({ challenge: accessToken });
  ```
- **What leaks:** the variable is named `accessToken` but the URL key is `challenge`. If the value is a real access JWT, it is logged by every reverse proxy, browser history, Referer header, and analytics tool downstream. If it is a 2FA challenge token, the variable name is misleading and should be renamed.
- **Risk:** token replay, account takeover, log exposure.
- **Fix sketch:** clarify the contract:
  - If it is a 2FA challenge → rename local var to `challengeToken`. Keep in URL (single-use, short TTL — acceptable).
  - If it is an access JWT → move to POST body or session-storage-free in-memory state. Never URL.
- **PR title:** `fix(security): rename and re-scope SSO challenge token`

---

## 🟡 Medium

### [x] M1 · `console.error(err)` of the full error object across 15+ admin call sites · ✅ FIXED en TV-674 (2026-06-04)

- **Files (sample):**
  - `app/(auth-admin)/admin/audit/page.tsx:40`
  - `app/(auth-admin)/admin/dashboard/page.tsx:45`
  - `app/(auth-admin)/admin/disputes/page.tsx:52, 73`
  - `app/(auth-admin)/admin/login/2fa/page.tsx:120`
  - `app/(auth-admin)/admin/login/recovery/page.tsx:95`
  - `app/(auth-admin)/admin/moderation/page.tsx:52, 90`
  - `app/(auth-admin)/admin/users/page.tsx:63`
  - `components/admin/admin-dispute-resolve-modal.tsx:55`
  - `components/admin/admin-impersonate-confirm-modal.tsx:105`
  - `components/admin/admin-login-form.tsx:117`
  - `components/admin/admin-maker-checker-modal.tsx:66`
  - `components/admin/admin-user-drawer.tsx:35`
- **Risk:** in production the browser console is open to whoever uses the tab. If `err` carries backend response payload (emails, internal IDs), it leaks. Also any browser-side error tracker (PostHog Replays, LogRocket if ever added) captures it.
- **Fix sketch:** shared helper `logError(scope, err)` that in production emits only `err.code + err.message` to the analytics adapter and skips `console.error`. In dev keep the verbose form.
- **PR title:** `refactor(security): production-safe error logger`

### [x] M2 · `audit-client.ts` logs `response.audit_id` to console · ✅ FIXED en TV-675 (2026-06-04)

- **File:** [`lib/admin/audit-client.ts:41`](../../lib/admin/audit-client.ts#L41) — `console.info('[audit]', body.action, '→', response.audit_id)`
- **Risk:** correlation attack — an attacker observing the console can map UI actions to backend audit IDs and reconstruct operator activity. Low impact but unnecessary.
- **Fix sketch:** gate behind `NODE_ENV !== 'production'`.
- **PR title:** folded into M1.

### [x] M3 · JWT decoded client-side without signature verification · ✅ FIXED en TV-676 (2026-06-04)

- **File:** [`lib/auth/session.ts:18-44`](../../lib/auth/session.ts#L18-L44) — `decodeJwtPayload` does base64 decode and reads `exp` to display countdowns.
- **Risk:** ZERO if used only for UI display. Becomes severe if any caller uses the decoded payload to decide authorization or expose claims (`role`, `permissions`).
- **Fix sketch:** add a JSDoc warning + a comment on the helper that the result is informational only. If at any point the codebase wants to read `role` claims, that must come from `/auth/me` (server-validated), never from the local decode.
- **PR title:** `docs(security): mark client-side JWT decode as informational only`

### [x] M4 · Cookie banner default in dev is permissive · ✅ FIXED en TV-677 (2026-06-04)

- **File:** [`shared/analytics/consent.ts:34-41`](../../shared/analytics/consent.ts#L34-L41) — `isConsented` returns `true` for `analytics` and `marketing` categories in dev when no banner answer exists. Production defaults to false (restrictive). Verify the prod branch is exercised by a CI smoke test.
- **Risk:** unintended tracking firing in a dev/staging environment that happens to talk to prod analytics.
- **Fix sketch:** add a unit test that asserts the prod branch returns `false` for non-necessary categories when no cookie is set. Document the default explicitly in `ANALYTICS.md`.
- **PR title:** `test(security): cover production-default consent path`

### [x] M5 · Middleware does not enforce admin host in production · ✅ FIXED en TV-678 (2026-06-04, enforcement env-driven en back-office)

- **File:** [`middleware.ts:105-106`](../../middleware.ts#L105) — comment: *"Acceso accidental a admin desde host normal en staging/prod queda permitido en dev (path-based) pero el AdminShell muestra banner"*. The banner is a UI hint, not a security boundary.
- **Risk:** anyone in production with knowledge of the admin path + the cookie name can reach `/admin/*` routes from the public host. Server-side enforcement is missing.
- **Fix sketch:** in production, if `pathname.startsWith('/admin')` and the host is NOT in `ADMIN_HOSTS`, return `NextResponse.rewrite('/404')` or `NextResponse.json({}, { status: 404 })`. Keep the path-based dev convenience only when `NODE_ENV !== 'production'`.
- **PR title:** `fix(security): enforce admin host in production`

---

## 🟢 OK · Validated clean

These vectors were checked and found clean. Re-verify on every quarterly audit.

| Check | Outcome |
|---|---|
| `dangerouslySetInnerHTML` usage | 0 occurrences in the codebase |
| Tokens / passwords inside direct `console.log` literals | grep clean |
| Refresh token in HttpOnly cookie | `lib/auth/refresh-session.ts` uses `credentials: 'include'` + `/auth/refresh` |
| Refresh handshake loop guard | `X-TV-Auth-Retry` header in `lib/api/client.ts` |
| `X-Frame-Options: DENY` | declared in `next.config.mjs` |
| `X-Content-Type-Options: nosniff` | declared |
| HSTS in production | 1 year, includeSubDomains, preload |

---

## Doctrine reminders

- The `frontend/CLAUDE.md §7 Security baseline` claims "Access tokens live in memory, never in localStorage" — that claim is currently false. Update the file as part of the fix for C2.
- Every cookie set anywhere in the repo MUST have `httpOnly: true, secure: prod, sameSite: 'lax'` unless the cookie is intentionally JS-readable (cookie banner consent state, theme picker). Document the exceptions in this file when found.

## Closing this audit

When all 12 findings are ✅ FIXED:

1. Update the box at the top of each section.
2. Move this file to `docs/audits/archive/SECURITY_AUDIT_2026-05-21.md`.
3. Open the next audit by copying `docs/audits/_TEMPLATE.md` into `docs/audits/SECURITY_AUDIT_<next-date>.md`.
4. Re-run the periodic scan (`npm run security:audit:full`) and capture new findings.
