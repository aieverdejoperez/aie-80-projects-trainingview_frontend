# Frontend de TrainingView

Cliente web-desktop de TrainingView. Next.js 15 App Router · TypeScript estricto · Tailwind v4 · arquitectura modular feature-first con split view/container y vertical slicing de `api/`.

## Arranque rápido

```bash
npm install
cp .env.example .env.local        # ajusta NEXT_PUBLIC_MOCK_API si quieres tirar del backend real
npm run dev                       # http://localhost:3100 (Turbopack)
```

Scripts más usados:

```bash
npm run dev                       # servidor dev, puerto 3100
npm run build                     # next build
npm run typecheck                 # tsc --noEmit
npm run lint                      # biome check
npm run test                      # vitest run (unit)
npm run test:watch                # vitest watch
npm run test:coverage             # informe de cobertura v8
npm run test:e2e                  # playwright
npm run tokens:audit              # compliance design-tokens (arquitectura nueva)
npm run boundaries:audit          # boundaries arquitectónicos (arquitectura nueva)
npm run audit:all                 # tokens + boundaries + typecheck + lint
npm run audit:legacy              # mismas auditorías sobre código legacy (burndown)
```

## Arquitectura

El código está en migración feature-first. Coexisten dos superficies:

```
frontend/
├── app/                          Next.js App Router — orquestadores delgados de ruta
├── features/                     ⭐ Módulos por bounded-context (canónico)
│   ├── auth/                     Referencia de implementación (login, magic-link, recovery migrados)
│   ├── account/                  Settings (contracts + mocks listos, UI legacy)
│   ├── admin/                    Backoffice (contracts + mocks listos, UI legacy)
│   ├── onboarding/               Onboarding multi-step (contracts + mocks listos, UI legacy)
│   ├── r012-siku/                SIKU AI (contracts listos)
│   ├── r013/                     Planning (contracts listos)
│   └── user-profile/             Perfil público (contracts listos)
├── shared/                       ⭐ Primitivas, design-system y analytics cross-feature
│   ├── design/                   Tokens (TS) + DESIGN.md (contrato visual) + coord. global.css
│   ├── ui/                       Primitivas (Button, Input, Card, Text, Spinner, Label, Alert) + compositos (FormField)
│   ├── analytics/                Registro tipado de eventos + adapters (PostHog, GA4, debug)
│   ├── forms/                    useTypedForm — única entrada a react-hook-form
│   ├── utils/                    cn (clsx + tailwind-merge)
│   └── types/                    Tipos cross-feature
├── html-to-trainingview/         ⭐ Airlock para drops de HTML/CSS crudo a adaptar
├── components/                   ⏳ Legacy — migrándose a features/ + shared/ui/
├── lib/                          ⏳ Legacy — igual
└── tests/
    ├── e2e/                      Playwright
    └── shared/                   Setup de Vitest + helper renderWithProviders
```

### Patrón canónico por feature (vertical slicing + view/container split)

Cada feature sigue esta estructura:

```
features/<feature>/
├── api/
│   ├── contracts/<endpoint>.contract.ts    Esquema Zod + función tipada (1 archivo por endpoint)
│   ├── mocks/<endpoint>.handlers.ts        Handler MSW + fixtures JSON
│   └── queries/use-<thing>.ts              Hooks TanStack (queries + mutations)
├── components/
│   ├── <screen>-view.tsx                   Visual puro — props in / events out
│   └── <screen>-container.tsx              Wiring de queries/mutations + estado
├── pages/<screen>-page.tsx                 Composición a nivel de ruta
├── store.ts                                Estado local feature (Zustand)
└── index.ts                                Barrel público
```

**Por qué split view/container:** un re-export desde Figma toca solo el `*-view.tsx`. Container, hooks, contracts y tests sobreviven a rediseños.

### Reglas arquitectónicas (CI las bloquea)

| Regla | Dónde | Enforcement |
|---|---|---|
| Solo tokens (sin hex literales, sin sombras hardcoded) | `features/`, `shared/` | `npm run tokens:audit` bloquea |
| Sin imports cross-feature | `features/X` no puede importar de `features/Y` | `npm run boundaries:audit` bloquea |
| Sin `<button>` / `<input>` raw | Fuera de las primitivas en `shared/ui/primitives/` | `npm run boundaries:audit` bloquea |
| Sin `useForm` directo de react-hook-form | Fuera de `shared/forms/use-typed-form.ts` | `npm run boundaries:audit` bloquea |
| Cada primitiva interactiva emite evento tipado | Button requiere `eventId: EventId` | TypeScript |
| `*-view.tsx` no importa de `api/` (B8) | Cualquier view | `npm run boundaries:audit` bloquea |

Lee [`shared/design/DESIGN.md`](./shared/design/DESIGN.md) para el contrato visual y [`shared/analytics/ANALYTICS.md`](./shared/analytics/ANALYTICS.md) para la taxonomía de eventos.

## Integración con backend

El backend vive en `../backend/` (`.NET 10`, dos hosts: `AppApi` en `localhost:5174`, `BackofficeApi` en `localhost:5274`, ambos prefijados `/api/v1/`). Los endpoints aún no implementados como módulos reales son mocks transport-only según [`../backend/docs/skills/transport-mock-endpoints/SKILL.md`](../backend/docs/skills/transport-mock-endpoints/SKILL.md).

| Modo | Comportamiento |
|---|---|
| `NEXT_PUBLIC_MOCK_API=true` (default dev) | MSW intercepta cada fetch. El backend puede estar caído. |
| `NEXT_PUBLIC_MOCK_API=false` | Las peticiones llegan al backend real en `NEXT_PUBLIC_API_BASE_URL` |

Patrón de contracts: cada llamada al backend pasa por `features/<x>/api/contracts/<endpoint>.contract.ts` (canónico) o `lib/api/contracts/<feature>.contract.ts` (legacy). Los componentes nunca llaman `fetch` o `ky` directamente.

## Workflow de Git (frontend)

Desde 2026-05-25 el frontend trabaja directo a `main` (sin escala en staging):

```text
task/TV-NNN_<slug>  ──merge --squash──>  main  ──>  Deploy PRO
```

1. Crear `task/TV-NNN_<slug>` desde `main` actualizada.
2. Trabajar + commits con `user.name="Carles Siles"` + email de noreply de GitHub.
3. Pre-push verde (`audit:all` + `vitest`).
4. Checkout `main`, `git pull --ff-only origin main`, `git merge --squash task/TV-NNN_<slug>`, commit, push.

El staging queda solo para emergencias o features grandes que requieran QA prolongado. Backend mantiene su propio flujo (Pedro decide los merges).

### Convención de nombres de commits + tickets

- Prefijo obligatorio: `frontend:` o `backend:`
- Cuando aplica a una ruta concreta, incluye el path completo en inglés: `frontend: /login/2fa migrar a view/container (TV-549)`
- Descripciones y títulos en español; URLs e identificadores en inglés.

## Añadir una feature nueva

1. Crear `features/<feature>/` con el layout estándar (`api/contracts/`, `api/mocks/`, `api/queries/`, `components/`, `pages/`, `index.ts`).
2. Definir contracts Zod por endpoint, alineados con paths reales del backend (sin el prefijo `/api/v1`, lo añade `apiClient`).
3. Crear MSW handlers realistas en `api/mocks/` para desarrollo offline.
4. Crear view + container por pantalla (split obligatorio).
5. Componer desde primitivas `@/shared/ui`.
6. Forms con `useTypedForm` de `@/shared/forms`.
7. Registrar eventos en `shared/analytics/events.ts`; etiquetar cada `<Button>` con su `eventId`.
8. Cablear la ruta desde `app/(group)/<route>/page.tsx` importando el `Page` de la feature.
9. Test unit en `features/<feature>/components/<screen>-view.test.tsx` (props mock, sin MSW, sin red).

`features/auth/` (login, magic-link, recovery) es la referencia viva. Copia su forma.

## Importar HTML crudo

Deja el HTML en `html-to-trainingview/_inbox/` y pide al asistente AI que lo adapte. El asistente mapea colores a tokens, sustituye elementos HTML por primitivas de `@/shared/ui`, registra eventos analytics que falten y produce el componente React en la feature destino. Reglas completas en [`html-to-trainingview/README.md`](./html-to-trainingview/README.md).

## Rutas

**Públicas** (sin auth):

- `/` Landing
- `/login`, `/register`, `/recovery`
- `/login/magic-link`, `/login/2fa`, `/register/form`, `/register/verify`, `/recovery/confirm`
- `/logout` (server route — borra cookies, redirige a `/?logout=1`)

**Protegidas** (middleware redirige a `/login`):

- `/inicio`, `/feed`, `/mensajes`
- `/planning/*`, `/monitoring/*`, `/social-training/*`
- `/negocio/*`, `/train-link/*`, `/marketplace`
- `/settings/*`, `/perfil/*`

**Backoffice** (solo operadores):

- `/admin/*` — gated por auth-admin

## Stack

Next.js 15 · React 19 · TypeScript estricto · Tailwind v4 (`@theme` directive, colores OKLCH) · TanStack Query · Zustand · nuqs · Zod · react-hook-form · ky · MSW · next-intl · Radix Primitives · class-variance-authority · lucide-react · Biome · Husky · Vitest · Playwright.

## CI

Workflow de GitHub Actions en [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) corre typecheck, lint, ambas auditorías y tests unit en cada push y PR. Pre-commit (lint-staged) y pre-push hooks en `.husky/` replican lo que CI valida, así los fallos saltan en local.

## Lectura adicional

- [`CONTRIBUTING.md`](./CONTRIBUTING.md) — workflow de ingeniería + checklist de PR.
- [`CLAUDE.md`](./CLAUDE.md) — doctrina frontend (SSoT).
- [`shared/design/DESIGN.md`](./shared/design/DESIGN.md) — contrato del design system.
- [`shared/analytics/ANALYTICS.md`](./shared/analytics/ANALYTICS.md) — taxonomía de eventos.
- [`features/auth/README.md`](./features/auth/README.md) — estado de migración del feature auth.
- [`html-to-trainingview/README.md`](./html-to-trainingview/README.md) — workflow de import HTML.
- [`docs/BRAND_SYSTEM.md`](./docs/BRAND_SYSTEM.md) — 19 temas de marca + rationale.
- [`docs/THEME_TOKEN_COMPLIANCE.md`](./docs/THEME_TOKEN_COMPLIANCE.md) — qué valida `tokens:audit`.
- [`docs/ROUTES.md`](./docs/ROUTES.md) — matriz rutas públicas vs protegidas.
- [`docs/SECURITY_PROTOCOL.md`](./docs/SECURITY_PROTOCOL.md) — workflow de scanning de seguridad.
- [`../backend/CLAUDE.md`](../backend/CLAUDE.md) — doctrina backend.
- [`../backend/docs/skills/transport-mock-endpoints/SKILL.md`](../backend/docs/skills/transport-mock-endpoints/SKILL.md) — cómo se producen los mocks del backend.
