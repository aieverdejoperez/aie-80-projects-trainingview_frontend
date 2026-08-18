# R002 — Acceso + Registro · Dossier

> **Estado:** R002.C001 (Login) + R002.C006/C007/C008 (Register wizard 3-pasos) implementados 2026-04-25 (split-screen Figma user export). Resto C002-C005, C009-C017 = derivados (estados error / 2FA / SSO callback / recovery).
> **Figma origen:** `Sin título.fig` + `figma-to-html.zip` (export user 2026-04-25), pendiente sincronizar a página canónica `1 — App Principal` del fileKey `YYxnM1ZL3VM9VXW3c0NPYj`.
> **Contiene:** estructura visual · interactividad por elemento · llamadas API · navegación · i18n · plan JIRA cross-stack · open questions.

## §0 Mapa de pantallas R002

| Frame | Path | Componente principal | Estado |
|---|---|---|---|
| R002.C001 | `/login` | `LoginSplit` | ✅ implementado 2026-04-25 |
| R002.C006 | `/register` | `RegisterStep1` | ✅ implementado 2026-04-25 |
| R002.C007 | `/register/verify` | `RegisterStep2` | ✅ implementado 2026-04-25 |
| R002.C008 | `/register/welcome` | `RegisterStep3` | ✅ implementado 2026-04-25 |
| R01.C03 (legacy) | `/login/magic-link` | `MagicLinkForm` | ✅ implementado fase-1 (pending refactor a split-screen) |
| R01.C04 (legacy) | `/login/2fa` | `TwoFaForm` | ✅ implementado fase-1 (pending refactor a split-screen) |
| R01.C16 (legacy) | `/recovery` | `RecoveryRequestForm` | ✅ implementado fase-1 (pending refactor a split-screen) |
| R01.C17 (legacy) | `/recovery/confirm` | `RecoveryConfirmForm` | ✅ implementado fase-1 (pending refactor a split-screen) |

---

## §1 Estructura visual canónica

```
┌─────────────────────────────────────────────────────────────────────────┐
│  TopBar 72px    [Logo TrainingView]      [ES▾]  ¿No tienes? [Regístrate]│
├──────────────────────────┬──────────────────────────────────────────────┤
│ BRAND PANEL              │ LOGIN CARD (480×680, centered)               │
│ gradient navy            │  ┌────────────────────────────────────────┐  │
│                          │  │ "Bienvenido de nuevo"                  │  │
│ [Logo inverse]           │  │ "Accede a tu plan, sesiones y datos"   │  │
│ PROFESIONAL ▒            │  │                                        │  │
│                          │  │ [Deportista] [Profesional] [Empresa]   │  │
│ Entrena.                 │  │                                        │  │
│ Analiza.                 │  │ [G] Continuar con Google               │  │
│ Conecta.                 │  │ [] Continuar con Apple                 │  │
│                          │  │ [▤] Continuar con Microsoft            │  │
│ Subhead 16px             │  │                                        │  │
│                          │  │ ─── o continúa con email ───           │  │
│ ✓ SIKU AI                │  │                                        │  │
│ ✓ 8 deportes             │  │ Email                                  │  │
│ ✓ Train-Link             │  │ [✉ tu@email.com                       ]│  │
│                          │  │                                        │  │
│                          │  │ Contraseña                             │  │
│                          │  │ [🔒 Mínimo 8 caracteres            👁 ]│  │
│                          │  │                                        │  │
│                          │  │ ☐ Recordarme    ¿Olvidaste contraseña? │  │
│                          │  │                                        │  │
│                          │  │ [   Iniciar sesión (CTA primary)    ]  │  │
│                          │  │                                        │  │
│                          │  │ ¿No tienes cuenta? [Regístrate]        │  │
│                          │  │ ¿Sin contraseña? [Recibe enlace email] │  │
│                          │  └────────────────────────────────────────┘  │
└──────────────────────────┴──────────────────────────────────────────────┘
```

**Responsive:** `lg:` (≥1024px) muestra split. `<lg` apila: TopBar → solo Card (brand panel hidden).

---

## §2 Inventario interactividad (qué hace clic con qué)

| ID Componente | Elemento | Acción | Endpoint / Ruta | Notas |
|---|---|---|---|---|
| `CMP-R002.C001-AUTH-TopBar` | Logo TrainingView | `<Link href="/">` | Landing R001.C001 | Click area completa logo |
| `CMP-AUTH-LocaleSwitcher` | Globe + ES + ▾ | Abre dropdown 7 idiomas; cambia cookie `tv_locale`, re-renderiza copy | — (client) | Persistencia 1 año, `SameSite=Lax`. Sincroniza `document.documentElement.lang` |
| `CMP-R002.C001-AUTH-RegisterLink-top` | "Regístrate" (header) | `<Link href="/register">` | `/register` | FLW-R002.C001-to-register |
| `CMP-R002.C001-AUTH-IntentTab-athlete` | Tab Deportista | `setIntent('athlete')` + actualiza `users.initial_intent` enviado en submit | — (client state) | RN-A-000: NO cambia flujo; default. Persiste en query `?intent=` opcionalmente |
| `CMP-R002.C001-AUTH-IntentTab-pro` | Tab Profesional | `setIntent('pro')` | — (client state) | Idem |
| `CMP-R002.C001-AUTH-IntentTab-business` | Tab Empresa | `setIntent('business')` | — (client state) | Idem |
| `CMP-R002.C001-AUTH-SsoGoogle` | Continuar con Google | `POST /api/auth/sso/start { provider:'google', intent:'login', initial_intent }` → `window.location = redirect_url` | `API-POST-auth-sso-start` | Estado loading dispara opacity:0.7 |
| `CMP-R002.C001-AUTH-SsoApple` | Continuar con Apple | Idem con `provider:'apple'` | `API-POST-auth-sso-start` | |
| `CMP-R002.C001-AUTH-SsoMicrosoft` | Continuar con Microsoft | Idem con `provider:'microsoft'` | `API-POST-auth-sso-start` | **NEW 2026-04-25** — backend debe registrar Azure AD app |
| `CMP-R002.C001-AUTH-EmailField` | Input email | RHF + Zod `email()`; aria-invalid on error | — (client) | Icon Mail leading, autocomplete=email |
| `CMP-R002.C001-AUTH-PasswordField` | Input password + toggle ojo | RHF + Zod `min(1)`; toggle visibility (aria-label i18n) | — (client) | Icon Lock leading, autocomplete=current-password |
| Checkbox "Recordarme" | RHF `register('remember')` | Bool → enviado a backend; refresh-token TTL = 90d (vs 7d sin) | — (form state) | Spec auth §6 CLAUDE.md |
| `CMP-R002.C001-AUTH-ForgotLink` | "¿Olvidaste tu contraseña?" | `<Link href="/recovery">` | `/recovery` (R01.C16) | FLW-R002.C001-to-recovery |
| `CMP-R002.C001-AUTH-SubmitButton` | "Iniciar sesión" (CTA) | `POST /api/auth/login { email, password, remember, initial_intent }` | `API-POST-auth-login` | Loading state "Entrando…" disabled |
| `CMP-R002.C001-AUTH-RegisterLink-bottom` | "Regístrate" (footer) | `<Link href="/register">` | `/register` | Idem top link |
| `CMP-R002.C001-AUTH-MagicLink` | "Recibe un enlace por email" | `<Link href="/login/magic-link">` | `/login/magic-link` (R01.C03) | FLW-R002.C001-to-magic-link |

---

## §3 Llamadas API (peticiones)

### 3.1 `API-POST-auth-login`
```ts
// Request — DTO-AuthLoginRequest (Zod runtime)
{
  email: string,            // valid email
  password: string,         // min 1 char
  remember: boolean,
  initial_intent?: 'athlete' | 'pro' | 'business'  // NEW — RN-A-000
}

// Response 200 — DTO-AuthLoginResponse
{
  user: { id: uuid, email, display_name, role: UserRole, avatar_url: nullable },
  token: { access: string, refresh: string, expires_at: ISO8601 },
  requires_2fa: boolean
}

// Errors (Zod AuthErrorSchema)
401 { error: 'invalid_credentials' }
429 { error: 'account_blocked', retry_after_seconds: 900 }
400 { error: 'captcha_required' }  // ≥3 fallos en 5min
```

**Mock triggers** (MSW handler `lib/api/mocks/handlers.ts`):
- `wrong@*` → 401 invalid_credentials
- `blocked@*` → 429 account_blocked
- `2fa@*` → 200 con `requires_2fa=true`
- cualquier otro email válido + password no vacía → 200 success

### 3.2 `API-POST-auth-sso-start`
```ts
// Request
{
  provider: 'google' | 'apple' | 'microsoft',
  intent: 'login' | 'register',
  initial_intent?: 'athlete' | 'pro' | 'business',
  return_to?: string
}

// Response 200
{ redirect_url: string (URL OAuth provider), state: string (CSRF) }
```

**Mock dev:** `redirect_url` apunta a `/inicio?sso_mock=true&provider=...&initial_intent=...` (local-only) para no salir de localhost.

### 3.3 `API-POST-auth-2fa-verify` (consumido por `/login/2fa` después de `requires_2fa=true`)
```ts
// Request
{ challenge_token: string, code: /^\d{6}$/ }
// Response 200
{ verified: true, user: AuthCurrentUser, token: AuthToken }
```

---

## §4 Flujos navegacionales

| Flow ID | Trigger | Destino | Descripción |
|---|---|---|---|
| `FLW-R002.C001-login-to-home` | Submit login OK + `requires_2fa=false` | `/inicio` (Dashboard R007) | Cookie auth set + router.push from `?from=` o `/inicio` |
| `FLW-R002.C001-login-to-2fa` | Submit OK + `requires_2fa=true` | `/login/2fa?challenge=<access>` | Forward token como challenge param |
| `FLW-R002.C001-login-to-error` | Submit 401/429 | mismo URL | Alert renderiza con title/body i18n |
| `FLW-R002.C001-to-magic-link` | Click "Recibe un enlace por email" | `/login/magic-link` | R01.C03 |
| `FLW-R002.C001-to-recovery` | Click "¿Olvidaste tu contraseña?" | `/recovery` | R01.C16 |
| `FLW-R002.C001-to-register` | Click "Regístrate" (top o bottom) | `/register` | R01.C06 (role select) |
| `FLW-R002.C001-locale-change` | Click DropdownMenu locale | mismo URL re-rendered | Cookie `tv_locale` set + html.lang sync |
| `FLW-R002.C001-intent-tab-switch` | Click tab Deportista/Pro/Empresa | mismo URL | Mantenido en client state hasta submit |
| `FLW-R002.C001-sso-google` | Click Continuar con Google | URL OAuth Google (mock: `/inicio?sso_mock=true`) | window.location.href external |
| `FLW-R002.C001-sso-apple` | Idem Apple | URL OAuth Apple | Idem |
| `FLW-R002.C001-sso-microsoft` | Idem Microsoft | URL OAuth Microsoft (Azure AD) | **NEW** — KYC backend pending |

---

## §5 i18n — 7 locales soportados

Diccionario en `frontend/lib/i18n/dictionaries/auth.ts`. Cookie `tv_locale` (1 año, SameSite=Lax). Dropdown en TopBar.

| Locale | Bandera | Native |
|---|---|---|
| `es` (default) | 🇪🇸 | Español |
| `en` | 🇬🇧 | English |
| `ca` | 🇪🇸 | Català |
| `fr` | 🇫🇷 | Français |
| `de` | 🇩🇪 | Deutsch |
| `it` | 🇮🇹 | Italiano |
| `pt` | 🇵🇹 | Português |

**47 keys × 7 locales = 329 traducciones** distribuidas en bloques `topbar`, `brand_panel`, `card`, `errors`.

---

## §6 Token compliance (vinculante CLAUDE.md §10)

✅ 100% tokens CSS vars:
- Surfaces: `var(--color-surface)` · `var(--color-surface-muted)` · `var(--color-bg)`
- Borders: `var(--color-border)` · `var(--color-border-soft)`
- Text: `var(--color-text-strong)` · `var(--color-text)` · `var(--color-text-muted)` · `var(--color-text-faint)`
- Brand: `var(--color-primary)` · `var(--color-primary-deep)` · `var(--color-primary-light)` · `var(--color-primary-soft)` · `var(--color-accent)`
- Semantic: `var(--color-danger)` (error states only)
- Radii: `var(--radius-sm)` · `var(--radius-md)` · `var(--radius-lg)` · `var(--radius-xl)`
- Shadows: `var(--shadow-sm)` · `var(--shadow-md)` · `var(--shadow-lg)` · `var(--shadow-cta)`
- Typography: `var(--font-display)` · `var(--font-body)` · `var(--font-mono)`

❌ Cero hardcodes hex/rgb (excepto `#FFFFFF` en logo inverse — invariante por contraste sobre gradient navy).

Pre-commit hook `tokens:audit` validará automáticamente al commit.

---

## §7 Open Questions

| ID | Severity | Descripción | Owner |
|---|---|---|---|
| OQ-R002-01 | P0 | Backend SQL: `users.initial_intent ENUM('athlete','pro','business') NULL` schema migration | Backend team |
| OQ-R002-02 | P0 | Microsoft SSO: registrar Azure AD app (tenant + client_id + redirect_uri) | DevOps |
| OQ-R002-03 | P1 | Sync cookie `tv_locale` ↔ `users.preferred_locale` post-login (server-side propagation) | Backend |
| OQ-R002-04 | P1 | Middleware Next.js: cuando Landing `?intent=X` redirige a `/login`, conservar query param para auto-seleccionar tab | Frontend |
| OQ-R002-05 | P2 | Catalán bandera 🇪🇸 vs Senyera oficial — decisión brand | Brand/Legal |
| OQ-R002-06 | P2 | Dark mode brand panel: gradient debería invertir o oscurecer? Test A/B en preview | Design |

---

## §8 Plan JIRA cross-stack (patrón Audio 4 — User Story + N Technical Tasks)

### Epic
- **TV-R002** · `R002 Auth — Login flow` (Tipo: Epic / id 10014)
- Bloque funcional: R002. Resume objetivo de la fila R002 completa (login + variantes 2FA/magic-link/SSO/Microsoft + recovery → C001-C017).

### User Story (funcional, atraviesa stack)
- **TV-R002-US01** · `Como usuario quiero iniciar sesión en TrainingView con email/password o SSO (Google/Apple/Microsoft) y mantener mi idioma + intent inicial`
  - Tipo: User Story (10013)
  - Sprint: actual
  - Labels: `frontend`, `backend`, `both`, `fase-3`, `auth`, `R002`, `i18n`, `security`
  - Custom fields: `customfield_10077 = 🟢 OK`
  - Estado avance: REFINEMENT → DEV READY
  - Gherkin (descripción):
    ```
    Given un usuario en /login R002.C001
    When introduce email válido + password no vacía + selecciona intent + click "Iniciar sesión"
    Then POST /api/auth/login responde 200 con user+token (o 429 blocked / 401 wrong)
    And el cliente persiste cookie auth + redirige a /inicio (o /login/2fa si requires_2fa=true)
    And users.initial_intent en BBDD = athlete|pro|business según tab activo
    ```
  - AC adicionales: locale switch persiste cookie · 3 SSO providers funcionales · todos los textos en 7 locales · WCAG 2.1 AA contraste · focus-visible universal.

### Technical Tasks (Audio 4: una historia → N tasks por capa)

| Issue | Tipo | Capa | Sprint | Labels |
|---|---|---|---|---|
| **TV-R002-T01** Implementar UI Login R002.C001 split-screen + i18n + intent tabs + SSO trio | Technical Task (10011) | frontend | actual | `frontend`, `R002`, `auth`, `i18n` |
| **TV-R002-T02** Backend `POST /api/auth/login` añadir `initial_intent` opcional + persistir `users.initial_intent` | Technical Task | backend | actual | `backend`, `R002`, `auth`, `database` |
| **TV-R002-T03** Backend `POST /api/auth/sso/start` aceptar `provider='microsoft'` + flow callback Azure AD | Technical Task | backend | siguiente | `backend`, `R002`, `auth`, `connector` |
| **TV-R002-T04** Connector OAuth Microsoft (Azure AD app registration + tenant config + secret rotation) | Technical Task | connector | siguiente | `infra`, `R002`, `auth`, `secrets-management` |
| **TV-R002-T05** SQL migration: `ALTER TABLE users ADD COLUMN initial_intent VARCHAR(16) NULL CHECK (initial_intent IN ('athlete','pro','business'))` | Technical Task | backend | actual | `backend`, `R002`, `database` |
| **TV-R002-T06** Tests E2E (Playwright): R002.C001 login OK / blocked / 2fa / SSO mock / locale switch / intent tabs | Technical Task | frontend | actual | `frontend`, `R002`, `qa`, `e2e` |
| **TV-R002-T07** Backend sync `users.preferred_locale` ↔ cookie `tv_locale` post-login | Technical Task | backend | siguiente | `backend`, `R002`, `i18n` |
| **TV-R002-T08** Middleware Next.js: preserve `?intent=` query del Landing → /login | Enabler (10016) | frontend | actual | `frontend`, `R002`, `nav` |

### Spike (research)
- **TV-R002-SP01** · `Spike: Microsoft Azure AD multi-tenant vs single-tenant para SSO` (Spike 10017) — 2 días timebox

### Bug placeholder (post-deploy)
- **TV-R002-B01** · `Error: locale switcher no actualiza copy en SSR primer render` (Error 10012) — solo crear si reproduce

### Dependencies (Blocks)
- TV-R002-T01 `Blocks` TV-R002-T06 (E2E necesita UI)
- TV-R002-T02 `Blocks` TV-R002-T01 (frontend necesita contrato)
- TV-R002-T05 `Blocks` TV-R002-T02 (column antes que API)
- TV-R002-T04 `Blocks` TV-R002-T03 (Azure AD app antes que callback)
- TV-R002-SP01 `Blocks` TV-R002-T03 + TV-R002-T04

### Carga masiva CSV
Si todos en una tanda → CSV import (250 issues máx/tanda). Plantilla:
```csv
Issue Type,Summary,Description,Epic Link,Labels,Sprint,Priority,Custom Field (Estado avance)
"User Story","TV-R002-US01 Login flow",...,"TV-R002","frontend|backend|fase-3|auth|R002|i18n",...,Medium,"🟢 OK"
"Technical Task","TV-R002-T01 ...",...,"TV-R002","frontend|R002|auth|i18n",...,Medium,"🟢 OK"
```

---

## §9 Verificación end-to-end

1. **Dev server** `npm run dev` → http://localhost:3100/login
2. **Smoke test** flujo principal:
   - [ ] Landing R001.C001 → click "Iniciar sesión" → /login carga split-screen
   - [ ] Brand panel visible lg+ con 3 bullets animados (tv-fade-up stagger)
   - [ ] LocaleSwitcher abre dropdown 7 idiomas; cambiar a EN re-renderiza copy completo
   - [ ] Tabs Deportista/Profesional/Empresa cambian estado activo (shadow-sm + primary text)
   - [ ] SSO buttons disabled durante loading otro provider
   - [ ] Submit con `wrong@x.com` → Alert tone=danger "Credenciales incorrectas"
   - [ ] Submit con `blocked@x.com` → Alert "Cuenta bloqueada"
   - [ ] Submit con `2fa@x.com` → router.push `/login/2fa?challenge=…`
   - [ ] Submit con email válido + pass → cookie auth + redirect /inicio
   - [ ] Click "¿Olvidaste contraseña?" → /recovery
   - [ ] Click "Regístrate" (top o bottom) → /register
   - [ ] Click "Recibe enlace por email" → /login/magic-link
3. **A11y:** keyboard tab order completo, focus-visible visible, aria-invalid en email/password con error
4. **Token audit:** `npm run tokens:audit` → 0 errors
5. **Type check:** `npm run typecheck` → 0 errors

---

## §10 Skills aplicadas (sello /impeccable)

- `/ui-ux-pro-max` — split layout 720+720, brand panel gradient, intent tabs segmented control, SSO trio button stack
- `/impeccable` — motion canonical (`tv-fade-up` + `tv-stagger-N`, ease-out exponencial, transform+opacity only)
- `/frontend-design` — composition Radix DropdownMenu, RHF + Zod, forwardRef
- `/brand-guidelines` — tokens primary navy, accent teal checkmarks, gradient `linear-gradient(135deg, var(--color-primary-deep) → var(--color-primary) → var(--color-primary-light))`
- `/i18n-localization` — cookie persistence, dictionary type-safe, document.lang sync, 7 locales
- `/auth-implementation-patterns` — RN-A-000 intent persistence, anti-enum errors, JWT 15m+90d, remember toggle
- `/api-security-best-practices` — Zod runtime validation request+response, MSW interception
- `/typescript-pro` — discriminated unions providers, type-narrowing intent

---

# ═══ SECCIÓN REGISTER WIZARD (R002.C006 → C007 → C008) ═══

## §R1 Estructura visual canónica del wizard

```
TopBar 72px (compartido con Login):
[Logo TrainingView]                     [ES▾]  ¿Ya tienes cuenta? [Inicia sesión]

Step Indicator (en el card, no TopBar):
●────●────○                            Paso 2 de 3 · Verificación
1    2    3

Body split-screen (idéntico a Login):
┌──────────────────┬──────────────────┐
│ BRAND PANEL      │ STEP CARD        │
│ (varía copy)     │ (forma según     │
│                  │  step actual)    │
└──────────────────┴──────────────────┘
```

### Step 1 — R002.C006 Account Creation (`/register`)
Card content:
- Title "Crea tu cuenta" + subtitle "En menos de 1 minuto. Sin tarjeta."
- Intent tabs (Deportista/Profesional/Empresa) — *misma UI que R002.C001 Login*
- SSO trio (Google/Apple/Microsoft) — *Continuar con → Regístrate con*
- Divider "o regístrate con email"
- Input Nombre completo (icon User)
- Input Email (icon Mail)
- Input Password (icon Lock + show/hide eye + PasswordStrengthMeter 4 segmentos)
- Input Confirma password (icon Lock)
- **PromoToggle** (la mejora del feature original "+ Cupón / + Licencia"):
  - Estado cerrado: 2 pills outline-dashed `Tengo un cupón` · `Tengo una licencia`
  - Estado abierto: segmented switch coupon|license + input mono-uppercase + botón Aplicar + botón × cerrar
  - Estado aplicado: card verde con icon ✓ + label promo + "Quitar"
- Acceptance group (border + bg muted): T&C · Privacy · Marketing (opcional)
- CTA primary "Crear cuenta" (h-12, shadow-cta hover translate-y)
- Footer "¿Ya tienes cuenta? Inicia sesión"

### Step 2 — R002.C007 Email Verify (`/register/verify`)
Card content:
- Icon plate Mail con halo radial primary
- Title "Verifica tu email" + subtitle con `{email}` resaltado bold
- OtpInput 6 dígitos (paste support, autofocus, arrow keys nav)
- Alert tone=danger si error invalid|expired
- CTA primary "Verificar"
- Resend button con cooldown countdown ("Reenviar en 45s")
- "Cambiar email" link → /register (reset store)

### Step 3 — R002.C008 Welcome Personalization (`/register/welcome`)
Card content:
- Icon Sparkles con halo accent
- Title "¡Bienvenido a TrainingView, {firstName}!" + subtitle
- 3 PersonaCards (Atleta default · Profesional · Empresa):
  - Border + icon plate (active: primary fill / inactive: muted)
  - Title bold (active: primary color / inactive: text-strong)
  - Body 12.5px text-muted
  - ArrowRight reveal on hover/active
- Info banner gris claro: "Tu rol principal por defecto es Atleta — siempre. Puedes activar perfiles profesionales o crear tu organización en cualquier momento desde Ajustes."
- CTA primary "Empezar" (con ArrowRight icon)
- "Saltar por ahora" (link discreto debajo)

---

## §R2 Inventario interactividad register (qué hace clic con qué)

### Step 1 (R002.C006)

| ID | Elemento | Acción | Endpoint / Ruta |
|---|---|---|---|
| `CMP-AUTH-LocaleSwitcher` | Dropdown 7 locales | cambia cookie tv_locale, re-render copy | — (client) |
| `CMP-R002.C006-AUTH-LoginLink-top` | "Inicia sesión" header | `<Link href="/login">` | /login (R002.C001) |
| `CMP-R002.C006-AUTH-IntentTab-{athlete\|pro\|business}` | 3 tabs | setIntent(value); refleja en submit + SSO start | — (client) |
| `CMP-R002.C006-AUTH-SsoGoogle\|Apple\|Microsoft` | SSO trio | POST /api/auth/sso/start { provider, intent:'register', initial_intent } | API-POST-auth-sso-start |
| `CMP-R002.C006-AUTH-NameField` | Nombre completo | RHF + Zod min(2).max(80) | — (client) |
| `CMP-R002.C006-AUTH-EmailField` | Email | RHF + Zod email() | — (client) |
| `CMP-R002.C006-AUTH-PasswordField` | Password + eye toggle + strength meter | Zod min(8).max(128); evaluatePassword() en watch() | — (client) |
| `CMP-R002.C006-AUTH-PasswordConfirmField` | Confirm | refine match | — (client) |
| `CMP-R002.C006-AUTH-PromoToggle-coupon` | Pill "Tengo un cupón" | open=true, type='coupon' | — (client) |
| `CMP-R002.C006-AUTH-PromoToggle-license` | Pill "Tengo una licencia" | open=true, type='license' | — (client) |
| `CMP-R002.C006-AUTH-PromoTab-coupon\|license` | Segmented switch | type='coupon'\|'license' | — (client) |
| `CMP-R002.C006-AUTH-PromoInput` | Input código | uppercase, on Enter → handleApply() | — (client) |
| `CMP-R002.C006-AUTH-PromoApply` | Botón Aplicar | POST /api/auth/validate-promo { code, type } → onApply(promo\|null) | API-POST-auth-validate-promo |
| `CMP-R002.C006-AUTH-PromoRemove` | Botón × en estado aplicado | reset state + onApply(null) | — (client) |
| `CMP-R002.C006-AUTH-AcceptTerms\|Privacy\|Marketing` | Checkboxes | RHF register | — (client) |
| `CMP-R002.C006-AUTH-SubmitButton` | "Crear cuenta" CTA | POST /api/auth/register { email, password, password_confirm, full_name, initial_intent, accepted_terms, accepted_privacy, marketing_opt_in, coupon_code\|license_code, locale } | API-POST-auth-register |
| `CMP-R002.C006-AUTH-LoginLink-bottom` | "Inicia sesión" footer | `<Link href="/login">` | /login |

### Step 2 (R002.C007)

| ID | Elemento | Acción | Endpoint / Ruta |
|---|---|---|---|
| `CMP-R002.C007-AUTH-VerifyForm` | OtpInput 6 dígitos | onComplete → submit() | — (client) |
| `CMP-R002.C007-AUTH-SubmitButton` | "Verificar" CTA | POST /api/auth/verify-email { email, code } | API-POST-auth-verify-email |
| `CMP-R002.C007-AUTH-ResendButton` | "Reenviar código" | POST /api/auth/resend-verification { email } → cooldown 60s | API-POST-auth-resend-verification |
| `CMP-R002.C007-AUTH-ChangeEmail-top\|bottom` | "Cambiar email" | reset() store + `<Link href="/register">` | /register (R002.C006) |

### Step 3 (R002.C008)

| ID | Elemento | Acción | Endpoint / Ruta |
|---|---|---|---|
| `CMP-R002.C008-AUTH-PersonaCard-athlete\|pro\|business` | 3 cards persona | setSelected(intent); aria-pressed | — (client) |
| `CMP-R002.C008-AUTH-ContinueButton` | "Empezar" CTA | persistAndContinue(selected) → PATCH /users/me/initial_intent (deferred) → router.push(/inicio) | API-PATCH-users-me-initial-intent (deferred backend) |
| `CMP-R002.C008-AUTH-SkipButton` | "Saltar por ahora" | persistAndContinue(null) → router.push(/inicio) | — (client) |

---

## §R3 Llamadas API register

### R3.1 `API-POST-auth-validate-promo` (NEW)
```ts
// Request — DTO-AuthValidatePromoRequest
{ code: string (3-40 chars), type: 'coupon' | 'license' }

// Response 200 — discriminated union
| { valid: true,  type, discount_percent?, cycles?, plan_unlocked?, expires_at?, label }
| { valid: false, reason: 'not_found' | 'expired' | 'used' | 'wrong_type' }
```

**Mock conventions** (handlers.ts):
- `coupon` "TVPRO*" → 20% / 3 cycles / label "20% de descuento durante 3 meses"
- `coupon` "TV50" → 50% / 1 cycle / label "50% de descuento en el primer mes"
- `license` "FREE*" → plan_unlocked='free' / label "Acceso gratuito permanente"
- `license` "CLUB*" → plan_unlocked='club_basic' / label "Plan Club Basic activado"
- `*EXPIRED*` → invalid expired
- `*USED*` → invalid used
- resto → invalid not_found

### R3.2 `API-POST-auth-register` (extendido)
```ts
// Request — DTO-AuthRegisterRequest (campos NEW marcados ⭐)
{
  email: string,
  password: string (min 8 max 128),
  password_confirm: string,
  full_name?: string ⭐,
  initial_intent?: 'athlete' | 'pro' | 'business' ⭐,
  role?: UserRole (deprecated — RN-A-000: backend ignora, todos nacen athlete),
  accepted_terms: literal(true),
  accepted_privacy: literal(true),
  marketing_opt_in: boolean,
  coupon_code?: string,
  license_code?: string,
  locale?: string ⭐
}

// Response 200 — sin token (verificación email obligatoria antes)
{
  user_id: uuid,
  email,
  verification_required: literal(true),
  verification_expires_at: ISO8601
}

// Errors
400 { error: 'invalid_credentials' }  // missing fields
409 { error: 'email_already_registered' }  // exists@*
```

### R3.3 `API-POST-auth-verify-email` (sin cambios)
Idem contrato R002.C001 §3.2.

### R3.4 `API-PATCH-users-me-initial-intent` (deferred backend)
```ts
// Request
{ initial_intent: 'athlete' | 'pro' | 'business' | null }
// Response 204 No Content
```

Mock actual: cliente solo navega a /inicio sin llamar este endpoint (cookie auth ya seteada en Step 2). Backend real implementará en TV-R002-T14.

---

## §R4 Flujos register

| Flow ID | Trigger | Destino |
|---|---|---|
| `FLW-R002.C006-to-verify` | Submit Step 1 OK | /register/verify |
| `FLW-R002.C006-to-login` | Click "Inicia sesión" | /login |
| `FLW-R002.C006-sso-{google\|apple\|microsoft}` | Click SSO | URL OAuth provider (mock: /inicio?sso_mock=true) |
| `FLW-R002.C006-promo-applied` | validatePromoRequest 200 valid:true | UI badge verde |
| `FLW-R002.C006-promo-invalid` | validatePromoRequest 200 valid:false | UI alert text-danger |
| `FLW-R002.C006-email-exists-to-login` | Submit 409 email_already_registered | Alert warn con CTA "Inicia sesión" |
| `FLW-R002.C006-intent-tab-switch` | Click tab | client state |
| `FLW-R002.C007-verify-to-welcome` | Submit OTP OK | /register/welcome |
| `FLW-R002.C007-verify-error` | Submit OTP 400/410 | Alert + reset code |
| `FLW-R002.C007-resend-cooldown` | Click "Reenviar" | server response cooldown_seconds=60 → countdown |
| `FLW-R002.C007-change-email-back-to-step1` | Click "Cambiar email" | reset() store → /register |
| `FLW-R002.C008-persona-select` | Click PersonaCard | setSelected (visual only) |
| `FLW-R002.C008-welcome-to-inicio` | Click "Empezar" | reset() + /inicio |
| `FLW-R002.C008-skip-to-inicio` | Click "Saltar por ahora" | reset() + /inicio (sin persistir intent) |

---

## §R5 Open Questions register

| ID | Severity | Descripción | Owner |
|---|---|---|---|
| OQ-R002R-01 | P0 | Backend SQL `users.full_name VARCHAR(80) NULL` migration | Backend |
| OQ-R002R-02 | P0 | Backend SQL `promos` table (code, type, discount_percent, cycles, plan_unlocked, expires_at, used_by, max_uses) + uniqueness | Backend |
| OQ-R002R-03 | P1 | Backend endpoint PATCH /users/me/initial_intent (Step 3 persistence) | Backend |
| OQ-R002R-04 | P1 | Cleanup legacy components post-merge (role-select.tsx, register-form.tsx, verify-email-form.tsx) | Frontend |
| OQ-R002R-05 | P2 | Integrar zxcvbn real client-side (~120KB gzip) vs heurística ligera | Frontend |
| OQ-R002R-06 | P2 | KYC professional banner (Veriff/Sumsub) en R002.C008 si intent='pro' | Frontend + DevOps |

---

## §R6 Plan JIRA register tasks (extiende §8 cross-stack login)

| Issue | Tipo | Capa | Sprint | Labels |
|---|---|---|---|---|
| **TV-R002-T09** Implementar UI R002.C006 Step 1 (Account creation + PromoToggle + PasswordStrength) | Technical Task | frontend | actual | `frontend,R002,auth,i18n,fase-3` |
| **TV-R002-T10** Backend SQL migration `users.full_name` + `promos` table | Technical Task | backend | actual | `backend,R002,database,fase-3` |
| **TV-R002-T11** Backend endpoint POST /api/auth/validate-promo (Zod schema + tests) | Technical Task | backend | actual | `backend,R002,auth,fase-3` |
| **TV-R002-T12** Backend POST /api/auth/register acepta full_name + initial_intent + locale | Technical Task | backend | actual | `backend,R002,auth,fase-3` |
| **TV-R002-T13** Implementar UI R002.C007 Step 2 (Email verify split-screen) | Technical Task | frontend | actual | `frontend,R002,auth,fase-3` |
| **TV-R002-T14** Implementar UI R002.C008 Step 3 (Welcome + PATCH initial_intent) + backend endpoint | Technical Task | both | actual | `frontend,backend,R002,auth,fase-3` |
| **TV-R002-T15** E2E Playwright register flow completo (Step 1 → Verify → Welcome → /inicio) | Technical Task | frontend | actual | `frontend,R002,qa,e2e,fase-3` |
| **TV-R002-T16** Cleanup legacy R01.C06/C07 components + tests + remove role-select | Technical Task | frontend | siguiente | `frontend,R002,refactor,fase-3` |
| **TV-R002-T17** Implementar UI R002.C009 SSO callback + completion flow (3 providers) | Technical Task | frontend | actual | `frontend,R002,auth,fase-3` |
| **TV-R002-T18** Backend POST /auth/sso/callback (real OAuth exchange + signup_token TTL) | Technical Task | backend | siguiente | `backend,R002,auth,connector,fase-3` |
| **TV-R002-T19** Backend POST /auth/sso/complete (commit user + role_assignments athlete + cookie) | Technical Task | backend | siguiente | `backend,R002,auth,fase-3` |

---

## §R7 SSO Register Flow (R002.C009 — alternativa Step 1)

> **Punto clave:** click "Regístrate con Google/Apple/Microsoft" → 1 de 3 escenarios:
> 1. **Existing user** (auto-login) — provider email ya está en DB → cookie + `/inicio`
> 2. **New user** (needs completion) — perfil del provider llega prefilled → form completa T&C + intent + promo opcional → cookie + `/register/welcome`
> 3. **Error** — UI propia con reason específico + botón volver al registro

### R7.1 State machine

```
verifying  ──► completing  ──► success ──► /register/welcome
   │              │
   │              └─► (cancel) ──► /register
   ▼
logged_in_redirect ──► /inicio
   │
   ▼
error  ──► /register (manual back link)
```

### R7.2 Componentes por fase

| Fase | data-component-id | Visual |
|---|---|---|
| `verifying` | `CMP-R002.C009-AUTH-SsoVerifyCard` | Spinner halo + "Verificando con {Provider}" + subtitle |
| `completing` | `CMP-R002.C009-AUTH-SsoCompleteCard` | Provider chip ✓ + name prefilled + intent tabs + promo + T&C + submit |
| `error` | `CMP-R002.C009-AUTH-SsoErrorCard` | ShieldAlert icon + reason text + back-to-register button |
| `logged_in_redirect` | (verifying card reutilizado) | Brief flash mientras navega a /inicio |

### R7.3 APIs

**`API-POST-auth-sso-callback`** (NEW) — exchange OAuth code:
```ts
// Request
{ provider, code, state, initial_intent? }
// Response (discriminated by status)
| { status: 'logged_in', user, token, requires_2fa }
| { status: 'needs_completion', signup_token, provider_profile: { provider, email, email_verified, full_name, avatar_url } }
| { status: 'error', reason: 'oauth_failed' | 'state_mismatch' | 'token_expired' | 'provider_unavailable' }
```

Mock conventions (handlers.ts):
- `code` empieza con `fail_*` → 401 oauth_failed
- `code` empieza con `expired_*` → 410 token_expired
- `state === 'wrong_state'` → 400 state_mismatch
- Resto: provider determina fixture (Google: gmail.com / Apple: privaterelay / Microsoft: outlook.com)

**`API-POST-auth-sso-complete`** (NEW) — finalizar registro:
```ts
// Request
{ signup_token, full_name, initial_intent?, accepted_terms: true, accepted_privacy: true, marketing_opt_in, coupon_code?, license_code?, locale? }
// Response 200
{ user, token, requires_2fa }
// Errors
400 invalid_credentials  (T&C/Privacy false o signup_token inválido)
410 token_expired  (signup_token TTL > 10min)
```

### R7.4 Flows

| Flow ID | Trigger | Destino |
|---|---|---|
| `FLW-R002.C009-callback-needs-completion` | Provider auth OK + new user | Phase `completing` mostrando form |
| `FLW-R002.C009-callback-logged-in-existing` | Provider auth OK + existing user | Phase `logged_in_redirect` → /inicio |
| `FLW-R002.C009-callback-error-{oauth\|state\|expired}` | callback returns error | Phase `error` con reason |
| `FLW-R002.C009-complete-to-welcome` | Submit form OK | /register/welcome (skip Step 2 verify) |
| `FLW-R002.C009-cancel-back-to-register` | Click "Cancelar y volver" | /register |
| `FLW-R002.C009-error-back-to-register` | Click error CTA | /register |
| `FLW-R002.C009-promo-applied` | validatePromoRequest 200 valid | UI badge verde |
| `FLW-R002.C009-intent-tab-switch` | Click tab | client state |

### R7.5 Open Questions SSO

| ID | Severity | Descripción | Owner |
|---|---|---|---|
| OQ-R002SSO-01 | P0 | Backend POST /auth/sso/callback Azure AD exchange real (TV-R002-T18) | Backend |
| OQ-R002SSO-02 | P0 | Backend POST /auth/sso/complete con signup_token TTL 10min + creación user + role_assignments(athlete) RN-A-000 (TV-R002-T19) | Backend |
| OQ-R002SSO-03 | P1 | Apple Hide My Email forwarding — backend persistir relay + real | Backend |
| OQ-R002SSO-04 | P1 | Existing user path (status logged_in) — backend identifica por provider_user_id + email auto-link | Backend |
| OQ-R002SSO-05 | P2 | Tracking analytics funnel SSO (start → callback → completion drop-off por provider) | Frontend |
| OQ-R002SSO-06 | P2 | User cancela en provider OAuth (back button) → callback nunca dispara, stuck en spinner. Timeout 30s + retry | Frontend |

---

## §R8 SSO Login Flow (R002.C010 — alternativa email Login)

> **Punto clave:** click "Continuar con Google/Apple/Microsoft" en `/login` (R002.C001) →
> POST `/auth/sso/start` con intent='login' → MSW redirect `/login/sso?...` → callback exchange →
> 1 de 4 paths según respuesta backend.

### R8.1 State machine

```
verifying  ──► logged_in_redirect ──► /inicio
   │              ↓ requires_2fa
   │              └─► /login/2fa?challenge=<access>
   ▼
no_account  ──► CTA "Crear cuenta con {provider}" ──► /register/sso?provider=&code=&state=
   │
   ▼
error  ──► CTA "Volver al inicio de sesión" ──► /login
```

### R8.2 Componentes por phase

| Phase | data-component-id | Visual |
|---|---|---|
| `verifying` | `CMP-R002.C010-AUTH-SsoVerifyCard` | Spinner halo primary + "Iniciando sesión con {Provider}" + subtitle |
| `no_account` | `CMP-R002.C010-AUTH-SsoNoAccountCard` | UserPlus icon warn + title + body + ProviderChip neutro (gris) + CTA "Crear cuenta con {Provider}" + back link |
| `error` | `CMP-R002.C010-AUTH-SsoErrorCard` | ShieldAlert icon danger + reason text + back-to-login button |
| `logged_in_redirect` | (verifying card reutilizado) | Brief flash mientras navega a /inicio o /login/2fa |

### R8.3 APIs

**`API-POST-auth-sso-callback`** (extendido) — ahora intent-aware:

```ts
// Request — DTO-AuthSsoCallbackRequest
{
  provider, code, state,
  intent: 'login' | 'register'  // NEW · default 'register'
}

// Response (discriminated by status) — añade variante `no_account` para login
| { status: 'logged_in', user, token, requires_2fa }
| { status: 'needs_completion', signup_token, provider_profile }  // intent=register only
| { status: 'no_account', signup_token, provider_profile }        // intent=login only · NEW
| { status: 'error', reason: 'oauth_failed' | 'state_mismatch' | 'token_expired' | 'provider_unavailable' }
```

Mock conventions login (handlers.ts):

| Trigger | Path |
|---|---|
| code default | `logged_in` (existing user → cookie + /inicio) |
| code `noaccount_*` | `no_account` (offer to register, preserves signup_token) |
| code `*2fa*` | `logged_in` con `requires_2fa=true` (→ /login/2fa) |
| code `fail_*` | `error` reason='oauth_failed' (401) |
| code `expired_*` | `error` reason='token_expired' (410) |
| state `wrong_state` | `error` reason='state_mismatch' (400) |

### R8.4 Flows

| Flow ID | Trigger | Destino |
|---|---|---|
| `FLW-R002.C010-callback-logged-in` | callback OK existing user | cookie + /inicio |
| `FLW-R002.C010-callback-requires-2fa` | callback OK + 2FA | cookie + /login/2fa?challenge=... |
| `FLW-R002.C010-callback-no-account` | callback no_account | Phase `no_account` |
| `FLW-R002.C010-callback-error-{oauth\|state\|expired}` | callback error | Phase `error` |
| `FLW-R002.C010-no-account-to-register-sso` | Click "Crear cuenta con {Provider}" | /register/sso preservando provider+code+state |
| `FLW-R002.C010-error-back-to-login` | Click error CTA | /login |
| `FLW-R002.C010-back-no-account` | Click "Probar con otro método" | /login |

### R8.5 Open Questions SSO Login

| ID | Severity | Descripción | Owner |
|---|---|---|---|
| OQ-R002LSO-01 | P0 | Backend distinguir intent en /auth/sso/callback — si email NO existe + intent=login → no_account; si EXISTE + intent=register → logged_in con auto-link (TV-R002-T20) | Backend |
| OQ-R002LSO-02 | P1 | SSO requires_2fa challenge_token compatibility con /login/2fa actual (TV-R002-T21) | Backend |
| OQ-R002LSO-03 | P1 | No-account path: signup_token válido para ambos flows con misma semántica | Backend |
| OQ-R002LSO-04 | P2 | Analytics funnel login SSO drop-off por provider | Frontend |

### R8.6 Plan JIRA login SSO tasks

| Issue | Tipo | Capa | Sprint | Labels |
|---|---|---|---|---|
| **TV-R002-T20** Backend POST /auth/sso/callback intent-aware (login vs register decision tree) | Technical Task | backend | siguiente | `backend,R002,auth,fase-3` |
| **TV-R002-T21** Backend SSO requires_2fa challenge_token compatibility con /auth/2fa/verify existente | Technical Task | backend | siguiente | `backend,R002,auth,security,fase-3` |
| **TV-R002-T22** Implementar UI R002.C010 LoginSsoFlow (4 paths) | Technical Task | frontend | actual | `frontend,R002,auth,fase-3` |
