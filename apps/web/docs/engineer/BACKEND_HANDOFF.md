# Backend handoff — endpoints que el frontend espera

> **Para Pedro (backend).** El frontend es **frontend-first**: cada endpoint deja su **contrato Zod** (`features/<x>/api/contracts/*.contract.ts`) + su **mock MSW** (`features/<x>/api/mocks/`). Esos dos archivos **SON la spec ejecutable**: el request/response del mock es exactamente la forma que el backend debe devolver. Implementa cada ruta para que el contrato Zod parsee la respuesta real sin cambios.
>
> Convención: el FE añade el prefijo `/api/v1/` una vez (vía `NEXT_PUBLIC_API_BASE_URL`). Aquí los paths van **sin** ese prefijo (tal cual en los contratos).
>
> Generado 2026-06-07 · actualizado 2026-06-10 (índice de stubs backend + corrección de auth real↔mock). Fuente de verdad de cada forma = el `*.contract.ts` citado. Si esta tabla y un contrato divergen, **manda el contrato**.

## 📦 Stubs ya estructurados en backend (ramas never-merge `*_MOCK_FRONTEND`)

> Cada área mock de abajo ya tiene su **stub transport-only** en una rama never-merge del repo `backend` (cero lógica, forma 1:1 del contrato). Pedro toma la rama como referencia e implementa la ruta real; **la rama NO se mergea nunca**. Tracking FDSA en Jira (sin asignar hasta luz verde). Ver doctrina: CLAUDE.md §4.

| Área | Rama backend (never-merge) | Jira |
| --- | --- | --- |
| Calendario | `TV-708_MOCK_FRONTEND` | TV-707 |
| Planning (sesiones/temporadas/performance/biblioteca) | `TV-712_MOCK_FRONTEND` | TV-712/713/714/715 |
| Settings/Account (notif/prefs/privacy/integrations/subscription/profile-extras/data-export/delete + 2fa-enroll/security-events/revoke-others/public-profile) | `TV-414_MOCK_FRONTEND` | TV-414/415/416/417/441/442/443/444 |
| Auth login-extras (magic-link, sso, recovery-confirm, validate-promo) | `TV-134_MOCK_FRONTEND` | TV-132/134/135/137/138/139/140 |
| Onboarding (skip-step; resto ya real) | `TV-705_MOCK_FRONTEND` | TV-233…237 |
| Back-office (dashboard/users/moderation/disputes/kyc + 12 módulos) | `TV-364_MOCK_FRONTEND` | TV-366/367/369/370 |
| Growth: messaging · feed · marketplace · monitoring · business · social-training · train-link | `MOCK_FRONTEND_growth-surfaces` | Módulos TV-720/722–727 · Nec TV-728…752 |

## ✅ Ya REAL en backend (no tocar, solo mantener alineado)

Confirmado leyendo el código real (`backend/src/apps/webApi/Endpoints/IdentityAccess/AuthEndpoints.cs`, `UserProfile/*`):

- **Auth** (`features/auth/api/contracts/`): `POST auth/register`, `auth/verify-email`, `auth/resend-verification`, `auth/forgot-password`, `auth/reset-password`, `auth/change-password`, `auth/logout`, `GET auth/me`, `GET auth/sessions`, `DELETE auth/sessions/{id}`.
  - ⚠️ **NO son reales** (transport-mock en las ramas de arriba): `auth/magic-link`, `auth/magic-verify`, `auth/sso/{start,callback,complete}`, `auth/2fa/{enroll/start,enroll/verify,disable,regenerate-recovery}`, `auth/recovery-confirm/verify`, `auth/validate-promo`, `auth/security-events`, `auth/sessions/revoke-others`. (Coincide con CLAUDE.md §8.)
  - ✅ **Sí son reales**: `auth/2fa/verify`, `auth/2fa/recovery` cuando `NEXT_PUBLIC_REAL_APP_MODULES` incluye `auth`.
- **Perfil** (`features/account/profile.contract.ts`, `features/user-profile/update-profile.contract.ts`): `GET users/me/profile`, `PUT users/me/profile`, `GET users/by-handle/{handle}`.
- **Account seguridad/sesiones** (`features/account/{security,sessions}.contract.ts`): cambio de contraseña + sesiones (comparten rutas auth).
- **Onboarding** (`features/onboarding/api/contracts/`): `GET onboarding/progress`, `POST onboarding/save-step` (vía `save-step.contract`), `onboarding/complete`, `onboarding/skip`, `onboarding/skip-step`.
- **Planning real** (`features/planning/{activities,calendar}/`): `GET activities/catalog`, `POST activities`, `POST activities/{activityId}/schedule`, `GET training-sessions`, `GET training-sessions/{id}`, `POST sessions/save`, `GET planning/calendar`.

## 🟠 MOCK-ONLY — Pedro debe implementarlos (la app ya los consume contra el mock)

Agrupados por módulo. Cada uno tiene contrato + mock en `features/<feature>/api/`.

### account (extras de usuario) — `features/account/`
- `GET/PATCH users/me/notifications`
- `GET/PATCH users/me/preferences`
- `GET/PATCH users/me/privacy`
- `GET users/me/integrations` · `DELETE users/me/integrations/{provider}`
- `GET users/me/subscription` · `POST users/me/subscription/{cancel,pause}`
- `GET users/me/profile-extras` (handle/bio/city/country/locale — gap §8, ver CLAUDE.md §8 / TV-705)
- `GET/POST users/me/data-export` · `POST users/me/delete`
- `GET users/by-handle/{handle}` perfil público + `POST users/by-handle/{handle}/{follow,unfollow}`

### home / performance / siku
- `GET home/dashboard` (`features/home/`)
- `GET performance/summary` (`features/performance/`)
- `POST siku/generate` · `POST siku/refine` · `POST sessions/save` (`features/siku/` — la IA SIKU; contratos `.strict()` son la spec)

### messaging — `features/messaging/`
- `GET messaging/threads` · `GET messaging/threads/{id}/messages` · `POST messaging/threads/{id}/read`

### monitoring — `features/monitoring/`
- `GET monitoring/devices` · `POST monitoring/devices/{id}/{connect,disconnect}`
- `GET monitoring/indoor/live` · `monitoring/outdoor/live` · `monitoring/streaming/config` · `monitoring/test/protocols`

### business (panel coach) — `features/business/`
- `GET business/dashboard` · `clients` · `clients/{id}` · `services` · `invoices` · `marketing` · `reports`
- `DELETE business/services/{id}`

### marketplace — `features/marketplace/`
- `GET marketplace/products` · `products/{id}` · `cart` · `POST cart/items` · `DELETE cart/items/{id}` · `POST marketplace/checkout`

### feed (social) — `features/feed/`
- `GET feed` · `GET feed/{id}/comments` · `POST feed/{id}/{like,comment}`

### social-training — `features/social-training/`
- `GET challenges` · `events` · `groups` · `routes` · `gamification`
- `POST challenges/{id}/join` · `events/{id}/rsvp` · `groups/{id}/{join,leave}` · `routes/{id}/{save,unsave}`

### train-link (marketplace de contratación) — `features/train-link/`
- `GET config` · `contracts` · `network` · `payments` · `proposals` · `reviews`
- `PATCH config` · `proposals/{id}` · `POST proposals` · `reviews`

### planning (resto) — `features/planning/`
- `GET planning/{id}` (detalle) · `PATCH planning/{id}` · `GET planning/{library,my-coaches,my-team}` · sessions

## Cómo trabajar cada endpoint
1. Abrir el `*.contract.ts` → ver el schema Zod del request y response.
2. Abrir el mock en `features/<x>/api/mocks/` → ver ejemplos de respuesta (y escenarios de error).
3. Implementar la ruta backend devolviendo esa forma (snake/camel según el contrato).
4. Avisar al FE: cambiar `NEXT_PUBLIC_MOCK_API=false` (por entorno) hace que la app pegue al backend real. Hoy beta/prod corren en `MOCK_API=true` hasta que el módulo esté listo.

## Gap §8 (perfil) — verbo cerrado, campos abiertos
`account` escribe perfil por `PUT users/me/profile`, el verbo real: `updateUserProfile` compone el recurso entero (`first_name`, `last_name`, `birthdate`, `phone`, `avatar_url`, `time_zone`) a partir del GET previo, así que un cambio parcial no pisa lo demás. Lo que sigue abierto es el SUPERSET FE-first: `handle`, `bio`, `city`, `country`, `locale` no viajan al backend (siguen en `profile-extras`, deshabilitados en el formulario) y **no hay endpoint de subida de avatar**: `avatar_url` solo admite http(s), el backend valida `[Url]` y rechaza dataURLs. Pedro decide si `UpdateProfileRequest` crece. Detalle: `profile.contract.ts` + CLAUDE.md §8.
