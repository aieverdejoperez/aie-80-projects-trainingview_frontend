# TrainingView Frontend

Web-desktop client for TrainingView. Next.js 15 App Router · TypeScript strict · Tailwind v4 · feature-first modular architecture.

## Quick start

```bash
npm install
cp .env.example .env.local        # adjust NEXT_PUBLIC_MOCK_API if you want to hit the real backend
npm run dev                       # http://localhost:3100 (Turbopack)
```

Most useful scripts:

```bash
npm run dev                       # dev server, port 3100
npm run build                     # next build
npm run typecheck                 # tsc --noEmit
npm run lint                      # biome check
npm run test                      # vitest run (unit)
npm run test:watch                # vitest watch
npm run test:coverage             # v8 coverage report
npm run test:e2e                  # playwright
npm run tokens:audit              # design-token compliance (new arch)
npm run boundaries:audit          # architectural boundaries (new arch)
npm run audit:all                 # tokens + boundaries + typecheck + lint
npm run audit:legacy              # same audits across legacy code (burndown)
```

## Architecture

The codebase is undergoing a feature-first migration. Two surfaces coexist:

```
frontend/
├── app/                          Next.js App Router — thin route orchestrators
├── features/                     ⭐ New bounded-context modules (canonical going forward)
│   └── auth/                     Reference implementation
├── shared/                       ⭐ Cross-feature primitives, design system, analytics
│   ├── design/                   Tokens (TS) + DESIGN.md contract + global.css coordination
│   ├── ui/                       Primitives (Button, Input, Card, Text, Spinner, Label) + composites (FormField)
│   ├── analytics/                Typed event registry + adapters (PostHog, GA4, debug)
│   ├── forms/                    useTypedForm — single entry to react-hook-form
│   ├── utils/                    cn (clsx + tailwind-merge)
│   └── types/                    Cross-feature type aliases
├── html-to-trainingview/         ⭐ Airlock for raw HTML/CSS drops to be adapted to the design system
├── components/                   ⏳ Legacy — being migrated into features/ + shared/ui/
├── lib/                          ⏳ Legacy — same
└── tests/
    ├── e2e/                      Playwright
    └── shared/                   Vitest setup + renderWithProviders helper
```

### Architectural rules (enforced by CI)

| Rule | Where | Enforcement |
|---|---|---|
| Tokens-only styling on new code | `features/`, `shared/` | `npm run tokens:audit` blocks on any hex literal |
| No cross-feature imports | `features/X` cannot import `features/Y` | `npm run boundaries:audit` blocks |
| No raw `<button>` / `<input>` | Outside their `shared/ui/primitives/` primitive | `npm run boundaries:audit` blocks |
| No direct `useForm` from react-hook-form | Outside `shared/forms/use-typed-form.ts` | `npm run boundaries:audit` blocks |
| Every interactive primitive emits a typed event | Button requires `eventId: EventId` | TypeScript type system |

Read [`shared/design/DESIGN.md`](./shared/design/DESIGN.md) for the visual contract and [`shared/analytics/ANALYTICS.md`](./shared/analytics/ANALYTICS.md) for the event taxonomy.

## Backend integration

The backend lives at `../backend/` (`.NET 10`, two hosts: `AppApi` on `localhost:5174`, `BackofficeApi` on `localhost:5274`, both prefixed `/api/v1/`). Endpoints not yet implemented in real modules are transport-only mocks per [`../backend/docs/skills/transport-mock-endpoints/SKILL.md`](../backend/docs/skills/transport-mock-endpoints/SKILL.md).

| Mode | Behavior |
|---|---|
| `NEXT_PUBLIC_MOCK_API=true` (default dev) | MSW intercepts every fetch. Backend can be down. |
| `NEXT_PUBLIC_MOCK_API=false` | Requests reach the real backend at `NEXT_PUBLIC_API_BASE_URL` |

Contract pattern: every backend call goes through `lib/api/contracts/<feature>.contract.ts` (legacy) or `features/<feature>/api/contracts.ts` (new). Components never call `fetch` or `ky` directly.

## Adding a new feature

1. Create `features/<feature>/` with the standard layout (`api/`, `components/`, `pages/`, `index.ts`).
2. Compose from `@/shared/ui` primitives.
3. Drive forms with `useTypedForm` from `@/shared/forms`.
4. Register events in `shared/analytics/events.ts`; tag every `<Button>` with its `eventId`.
5. Wire the route from `app/(group)/<route>/page.tsx` by importing the feature's `Page` component.
6. Add a unit test under `features/<feature>/tests/` covering happy path + a key error state.

`features/auth/` is the reference. Copy its shape.

## Importing raw HTML

Drop the HTML in `html-to-trainingview/_inbox/` and ask the AI assistant to adapt it. The assistant maps colors to tokens, swaps HTML elements for `@/shared/ui` primitives, registers any missing analytics events, and produces the target React component in the matching feature folder. Full rules in [`html-to-trainingview/README.md`](./html-to-trainingview/README.md).

## Routes

**Public** (no auth):

- `/` Landing
- `/login`, `/register`, `/recovery`
- `/login/magic-link`, `/login/2fa`, `/register/form`, `/register/verify`, `/recovery/confirm`
- `/logout` (server route — clears cookie, redirects to `/?logout=1`)

**Protected** (middleware redirects to `/login`):

- `/inicio`, `/feed`, `/mensajes`
- `/planning/*`, `/monitoring/*`, `/social-training/*`
- `/negocio/*`, `/train-link/*`, `/marketplace`
- `/settings/*`, `/perfil/*`

**Backoffice** (operator-only):

- `/admin/*` — auth-admin gated

## Stack

Next.js 15 · React 19 · TypeScript strict · Tailwind v4 (`@theme` directive, OKLCH colors) · TanStack Query · Zustand · nuqs · Zod · react-hook-form · ky · MSW · next-intl · Radix Primitives · class-variance-authority · lucide-react · Biome · Husky · Vitest · Playwright.

## CI

GitHub Actions workflow in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs typecheck, lint, both audits, and unit tests on every push and PR. Pre-commit (lint-staged) and pre-push hooks under `.husky/` mirror what CI enforces so failures surface locally.

## Further reading

- [`shared/design/DESIGN.md`](./shared/design/DESIGN.md) — design system contract.
- [`shared/analytics/ANALYTICS.md`](./shared/analytics/ANALYTICS.md) — event taxonomy.
- [`features/auth/README.md`](./features/auth/README.md) — feature migration status.
- [`html-to-trainingview/README.md`](./html-to-trainingview/README.md) — HTML import workflow.
- [`docs/BRAND_SYSTEM.md`](./docs/BRAND_SYSTEM.md) — 19 brand themes + rationale.
- [`docs/THEME_TOKEN_COMPLIANCE.md`](./docs/THEME_TOKEN_COMPLIANCE.md) — what `tokens:audit` enforces.
- [`docs/ROUTES.md`](./docs/ROUTES.md) — public vs protected route matrix.
- [`docs/SECURITY_PROTOCOL.md`](./docs/SECURITY_PROTOCOL.md) — security scanning workflow.
- [`../backend/CLAUDE.md`](../backend/CLAUDE.md) — backend doctrine.
- [`../backend/docs/skills/transport-mock-endpoints/SKILL.md`](../backend/docs/skills/transport-mock-endpoints/SKILL.md) — how backend mocks are produced.
