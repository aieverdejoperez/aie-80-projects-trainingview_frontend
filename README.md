# TrainingView Frontend

Web-desktop application for TrainingView — Next.js 15 · TypeScript strict · Tailwind 4 · API-ready architecture.

## Doctrina de desarrollo (resumen)

1. **API-ready desde día 1.** Ningún mock vive dentro de un componente. Cada componente llama a una función de `lib/api/contracts/*.contract.ts`, que define su request/response con Zod y resuelve contra MSW en desarrollo. Cambiar a backend real = apagar MSW.
2. **Trazabilidad Figma → Front → JIRA.** Cada frame de Figma tiene un ID (`R01.C01`). Todo artefacto deriva: página (`PAGE-R01.C01-*`), componentes (`CMP-R01.C01-AUTH-*`), endpoints (`API-POST-auth-login`), DTOs, mocks, flows, issue. Registro central: [`docs/registry.json`](./docs/registry.json).
3. **Default entry = Home.** En dev, arrancar la app sin ruta específica lleva a `/` (Home), no a `/login`. Logout → `/login`. Ciclo completo simulado con mock auth que acepta cualquier email + password válido por formato. Regla completa en la memoria del proyecto (`feedback_dev_auth_ux.md`).
4. **Web-desktop only en este sprint.** Mobile queda fuera de alcance.

## Comandos

```bash
npm install              # primera vez
npm run dev              # desarrollo en http://localhost:3100
npm run build            # build prod
npm run typecheck        # tsc --noEmit
npm run lint             # biome check
npm run lint:fix         # biome check --write
npm run test             # vitest
npm run test:e2e         # playwright
```

## Estructura

```
app/
  (landing)/       → / Landing público R001.C001 (Home público)
  (auth)/          → login, register, recovery, 2fa — público
  (app)/           → /inicio + todas las rutas protegidas (middleware)
  logout/          → /logout route.ts (server-side cookie clear + redirect)
components/
  landing/         → Landing public components (Hero, Features, Footer, …)
  auth/            → auth forms
  nav/             → AppShell, Sidebar, Header, overlays
  ui/              → primitives (Button, Input, …)
  dashboard/       → StatCard, WidgetCard
lib/
  api/
    client.ts            → ky wrapper
    contracts/<r>.ts     → Zod schemas + fetch functions
    mocks/               → MSW + fixtures
  auth/
    session.ts           → cookie helpers (mock)
    store.ts             → Zustand
  nav/
    config.ts            → NAV tree tipado + buildCrumb
  theme/
    themes.ts            → 8 brand themes + applyTheme
docs/
  registry.json          → SSoT (v0.4.0)
  FRONTEND_ID_SCHEMA.md  → naming convention
  FRONT_API_CONTRACTS.md → detalle contratos + /logout server route
  JIRA_TASK_SPEC.md      → plantillas y estados Jira
```

## Rutas

**Públicas** (no requieren auth):
- `/` — Landing R001.C001 (Hero + Features + CTAs)
- `/login`, `/register`, `/recovery` — Auth forms
- `/login/magic-link`, `/login/2fa`, `/register/form`, `/register/verify`, `/recovery/confirm`
- `/logout` — server route: limpia cookie + redirect a `/?logout=1`

**Protegidas** (middleware redirige a `/login` si no auth):
- `/inicio` — Home Dashboard (R07)
- `/feed`, `/mensajes`, `/planning/*`, `/monitoring/*`, `/social-training/*`, `/negocio/*`, `/train-link/*`, `/marketplace`, `/settings/*`, `/perfil/*` — **stubs pendientes fases siguientes**

## Flujo auth end-to-end

1. **Primera visita** → middleware seed `tv_mock_auth=true` → redirect a `/inicio` (Dashboard).
2. **Logout** (botón Cerrar sesión) → `/logout` route → cookie=false → `/?logout=1` → Landing.
3. **Landing** → "Iniciar sesión" → `/login` → submit → `/inicio`.
4. **Landing** → "Empieza gratis" → `/register` → flujo registro → `/inicio`.

Ver [`docs/FRONTEND_ID_SCHEMA.md`](./docs/FRONTEND_ID_SCHEMA.md) y `feedback_dev_auth_ux.md` (memoria proyecto) para detalle.

## Stack

- **Next.js 15** App Router + **TypeScript** strict + **Tailwind 4**
- **TanStack Query** (server state) · **Zustand** (client state) · **nuqs** (URL state)
- **Zod** (validation/DTOs) · **react-hook-form** (forms) · **ky** (HTTP)
- **MSW** (mock at network level) · **next-intl** (i18n)
- **Radix Primitives** + **class-variance-authority** + **lucide-react** (UI)
- **Biome** (lint + format) · **Husky** + **commitlint**
- **Vitest** + **Testing Library** (unit) · **Playwright** (E2E)

## Ramas

- `main` — release. Merge solo desde PR aprobado.
- `destrozos_marti` — rama de Martí. Trabajo en curso.

## Documentación relacionada

- [`docs/FRONTEND_ID_SCHEMA.md`](./docs/FRONTEND_ID_SCHEMA.md) — naming convention completo.
- [`docs/FRONT_API_CONTRACTS.md`](./docs/FRONT_API_CONTRACTS.md) — contratos activos + pendientes.
- `../TrainingView_Frontend_Registry.xlsx` — registro operativo (sincronizado con `docs/registry.json`).
- Confluence `trainingview.atlassian.net` — espejo pulido para stakeholders (auto-sync via CI).
