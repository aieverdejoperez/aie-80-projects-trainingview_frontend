# R002 — Plan JIRA Cross-stack (Login)

> Patrón Audio 4: 1 Epic + 1 User Story funcional + N Technical Tasks por capa.
> Carga masiva CSV (>5 issues). cloudId `8418d3d6-a628-4489-9976-f307c7d8696a` · projectKey `TV` · id `10035`.

---

## Issues a crear (10 total)

| Key (sugerido) | Issue Type | Capa | Summary | Sprint | Prioridad | Labels | Blocks |
|---|---|---|---|---|---|---|---|
| TV-R002 | Epic | — | R002 Auth — Login flow | — | High | `frontend,backend,both,fase-3,auth,R002` | — |
| TV-R002-US01 | User Story | — | Login con email/password o SSO + i18n + intent | actual | High | `frontend,backend,both,fase-3,auth,R002,i18n,security` | — |
| TV-R002-T01 | Technical Task | frontend | Implementar UI R002.C001 split-screen + i18n + tabs + SSO trio | actual | High | `frontend,fase-3,auth,R002,i18n` | TV-R002-T06 |
| TV-R002-T02 | Technical Task | backend | API `POST /auth/login` añadir `initial_intent` opcional + persistencia | actual | High | `backend,fase-3,auth,R002,database` | TV-R002-T01 |
| TV-R002-T03 | Technical Task | backend | API `POST /auth/sso/start` aceptar `microsoft` + callback Azure AD | siguiente | High | `backend,fase-3,auth,R002,connector` | — |
| TV-R002-T04 | Technical Task | connector | Connector OAuth Microsoft (Azure AD app + tenant + secrets) | siguiente | High | `infra,fase-3,auth,R002,secrets-management,connector` | TV-R002-T03 |
| TV-R002-T05 | Technical Task | backend | SQL migration `users.initial_intent ENUM('athlete','pro','business')` | actual | High | `backend,fase-3,R002,database` | TV-R002-T02 |
| TV-R002-T06 | Technical Task | frontend | E2E Playwright R002.C001 (OK / blocked / 2fa / SSO mock / locale / tabs) | actual | Medium | `frontend,fase-3,R002,qa,e2e` | — |
| TV-R002-T07 | Technical Task | backend | Sync `users.preferred_locale` ↔ cookie `tv_locale` post-login | siguiente | Medium | `backend,fase-3,R002,i18n` | — |
| TV-R002-T08 | Enabler | frontend | Middleware Next.js: preserve `?intent=` query Landing → /login | actual | Medium | `frontend,fase-3,R002,nav` | — |
| TV-R002-SP01 | Spike | — | Microsoft Azure AD multi-tenant vs single-tenant | actual | High | `backend,fase-3,R002,security,research` | TV-R002-T03,TV-R002-T04 |

---

## CSV bulk import

Formato compatible con Jira CSV importer (https://trainingview.atlassian.net/jira/settings/system/external-system-import).

`R002_jira_bulk.csv` (siguiente sección) — copiar a clipboard o subir directo.

**Mapping al importar:**
- `Issue Type` → Issue Type
- `Summary` → Summary
- `Description` → Description (rich-text Atlassian Document Format si pegas Markdown)
- `Epic Link` → Epic Link (necesita Epic creado primero — TV-R002 manual)
- `Sprint` → Sprint (cf 10020)
- `Labels` → Labels (split por `|`)
- `Priority` → Priority
- `customfield_10077` → Estado avance (`🟢 OK` / `🟡 Riesgo` / `🔴 Problema`)
- `Linked Issues — Blocks` → linkType=Blocks
- `Reporter` → `aieverdejoperez@gmail.com`

---

## CSV (paste literal)

Ver archivo: [`R002_jira_bulk.csv`](./R002_jira_bulk.csv)

---

## Pasos manuales antes del import

1. Crear Epic **TV-R002** manualmente en https://trainingview.atlassian.net/projects/TV/issues (no se puede crear vía CSV cuando se importa con `Epic Link` referenciando un Epic nuevo, así que el Epic va primero).
2. Subir CSV bulk → mapear columnas → preview → import.
3. Post-import: verificar links `Blocks` en TV-R002-T01 (→ T06), TV-R002-T02 (→ T01), TV-R002-T05 (→ T02), TV-R002-T04 (→ T03), TV-R002-SP01 (→ T03 + T04). Si la columna Linked Issues no se mapeó automáticamente, añadir manualmente con un solo click en cada issue.
4. Asignar Sprint actual a issues con sprint=actual; siguiente Sprint para los de `siguiente`.
5. Mover Epic TV-R002 al column **REFINEMENT** del board.

---

## Snippets de descripción

### TV-R002 (Epic)

```
*Bloque funcional R002 — flujo Login completo (C001-C017).*

**Scope:**
- R002.C001 Login default (split-screen, brand panel, intent tabs, SSO trio)
- R002.C002 estados error (derivado client del form)
- R002.C003 SSO buttons (integrado en C001)
- R002.C004 Login 2FA Input (página separada `/login/2fa`)
- R002.C016 Recovery request
- R002.C017 Recovery confirm

**Diseño origen:** Sin título.fig + figma-to-html.zip (export user 2026-04-25)
**Implementación:** frontend/components/auth/login-split.tsx (350 LOC)
**Documentación maestra:** [R002_DOSSIER.md](https://github.com/TrainingView/frontend/blob/destrozos_marti/docs/R002_DOSSIER.md)

**Estado avance:** 🟢 OK (frontend done, backend pending T02-T05).
```

### TV-R002-US01 (User Story)

```
**Descripción funcional**
Como usuario nuevo o existente quiero iniciar sesión en TrainingView con email+password o SSO (Google / Apple / Microsoft) y que mi idioma + intención inicial (atleta/profesional/empresa) queden persistidos.

**Gherkin:**
```gherkin
Scenario: Login OK email/password
  Given un usuario en /login (R002.C001)
  When introduce un email válido y password no vacía
  And selecciona el tab "Profesional"
  And click "Iniciar sesión"
  Then POST /api/auth/login responde 200 con user+token
  And users.initial_intent = 'pro' en BBDD
  And el cliente persiste cookie auth y redirige a /inicio

Scenario: Login error wrong credentials
  Given un usuario en /login
  When introduce email "wrong@x.com"
  And submit
  Then POST /api/auth/login responde 401 con error="invalid_credentials"
  And el frontend muestra Alert tone=danger con copy i18n del locale activo
  And NO se filtra si la cuenta existe o no

Scenario: Login bloqueado tras 3 fallos
  Given el usuario fallar 3 veces login en 5min
  When intenta de nuevo
  Then la respuesta es 429 con retry_after_seconds=900
  And se muestra "Cuenta bloqueada temporalmente"

Scenario: Login con 2FA
  Given un usuario con 2FA activado (email "2fa@x.com")
  When submit con credenciales correctas
  Then la respuesta tiene requires_2fa=true
  And el cliente router.push("/login/2fa?challenge=<access>")

Scenario: SSO Microsoft
  Given un usuario en /login
  When click "Continuar con Microsoft"
  Then POST /api/auth/sso/start con provider='microsoft', intent='login'
  And el cliente redirige a redirect_url (login.microsoftonline.com OAuth)
  And el callback `/api/auth/sso/callback` valida state CSRF + crea/login user

Scenario: Cambio de idioma
  Given el usuario en /login con cookie tv_locale=es
  When abre LocaleSwitcher y selecciona "English"
  Then la cookie tv_locale=en se persiste 1 año
  And document.documentElement.lang="en"
  And todo el copy del Login se re-renderiza en EN sin reload

Scenario: Intent tabs persisten
  Given el usuario en /login
  When click tab "Empresa"
  And submit con credenciales
  Then la request login incluye initial_intent='business'
  And users.initial_intent='business' tras commit BBDD
```

**AC adicionales:**
- WCAG 2.1 AA contraste primary text ≥ 4.5:1, UI ≥ 3:1
- Focus-visible visible en todos los interactivos
- aria-invalid + role=alert en errores form
- Token-compliant 100% (sin hardcodes hex/rgb)
- 7 locales: es / en / ca / fr / de / it / pt
- Pre-commit hook `tokens:audit` pasa sin errores
- Test E2E TV-R002-T06 verde

**Dependencies:** TV-R002-T01 (frontend) bloquea TV-R002-T06 (E2E). TV-R002-T02 (backend API) bloquea TV-R002-T01. TV-R002-T05 (SQL) bloquea TV-R002-T02.
```

### TV-R002-T01 (Frontend UI)

```
**Implementación:** ✅ done 2026-04-25.

**Archivos creados/modificados:**
- `frontend/components/auth/login-split.tsx` (NEW · 350 LOC)
- `frontend/components/auth/locale-switcher.tsx` (NEW)
- `frontend/lib/i18n/{locales.ts, provider.tsx, dictionaries/auth.ts}` (NEW)
- `frontend/app/(auth)/login/page.tsx` (replaces with LoginSplit)
- `frontend/components/ui/{social-button,password-field,alert,form-field}.tsx` (extended)
- `frontend/components/providers.tsx` (LocaleProvider integration)

**Skills:** /ui-ux-pro-max + /impeccable + /frontend-design + /brand-guidelines + /i18n-localization + /auth-implementation-patterns

**AC verificación:**
- [ ] http://localhost:3100/login carga split-screen sin console errors
- [ ] LocaleSwitcher abre dropdown 7 idiomas
- [ ] Tabs cambian estado activo
- [ ] SSO buttons disabled durante loading otro provider
- [ ] Submit triggers MSW handler (mock convención `wrong@/blocked@/2fa@`)
- [ ] Token compliance: `npm run tokens:audit` 0 errors
- [ ] Type check: `npm run typecheck` 0 errors

**Estado avance:** 🟢 OK
```

### TV-R002-T02 (Backend API login + initial_intent)

```
**Cambio en contrato:**
```ts
// AuthLoginRequest — campos:
{
  email: string,
  password: string,
  remember: boolean,
  initial_intent?: 'athlete' | 'pro' | 'business'  // NUEVO opcional
}
```

**Backend tasks:**
1. Validar enum initial_intent en handler (Zod o pydantic equivalente)
2. Si `initial_intent` viene → UPDATE users SET initial_intent=$1 WHERE id=$auth_user_id (idempotente, se puede sobrescribir en cada login)
3. NO devolver `initial_intent` en response — es solo input
4. Logging: redact password, log email + intent + ip + ua

**Dependencies:**
- Bloqueado por TV-R002-T05 (column SQL must exist first)

**Estado avance:** 🟡 Riesgo (pending backend assignment)
```

### TV-R002-T05 (SQL migration users.initial_intent)

```sql
-- Migration: 2026_04_25_R002_initial_intent.sql

ALTER TABLE users
  ADD COLUMN initial_intent VARCHAR(16) NULL
  CHECK (initial_intent IS NULL OR initial_intent IN ('athlete', 'pro', 'business'));

CREATE INDEX idx_users_initial_intent ON users(initial_intent) WHERE initial_intent IS NOT NULL;

COMMENT ON COLUMN users.initial_intent IS
  'R002.C001 — segmento elegido en login/register. RN-A-000: NO cambia rol (todos nacen athlete), solo guía onboarding sugerido.';
```

**Rollback:**
```sql
DROP INDEX idx_users_initial_intent;
ALTER TABLE users DROP COLUMN initial_intent;
```

### TV-R002-T03 (Backend SSO Microsoft)

```
**Cambio en contrato:**
- `AuthSsoProviderSchema` añade `'microsoft'` al enum
- Endpoint `POST /api/auth/sso/start` acepta provider='microsoft'
- Endpoint `GET /api/auth/sso/callback` maneja Azure AD response

**Spec OAuth Microsoft:**
- Authorization URL: `https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize`
- Token URL: `https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token`
- Scopes: `openid email profile`
- PKCE: required (S256)
- Tenant: depende de spike SP01 (multi-tenant 'common' vs single-tenant)

**Bloqueado por:** TV-R002-T04 (Azure AD app registration), TV-R002-SP01 (decisión tenant)

**Estado avance:** 🟡 Riesgo
```

### TV-R002-T04 (Connector Microsoft Azure AD)

```
**Setup Azure AD:**
1. Portal Azure → Microsoft Entra ID → App registrations → New
2. Display name: `TrainingView Production` (otro app para staging)
3. Supported account types: depende de SP01 (recommended: common = multi-tenant + personal)
4. Redirect URI: `https://api.trainingview.com/v1/auth/sso/callback?provider=microsoft`
5. Generar `client_secret` (rotación 6 meses)
6. Persistir en Secrets Manager:
   - `AZURE_AD_CLIENT_ID`
   - `AZURE_AD_CLIENT_SECRET`
   - `AZURE_AD_TENANT_ID` (o `common`)

**Skills:** /secrets-management + /pci-compliance (no, irrelevante aquí — saltar)

**Estado avance:** 🔴 Problema (requires DevOps + decision SP01)
```

### TV-R002-T06 (E2E Playwright)

```typescript
// frontend/tests/e2e/r002-login.spec.ts

import { test, expect } from '@playwright/test';

test.describe('R002.C001 Login', () => {
  test('login OK redirects /inicio', async ({ page }) => {
    await page.goto('/login');
    await page.fill('[data-component-id="CMP-R002.C001-AUTH-EmailField"]', 'test@x.com');
    await page.fill('[data-component-id="CMP-R002.C001-AUTH-PasswordField"]', 'password123');
    await page.click('[data-component-id="CMP-R002.C001-AUTH-SubmitButton"]');
    await expect(page).toHaveURL(/\/inicio/);
  });

  test('login wrong credentials shows error', async ({ page }) => {
    await page.goto('/login');
    await page.fill('[data-component-id="CMP-R002.C001-AUTH-EmailField"]', 'wrong@x.com');
    await page.fill('[data-component-id="CMP-R002.C001-AUTH-PasswordField"]', 'whatever');
    await page.click('[data-component-id="CMP-R002.C001-AUTH-SubmitButton"]');
    await expect(page.locator('[role="alert"]')).toContainText(/credenciales/i);
  });

  test('locale switch persists copy', async ({ page }) => {
    await page.goto('/login');
    await page.click('[data-component-id="CMP-AUTH-LocaleSwitcher"]');
    await page.click('text=English');
    await expect(page.locator('h1')).toContainText('Welcome back');
  });

  test('intent tabs change active state', async ({ page }) => {
    await page.goto('/login');
    await page.click('[data-component-id="CMP-R002.C001-AUTH-IntentTab-business"]');
    await expect(page.locator('[data-component-id="CMP-R002.C001-AUTH-IntentTab-business"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('SSO buttons disabled when loading', async ({ page }) => {
    await page.goto('/login');
    await page.click('[data-component-id="CMP-R002.C001-AUTH-SsoGoogle"]');
    await expect(page.locator('[data-component-id="CMP-R002.C001-AUTH-SsoApple"]')).toBeDisabled();
  });
});
```
```

### TV-R002-SP01 (Spike Azure AD multi-tenant)

```
**Pregunta:** ¿Microsoft SSO debe ser multi-tenant (`common`) o single-tenant?

**Trade-offs:**
| Multi-tenant `common` | Single-tenant |
|---|---|
| Permite cualquier MS personal/Workplace | Solo cuentas del tenant TrainingView |
| Onboarding más amplio (pro/business prospectos) | Más control, mejor para B2B enterprise |
| Mayor complejidad anti-fraud | Simpler verification |
| Microsoft permite app verification badge | Menos relevante |

**Recomendación preliminar:** `common` (alinea con scope SaaS global)

**Timebox:** 2 días
**Output:** decisión documentada + draft Azure AD app config para T04

**Estado avance:** 🟢 OK
```
