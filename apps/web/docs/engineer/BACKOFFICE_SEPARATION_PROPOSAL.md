# Proposal: separate public app and backoffice web

## Goal

Make the public app and the backoffice behave as distinct web applications, not as one app with an admin route.

## Current state

- The public app no longer redirects `/admin/*`.
- The backoffice has its own `apps/backoffice/` app tree and its own API contract surface.
- The public app and the backoffice do not share the same user-facing navigation or expected auth experience.

## Target state

- The public app does not expose admin navigation.
- The backoffice opens from its own URL or subdomain.
- The backoffice keeps its own environment variables and its own API base URL.
- The public app keeps only the temporary infra it needs during the transition.

## Environment split

### Root app

Keep only the variables that the public app actually consumes:

- `NEXT_PUBLIC_MOCK_API`
- `NEXT_PUBLIC_MOCK_AUTH_DEFAULT`
- `NEXT_PUBLIC_API_BASE_URL`

### Backoffice app

Move the backoffice-specific configuration to `apps/backoffice/.env.example`:

- `NEXT_PUBLIC_MOCK_API`
- `NEXT_PUBLIC_API_BASE_URL`
- `BACKOFFICE_E2E_BASE_URL`

## Proposed cleanup sequence

1. Use `apps/backoffice/.env.example` for backoffice development and E2E.
2. Keep the public app free of admin routing and backoffice-specific environment variables.
3. Ensure deployment routes the backoffice by its own host or URL.

## Rationale

- It matches the UX: a user of the public app should not think "voy a abrir el backoffice" from inside the public site.
- It matches the auth boundary: if tokens/sessions are not shared, the backoffice should not look like a nested route.
- It keeps configuration local to the app that actually uses it.
