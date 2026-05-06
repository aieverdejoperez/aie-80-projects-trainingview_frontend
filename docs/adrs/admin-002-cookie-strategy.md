# ADR admin-002 · Cookie strategy + step-up auth + logout cross-subdomain

**Status:** Accepted · 2026-05-04
**Deciders:** Carles Siles (CTO Frontend), Pedro González (Backend)

## Contexto

Q&A old (línea 29669) establece SSO total cross-subdomain: cookie JWT en `domain=.trainingview.com` válida para `app.trainingview.com`, `admin.trainingview.com`, `partner.trainingview.com`, etc. Logout desde cualquier subdomain revoca refresh token global. Step-up auth opcional al entrar a admin (re-2FA sin invalidar sesión global).

Esta decisión choca con dev path-based local (`localhost:3100/admin/*`) donde no hay subdomain ni HTTPS.

## Decisión

**Producción/staging:**
- Cookie auth `tv_session` (HttpOnly · Secure · SameSite=Lax · `domain=.trainingview.com`).
- Cookie 2FA verified `tv_2fa_admin` (HttpOnly · Secure · SameSite=Strict · `domain=admin.trainingview.com`) → válida solo en subdomain admin para forzar step-up.
- Logout cualquier subdomain → POST `/api/v1/auth/logout` revoca refresh token global → cookies `tv_session` + `tv_2fa_admin` clear.

**Dev local:**
- Cookie auth `tv_mock_auth` (existente · path `/`) reutilizada.
- Cookie nueva `tv_admin_mock` (path `/admin`) con valor JSON `{role, twoFactorVerified, expiresAt}` para mockear sesión admin completa SIN backend.
- NO `domain=` setting en dev (sirve solo a localhost).

**Step-up auth (admin):**
- Si user llega a `/admin/*` con `tv_session` válida pero SIN `tv_2fa_admin` → middleware redirect `/admin/login/2fa?stepUp=true&continue=<encoded path>`.
- Tras 2FA OK → cookie `tv_2fa_admin` con TTL 8h sliding.
- Acción sensible (impersonate, RGPD anonymize, refund manual >100€, key reset) → re-step-up TTL 5min cookie `tv_admin_step_up_action`.

## Estructura cookie dev mock

```ts
// tv_admin_mock JSON value
{
  user: {
    id: 'mock-super-admin-uuid',
    email: 'super.admin@trainingview.test',
    role: 'super_admin',
    name: 'Super Admin'
  },
  twoFactorVerified: true,
  expiresAt: '2026-05-05T00:00:00Z'
}
```

Encoded como `encodeURIComponent(JSON.stringify(...))`. Middleware lee y parsea. Sin firma — solo dev. En staging/prod es JWT real firmado HS256.

## Consecuencias

**Positivas:**
- SSO real cross-subdomain en producción (UX fluido, single login).
- Step-up sin invalidar sesión global (no fuerza re-login app principal).
- Dev local funcional sin backend (reutiliza patrón cookie mock existente).

**Negativas:**
- Dos cookies (sesión + 2FA admin) requieren manejo coordinado en logout.
- Riesgo XSS en admin → mitigado HttpOnly + CSP estricto.
- Cookie cross-subdomain expone surface attack si subdomain comprometido → mitigado domain `.trainingview.com` no `.test/.dev`.

## Tests

- E2E: login app principal → visitar `/admin/*` → step-up 2FA → dashboard.
- E2E: logout admin → vuelta app principal → expulsado a `/login` (revoke global).
- Unit: middleware parsea `tv_admin_mock` correctamente · maneja JSON malformado sin crashear.
