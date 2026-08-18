# TrainingView · Analytics Layer

Contract for every interaction that produces a measurable signal. Strings are not allowed at call sites; every emission must reference an entry in [`events.ts`](./events.ts).

## Doctrine

- **Tracking is mandatory and uniform.** Every interactive primitive (Button, Link, FormField submit, NavItem) is wired to `useTrack()` via the typed `eventId` prop.
- **Consent gates everything except `necessary`.** Login/logout audit events fall under `necessary` and are emitted unconditionally; `analytics` and `marketing` require user opt-in.
- **One pipeline, many adapters.** Events queue locally, flush in batches, and fan out to whatever destination adapters are registered (console in dev, PostHog/GA4/Segment in prod). Components never call adapters directly.
- **Backwards-compatible by construction.** Removing an event is a TypeScript deletion; CI reports orphaned call sites. Renaming is a single change in `events.ts` with TS guiding every caller.

## Files

| File | Role |
|---|---|
| [`events.ts`](./events.ts) | Typed registry. `EventId` union derives from this object. Every event documented with `category`, `description`, optional `props` shape. |
| [`use-track.ts`](./use-track.ts) | React hook returning a stable `track` callback. Use this inside components. |
| [`track.ts`](./track.ts) | Imperative function — same semantics, usable outside React. |
| [`context.ts`](./context.ts) | Resolves automatic metadata (route, theme, viewport, locale, session id, device id) attached to every emission. |
| [`consent.ts`](./consent.ts) | Reads/writes the `tv_consent` cookie. Three categories: `necessary` / `analytics` / `marketing`. |
| [`batch.ts`](./batch.ts) | Queue + flush. Flushes every 5 s, on `pagehide`, on `visibilitychange:hidden`, or when 200 events accumulate. |
| [`types.ts`](./types.ts) | Shared payload + adapter types. |
| [`adapters/debug.ts`](./adapters/debug.ts) | Console adapter used in dev. |
| `adapters/posthog.ts` | Removed in TV-539 (dep `posthog-js` no instalada; analytics PostHog se reintroduce con ticket dedicado cuando PostHog vuelva a roadmap). |
| `adapters/ga4.ts` | Pending — PR #5b. |

## How a Button emits

```tsx
<Button variant="primary" eventId="auth.login.submit">Iniciar sesión</Button>
```

On click, `Button` resolves the registered spec, checks consent for its `category`, builds the context, and enqueues:

```json
{
  "id": "auth.login.submit",
  "ctx": {
    "ts": 1726835842121,
    "route": "/login",
    "theme": "signature",
    "viewport": { "w": 1440, "h": 900 },
    "locale": "es",
    "sessionId": "f3e7…",
    "deviceId": "9c11…"
  },
  "props": { "variant": "primary", "size": "md", "method": "password" }
}
```

Five seconds later (or sooner if the page unloads) the queue flushes through every registered adapter.

## Adding a new event

1. Pick the `eventId` following `<domain>.<feature>.<action>` (lowercase, dot-separated).
2. Add it to `events.ts` with `category`, `description`, and a `props` schema sketch if the event carries data.
3. Use it at the call site (`<Button eventId="…" />` or `track('…')`). TS autocompletes; CI fails if the id is not registered.
4. If the event is high-volume (e.g. firing on scroll), document a debounce strategy here so future readers do not introduce regressions.

## Errores de runtime (`app.error.boundary`)

Los error boundaries (`app/error.tsx`, `app/global-error.tsx`, en las dos apps) NO emiten
eventos de dominio: usan `reportClientError()` de [`shared/observability`](../observability/),
que emite **`app.error.boundary`** y además escribe en consola (también en producción) y
manda el reporte a `POST /api/client-error` → logs del servidor.

- Categoría **`necessary`**: es logging operativo por interés legítimo, no perfilado. Un
  error tiene que dejar rastro aunque el usuario rechace la analítica.
- El payload pasa por `shared/observability/redact.ts`: sin emails, sin JWT/Bearer, sin
  query strings (un magic-link vive ahí), sin blobs opacos ni runs de dígitos. La ruta va
  como pathname puro y el stack solo viaja por el beacon, no por el evento.
- **Nunca** reutilices un evento de dominio para reportar un error genérico. Hasta esta
  rama el boundary raíz emitía `auth.login.error` con `reason: 'invalid_credentials'` para
  cualquier fallo de la app: contaminaba la métrica de login y ocultaba los errores reales.

## Adapters

Register an adapter at app boot, typically in the root provider:

```ts
import { registerAdapter } from '@/shared/analytics'
import { debugAdapter } from '@/shared/analytics/adapters/debug'

if (typeof window !== 'undefined') {
  registerAdapter(debugAdapter)
}
```

> El adapter de PostHog fue removido en TV-539. Cuando se reintroduzca, registrar siguiendo el mismo patrón.

Adapter contract:

```ts
type EventAdapter = (events: EventPayload[]) => void
```

Adapters MUST be non-blocking and MUST NOT throw upstream — failures swallowed and logged in dev.

## Categories

| Category | When | Examples |
|---|---|---|
| `necessary` | Auth, security audit, billing-impacting actions | login, logout, password change, account delete |
| `analytics` | Product-usage insight | onboarding step, feature toggle, profile save |
| `marketing` | Funnel attribution, growth | landing CTAs, pricing plan select, marketplace purchase |

When in doubt, default to `analytics`. Promote to `necessary` only when the event powers a regulatory/legal audit; promote to `marketing` only when the data feeds growth attribution.

## Consent UI

The cookie banner (pending in a separate PR) calls `grant(['analytics', 'marketing'])` based on user choice. Before the banner ships, dev mode defaults to permissive (everything fires); production mode defaults to restrictive (only `necessary` fires).

## Audit

Pending CI checks (PR #6):

- `scripts/audit-events.mjs` — scans `Events` object, fails if any event is referenced at zero call sites (orphan) or referenced at a call site but missing from `events.ts` (TS catches the latter, this verifies dynamic call paths).
- `scripts/audit-event-coverage.mjs` — ensures every interactive primitive (Button, FormField submit) on every route emits at least one event.
