# Contributing

Engineering workflow for the TrainingView frontend. Optimized for shipping at high velocity without compromising the design system, analytics, or accessibility contracts.

## Before you push

```bash
npm run typecheck
npm run lint
npm run tokens:audit         # new architecture must stay clean
npm run boundaries:audit     # new architecture must stay clean
npm run test
```

Husky pre-commit runs Biome + new-arch audits on staged files. Husky pre-push runs the full audit suite. Both mirror what CI enforces, so if they pass locally CI will pass.

## Branching

- `main` — protected. Only merged from approved PR.
- Feature branches — `feat/<short-description>` or your own personal branch (e.g. `carles-front`). Push freely.
- Commits — Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `perf:`). Enforced by commitlint.

## Where things go

| Need | Put it in |
|---|---|
| A new UI primitive (Button, Input, ...) | `shared/ui/primitives/` + spec in `shared/design/DESIGN.md` §2 |
| A composite of primitives | `shared/ui/composites/` |
| A feature page (login, profile, ...) | `features/<feature>/pages/<page>.tsx` |
| A feature-internal component | `features/<feature>/components/` |
| A Zod schema + typed API call | `features/<feature>/api/contracts/<endpoint>.contract.ts` (uno por endpoint) |
| A TanStack Query hook | `features/<feature>/api/queries/use-<thing>-query.ts` |
| Zustand client state | `features/<feature>/store.ts` |
| MSW mock handler | `features/<feature>/api/mocks/handlers.ts` (+ `fixtures/<n>.json` por endpoint) |
| Analytics event | `shared/analytics/events.ts` (add an entry to the typed registry) |
| Cross-feature utility | `shared/utils/` or `shared/hooks/` |
| Design token | `shared/design/tokens/<category>.ts` + `app/globals.css` `@theme` block + table in `DESIGN.md` §1 |

## Rules that the audits enforce (cannot be silenced)

1. **No hex color literals** in `features/` or `shared/`. Use `var(--color-*)`.
2. **No `<button>` HTML elements** outside `shared/ui/primitives/button.tsx`. Use `<Button>`.
3. **No `<input>` HTML elements** outside `shared/ui/primitives/input.tsx`. Use `<Input>` or `<FormField>`.
4. **No `useForm` from `react-hook-form`** outside `shared/forms/use-typed-form.ts`. Use `useTypedForm`.
5. **No cross-feature imports.** `features/X` cannot reach into `features/Y`. Use shared types or pages composition.
6. **No `app/` deep imports into `features/X/`.** Always import from the feature barrel.
7. **No `shared/` imports of `features/` or `app/`.** Shared is purely a base layer.

## Writing tests

Place tests next to the source file: `<name>.test.ts(x)`. Vitest discovers them automatically.

```ts
import { describe, expect, it } from 'vitest'
import { renderWithProviders, screen } from '@/tests/shared/render'

describe('MyComponent', () => {
  it('renders the label', () => {
    renderWithProviders(<MyComponent />)
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })
})
```

Targets:

- `shared/ui/primitives/` — ≥ 80% statement coverage, axe-clean accessibility.
- `shared/ui/composites/` — ≥ 70%.
- `features/<x>/` — ≥ 50% with happy path + main error states.
- Contracts (Zod schemas) — parse golden + parse error cases.

## Adding analytics events

1. Add the entry to `shared/analytics/events.ts`:

   ```ts
   'feature.action.event_name': {
     category: 'analytics',   // or 'necessary' / 'marketing'
     description: 'What the user just did, in one sentence.',
     props: { /* optional schema */ },
   },
   ```

2. Reference it from the call site:

   ```tsx
   <Button eventId="feature.action.event_name" eventProps={{ foo: 'bar' }}>...</Button>
   ```

   or imperatively:

   ```ts
   import { track } from '@/shared/analytics'
   track('feature.action.event_name', { foo: 'bar' })
   ```

3. TypeScript autocompletes the id; compilation fails if you typo.

## PR checklist

- [ ] `npm run audit:all` passes locally
- [ ] New components added to `shared/ui/` have a spec in `DESIGN.md` §2 and a unit test
- [ ] New features added under `features/` have a `README.md` with migration status (if applicable) and at least one test
- [ ] New analytics events added to `events.ts` with the right category
- [ ] Documentation cross-references updated when a public surface changes
- [ ] No hex literals, no raw `<button>` / `<input>`, no direct `useForm`
- [ ] Routes that render new UI declare `'use client'` only at the leaf component that actually needs interactivity

## Crear un feature nuevo (vertical slice completo)

Plantilla canónica tras TV-526 (contracts + mocks + queries por feature). Cada feature es autocontenida.

### 1. Esqueleto

```text
features/<feature>/
  api/
    contracts/
      <endpoint>.contract.ts       ← Zod request + Zod response + función tipada
      _shared.ts                   ← (opcional) enums/types compartidos entre endpoints
      index.ts                     ← barrel
    mocks/
      handlers.ts                  ← array `<feature>Handlers` exportado
      fixtures/<n>.json            ← snapshot JSON por endpoint
      index.ts                     ← `export { <feature>Handlers } from './handlers'`
    queries/
      use-<thing>-query.ts         ← TanStack useQuery
      use-<thing>-mutation.ts      ← TanStack useMutation
      index.ts                     ← barrel
  components/
    <screen>-view.tsx              ← visual puro · props in / events out · NO importa api/
    <screen>-container.tsx         ← wiring queries + state · renderiza <ScreenView .../>
  pages/<screen>-page.tsx          ← composición a nivel ruta
  store.ts                         ← zustand local al feature
  index.ts                         ← barrel público del feature
  README.md                        ← estado migración + decisiones del feature
```

### 2. Pasos

1. **Contracts** — un archivo Zod por endpoint en `api/contracts/`. Función tipada que llama a `apiClient`.
2. **Mocks** — handler MSW correspondiente en `api/mocks/handlers.ts` con fixtures en `api/mocks/fixtures/`. Exporta `<feature>Handlers` y añádelo al barrel.
3. **Queries** — hook `useQuery` / `useMutation` que consume el contrato. Una query/mutation por archivo.
4. **View** — componente puro que recibe props + emite events. Sin `useState` (lo trae el container) más allá de UI interna trivial.
5. **Container** — `'use client'`. Llama los hooks de `../api/queries`, mantiene state local, pasa todo al view.
6. **Page** — render del container desde `app/(area)/.../page.tsx`. Server component por defecto; mete `'use client'` solo donde toca interactividad.
7. **Barrel del feature** (`features/<x>/index.ts`) — exporta lo que otros features o pages puedan necesitar (típicamente solo el page-level container).
8. **Registrar handlers en MSW** — añadir `<feature>Handlers` al combinador `lib/api/mocks/handlers.ts` (hasta TV-533 que lo sustituye por wiring directo en `browser.ts`).

### 3. Reglas inviolables (audit las bloquea)

- `*-view.tsx` no importa de `api/` (propio ni ajeno). Boundaries B8.
- Componentes nunca llaman `fetch` / `ky` directo. Siempre vía contrato.
- Cero hex literales / `bg-white` / shadows hardcoded — tokens `var(--color-*)`.
- Cero `<button>` / `<input>` HTML — usar `@/shared/ui`.
- Cero `useForm` directo de RHF — usar `useTypedForm` de `@/shared/forms`.
- Cero imports cruzados entre features.
- Cada `<Button>` con `eventId` registrado en `shared/analytics/events.ts`.

### 4. Checklist al abrir PR del feature

- [ ] `npm run audit:all` verde
- [ ] Tests del view con props mocked (sin MSW, sin red, sin providers de query)
- [ ] Tests del container con MSW o hook mockeado
- [ ] Tests del contrato (parse golden + parse error)
- [ ] `README.md` del feature actualizado con estado migración
- [ ] CHANGELOG.md con entrada por ticket Jira

## Importing HTML drops

See [`html-to-trainingview/README.md`](./html-to-trainingview/README.md). Drop raw HTML in `_inbox/`, ask the AI assistant to adapt; the human reviews the diff.

## Communication with the backend

When you need a new endpoint:

1. Check the backend's [`SKILL.md`](../backend/docs/skills/transport-mock-endpoints/SKILL.md) decision flow.
2. If the endpoint exists, point your contract at it. Done.
3. If a close endpoint exists, ask the backend to extend it OR add a transport-only mock.
4. If nothing exists, ask the backend for a new mock. Do not block on real implementation — the mock unblocks UI work.

Both sides converge over time; mocks are removed when real modules land.
