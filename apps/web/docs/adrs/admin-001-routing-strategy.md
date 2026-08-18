# ADR admin-001 · Routing strategy backoffice (path-based dev · subdomain staging/prod)

**Status:** Accepted · 2026-05-04
**Deciders:** Carles Siles (CTO Frontend), Martí Verdejo (CEO)
**Supersedes:** registry.json `R-admin.C001` spike note (2026-04-26)

## Contexto

El backoffice (R025 · 19 frames) requiere acceso aislado del producto principal. PRD §22.3 + Q&A old establecen `admin.trainingview.com` como subdominio canónico. El frontend dev local (`http://localhost:3100`) no puede usar subdominios reales sin configuración manual cara (entrada en `hosts` file, certificados auto-signed).

Tres opciones se evaluaron:

1. **Subdomain en todos los entornos** (`admin.localhost:3100` dev). Replica fielmente prod pero requiere setup local cada ingeniero (entrada `hosts`, restart navegador, posibles problemas con cookies HTTPS-only).
2. **Path-based en todos los entornos** (`/admin/*` siempre). Cero setup pero NO testea host-detect middleware hasta producción · pierde el aislamiento de subdominio que prevé el PRD.
3. **Mixto**: dev path-based · staging/prod subdomain. Combina simplicidad dev + fidelidad prod con cost de un middleware con dos ramas.

## Decisión

**Opción 3 — Mixto.**

- **Dev local:** `http://localhost:3100/admin/*` (path-based · cero setup ingenieros).
- **Staging:** `https://admin.trainingview.dev` (subdomain real · proxy reverso a misma app Next.js).
- **Prod:** `https://admin.trainingview.com` (subdomain real).

Middleware Next.js (`frontend/middleware.ts`) detecta:
1. Si `pathname.startsWith('/admin')` → modo path-based dev (NO requiere host check).
2. Si `host === 'admin.trainingview.{com,dev}'` y pathname raíz `/` → reescribe internamente a `/admin/dashboard` para servir la misma rama.
3. Cualquier otra combinación con `/admin/*` desde host no-admin en staging/prod → `404` (impide acceso accidental cross-subdomain).

## Consecuencias

**Positivas:**
- Cero fricción onboarding ingeniero nuevo (clone → `npm run dev` → visitar `/admin/login`).
- Test E2E Playwright (path-based) cubre 95% lógica admin sin tocar DNS.
- Producción/staging mantiene aislamiento subdomain según PRD.

**Negativas:**
- Lógica middleware más compleja (dos ramas).
- Inconsistencia URL dev vs prod (mitigado: comentario en banner dev "modo path-based").
- Test específico host-detect requiere staging real (no aplicable localhost).

**Mitigaciones:**
- Banner dev en TopHeader admin: "Modo path-based · subdomain real solo en staging/prod" cuando `process.env.NODE_ENV !== 'production'` y `pathname.startsWith('/admin')`.
- Smoke test post-deploy staging valida acceso `https://admin.trainingview.dev/login` antes de promover a prod.

## Implementación

`frontend/middleware.ts` añade tras la lógica existente:

```ts
const ADMIN_PREFIX = '/admin';
const ADMIN_HOSTS = ['admin.trainingview.com', 'admin.trainingview.dev'];

const host = request.headers.get('host') ?? '';
const isAdminPath = pathname.startsWith(ADMIN_PREFIX);
const isAdminHost = ADMIN_HOSTS.some((h) => host === h || host.startsWith(`${h}:`));

if (isAdminHost && !isAdminPath) {
  // Subdomain hit con path != /admin/* → reescribir a /admin/<rest>
  return NextResponse.rewrite(new URL(`${ADMIN_PREFIX}${pathname}`, request.url));
}

if (isAdminPath) {
  // Validar admin role (si auth) o redirect /admin/login (si no auth) ...
}
```

Detalle completo en `frontend/middleware.ts` tras EJECUCIÓN 01.
