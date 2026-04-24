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
  (auth)/          → login, register, recovery, 2fa — público
  (app)/           → home + todas las rutas protegidas (middleware)
components/
  auth/ nav/ ui/   → by domain
lib/
  api/
    client.ts            → ky wrapper
    contracts/<r>.ts     → Zod schemas + fetch functions
    mocks/               → MSW + fixtures
  auth/
    session.ts           → cookie helpers (mock)
    store.ts             → Zustand
docs/
  registry.json          → SSoT
  FRONTEND_ID_SCHEMA.md  → naming convention
  FRONT_API_CONTRACTS.md → detalle contratos
```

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
