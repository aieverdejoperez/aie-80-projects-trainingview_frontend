# Documentación funcional — Settings (app/(app)/settings/*)

> Ticket: TV-643 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - Rutas: `app/(app)/settings/layout.tsx`, `app/(app)/settings/page.tsx`, `app/(app)/settings/{profile,security,notifications,privacy,integrations,subscription,preferences}/page.tsx`
> - Shell + nav: `components/settings/settings-shell.tsx`, `lib/nav/config.ts` (`SETTINGS_NAV`)
> - Feature: `features/account/components/*` (un view/container por sección), `features/account/api/contracts/*`, `features/account/api/queries/*`, `features/account/api/mocks/handlers.ts`

## Funciones

- **Hub de configuración** con sidebar interno (`SettingsShell` + `SETTINGS_NAV`): nav vertical en desktop, lista horizontal scrollable en mobile. La raíz `/settings` hace `redirect` a `/settings/profile`.
- Siete subpáginas, cada una compone el container de su sección del feature `account`:
  - **Perfil** (`/settings/profile`, R047) — `ProfileContainer`: datos personales, handle (con chequeo de disponibilidad), bio, ciudad, país, locale, avatar.
  - **Seguridad** (`/settings/security`, R24.C02) — `SecurityContainer`: cambio de contraseña (operativo) + paneles previstos de 2FA, sesiones activas y eventos de seguridad (contratos + MSW listos).
  - **Notificaciones** (`/settings/notifications`, R049) — `NotificationsContainer`: preferencias por canal (email/push/...).
  - **Privacidad** (`/settings/privacy`, R048) — `PrivacyContainer`: ajustes de visibilidad + exportación de datos (RGPD Art.20) + eliminación de cuenta.
  - **Integraciones** (`/settings/integrations`, R050) — `IntegrationsContainer`: conectar/desconectar Garmin/Strava/Apple Health vía OAuth.
  - **Suscripción** (`/settings/subscription`, R051) — `SubscriptionContainer`: plan, facturas, pausar/cancelar.
  - **Preferencias** (`/settings/preferences`, R052) — `PreferencesContainer`: idioma, unidades, tema y demás ajustes de la app.
- Componentes de layout reutilizables del shell: `SettingsSectionHeader` (cabecera por sección) y `SettingsCard` (sub-bloque, con variante `danger`).

## Propósito

- Centralizar la gestión de la cuenta del usuario: identidad/perfil, seguridad de acceso, privacidad y RGPD, canales de notificación, integraciones externas, suscripción/facturación y preferencias de la app.
- Cada sección es un slice vertical del feature `account` (contrato Zod + mock MSW + query/mutation + view/container), de modo que el frontend funciona sin backend (`NEXT_PUBLIC_MOCK_API=true`).

## Comportamiento esperado

- El `layout.tsx` envuelve todas las subpáginas en `SettingsShell`; el sidebar marca activa la sección cuyo `route` coincide (o es prefijo) del pathname.
- Cada page es un wrapper mínimo que renderiza su container; la lógica (estado de formulario, validación, mutaciones, optimistic UI) vive en el `*-container.tsx`, el visual en `*-view.tsx` (que no toca `api/`).
- Patrones de datos: los `GET` cargan el estado actual (TanStack Query); los `PATCH`/`POST`/`DELETE` mutan y el mock MSW es **stateful en memoria** por sesión, así el cambio se refleja tras guardar.
- Acciones sensibles requieren confirmación: cambio de contraseña (current + new), desactivar 2FA (password + TOTP), eliminar cuenta (password + confirmación literal "ELIMINAR").
- Metadata `title` por subpágina (p.ej. "Perfil · TrainingView").

## Conexiones

Contratos en `features/account/api/contracts/`. Marca de estado backend según cabecera de cada contrato:

| Sección | Endpoints | Estado backend |
|---|---|---|
| Perfil | `GET /users/me/profile`, `PUT /users/me/profile`, `GET /users/me/profile-extras`, `GET /users/handle-availability` | profile = REAL-BE (el guardado es **PUT** del recurso entero, compuesto por read-modify-write; handle/bio/city/country/locale siguen sin persistirse); extras + handle-availability = FE-first (TV-705) |
| Seguridad | `POST /auth/change-password`; `POST /auth/2fa/enroll/start|verify`, `/auth/2fa/disable`, `/auth/2fa/regenerate-recovery`; `GET /auth/sessions`, `DELETE /auth/sessions/{id}`, `POST /auth/sessions/revoke-others`; `GET /auth/security-events` | change-password + `DELETE sessions/{id}` = REAL-BE; 2FA, `GET sessions` (shape rico), revoke-others y security-events = FE-first (Findings F-SES1..3) |
| Notificaciones | `GET|PATCH /users/me/notifications` | FE-first / transport-mock |
| Privacidad | `GET|PATCH /users/me/privacy`; `GET|POST /users/me/data-export`; `POST /users/me/delete` | FE-first / transport-mock |
| Integraciones | `GET /users/me/integrations`, `DELETE /users/me/integrations/{provider}`, `POST /users/me/integrations/oauth-start` | FE-first / transport-mock |
| Suscripción | `GET /users/me/subscription`, `POST /users/me/subscription/pause`, `POST /users/me/subscription/cancel` | FE-first / transport-mock |
| Preferencias | `GET|PATCH /users/me/preferences` | FE-first / transport-mock |
| (Perfil público, fuera de settings) | `GET /users/by-handle/{handle}`, `POST .../follow|unfollow` | FE-first / transport-mock (consumido por `/u/[handle]`) |

- Queries/mutations: `features/account/api/queries/*` (profile, update-profile, change-password, notifications, integrations, preferences, privacy, subscription, public-profile).
- Mocks MSW: `features/account/api/mocks/handlers.ts` (stateful en memoria; quita claves meta `_mock_id`/`_contract` antes de responder porque los contratos son `.strict()`).
- Nav: `lib/nav/config.ts` (`SETTINGS_NAV`).

## Estado actual

- Las siete subpáginas existen y compilan; todas funcionan contra MSW.
- **Real contra backend hoy**: cambio de contraseña y revocar una sesión concreta. El resto (perfil-extras, 2FA, listado de sesiones con shape rico, security-events, notificaciones, privacidad/RGPD, integraciones, suscripción, preferencias) son **FE-first / transport-mock**, pendientes de implementación real (TV-705).
- Gap conocido (§8 CLAUDE.md): el perfil real expone **PUT** (full-replace) mientras el frontend usa **PATCH** con campos extra (handle/bio/city/country/locale) que el backend aún no soporta; alinear verbo y campos.
- Seguridad: la page deja como TODO los paneles de 2FA / sesiones activas / eventos de seguridad (contratos + MSW + fixtures ya listos; basta cablear los componentes y flip a backend real).
- Patrón canónico view/container aplicado en todas las secciones del feature `account`.
