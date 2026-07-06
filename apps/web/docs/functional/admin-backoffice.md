# Documentación funcional — Admin Backoffice (/es/admin/*)

> Ticket: TV-644 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `apps/back-office/middleware.ts`, `apps/back-office/lib/admin/routes-config.ts`, `apps/back-office/lib/admin/routes.ts`, `apps/back-office/lib/admin/nav-config.ts`, `apps/back-office/lib/admin/types.ts`, `apps/back-office/lib/admin/real-modules.ts` (→ `apps/web/shared/auth/real-backoffice-modules.ts`), `apps/back-office/lib/admin/use-require-permission.ts`, `apps/back-office/app/[locale]/login/page.tsx`, `apps/back-office/app/[locale]/login/2fa/page.tsx`, `apps/back-office/components/admin/admin-login-form.tsx`, `apps/back-office/components/admin/admin-shell.tsx`, `apps/back-office/components/admin/admin-top-header.tsx`, `apps/back-office/app/[locale]/admin/(panel)/layout.tsx` + cada `(panel)/<modulo>/page.tsx`, `apps/back-office/features/admin/api/contracts/*.contract.ts`, `apps/back-office/features/admin/api/mocks/*`

## Funciones

- **App Next.js independiente** (`apps/back-office`), separada de la app de producto (`apps/web`). Tiene su propio `middleware.ts`, su propio i18n (`lib/i18n-admin`), su propio árbol de rutas (`routes-config.ts`) y su propio dominio en producción (`admin.trainingview.com` / `admin.trainingview.dev`). Consume la app de producto **solo** vía `@shared/*` (primitivas UI, cliente HTTP, auth/token compartido); no hay acoplamiento de código de aplicación.
- **Routing locale-prefixed** `/{locale}/...` (`localePrefix: 'always'`, hoy solo `es`). Dos superficies bajo el locale:
  - **AUTH (público)**: directo bajo `/{locale}` — `/es/login`, `/es/login/2fa`, `/es/login/locked`, `/es/login/recovery`, `/es/forbidden`.
  - **PANEL (autenticado)**: bajo el segmento `admin` — `/es/admin/dashboard`, `/es/admin/users`, … El literal `admin` vive como `prefix` del módulo `panel` en `routes-config.ts` (única fuente).
- **Login admin estricto anti-enumeración** (`PAGE-R-admin.C001-login-strict`): email + password + checkbox "Recordar este dispositivo (30 días)". Cualquier fallo (email inexistente / password mala / rol no-admin) devuelve el **mismo** mensaje genérico (`Credenciales no válidas.`); el usuario no puede enumerar cuentas.
- **Lockout**: tras 5 fallos en 15 min para el mismo `(ip, email)` → cuenta bloqueada con `retry_after_seconds`; la UI muestra countdown visible y deshabilita el botón.
- **2FA obligatorio (flujo del diseño / mock)**: tras login OK el form emite `challenge` + email canónico y redirige a `/es/login/2fa?challenge=…&email=…&continue=…`. Pantalla TOTP de 6 dígitos (`admin2FAVerifyRequest`) con fallback a **recovery code** de 8 caracteres (`adminRecoveryRequest`, avisa de códigos restantes).
- **Step-up desde sesión global**: el login acepta `?stepUp=true&email=…` para continuar una sesión del producto pidiendo re-confirmación de credenciales admin (banner `CMP-R-admin.C001-StepUpBanner`).
- **Shell del panel** (`AdminShell`, solo dentro del route group `(panel)`): sidebar de navegación + header + banner de impersonación. Las pantallas públicas (login/2FA/recovery/locked/forbidden) viven **fuera** del route group, así que no heredan el shell ni exponen el menú a no-autenticados.
- **Logout**: el header llama `adminLogoutRequest()` (`POST backoffice/auth/logout`), limpia la sesión local y redirige a `/es/login?logout=1`.
- **Modelo de permisos atómicos por rol** (`lib/admin/types.ts`): 7 roles (`super_admin`, `platform_admin`, `compliance_officer`, `dpo`, `media_ops`, `partner_ops`, `sales_internal`) con un mapa rol → `Set<AdminPermission>` (`ADMIN_ROLE_PERMISSIONS`). El cliente usa los permisos para **mostrar/ocultar** items de nav y acciones (`useRequirePermission`, `useHasPermission`); el servidor es la fuente de verdad real del enforcement.
- **Impersonación read-only** (ADR admin-003): token con scope `view_only`, 30 min, motivo obligatorio (20–500 chars); el backend bloquea cualquier mutación con ese token. Banner persistente mientras está activa.
- **Audit log**: las acciones del panel emiten eventos vía `emitAudit` (`lib/admin/audit-client.ts`) con `action`, `entity`, `severity`, `reason`.

## Propósito

Portal interno de administración y back-office de TrainingView, separado del producto y restringido a personal autorizado. Da a los roles de operación (plataforma, compliance/DPO, media/partner/sales ops) las herramientas para gestionar usuarios, moderar contenido, resolver disputas, configurar producto (flags, diccionarios, catálogo de deportes, SIKU, themes, i18n) y operar negocio (notificaciones, billing, cupones, KYC, knowledge base, tickets, eventos, tokens/marketplace), todo con 2FA obligatorio, permisos por rol y trazabilidad en audit log.

## Comportamiento esperado

1. **Entrada por URL** → el `middleware.ts` resuelve, en orden:
   - Salta infra (`_next`, `/api`, ficheros con extensión).
   - En producción, si `ADMIN_HOSTS` está definido y el host no está en el allowlist → `404` (boundary server-side, M5/TV-678).
   - Compat legacy: `/admin/*` sin locale → redirect 308 a `/es/...` (auth fuera de `/admin`, páginas de panel conservan el segmento `admin`).
   - Asegura prefijo de locale: ruta sin locale → prepende `es`.
   - Guard de auth sobre `rest` (ruta sin locale): lee cookie `ADMIN_SESSION_COOKIE` o `ADMIN_MOCK_COOKIE`.
2. **Raíz del locale** (`/es`) → dashboard si hay cookie de sesión, login si no.
3. **Ruta privada sin sesión** → redirect a `/es/login?continue=<pathname>` (vuelve tras autenticar).
4. **Con sesión en el login** → redirect a `/es/admin/dashboard` (no re-mostrar login a autenticados).
5. **Login** (`AdminLoginForm`):
   - Valida cliente con `AdminLoginRequestSchema` (Zod, strict). Fallo de validación → error genérico anti-enum, sin red.
   - **Mock SELECTIVO**: si `MOCK_API=true` y `auth` **no** es módulo real → flujo mock MSW (`adminLoginRequest` → `challenge` → redirect a 2FA → TOTP/recovery). Si `auth` **sí** es real (o `MOCK_API=false`) → login single-step contra el backend real (`backofficeLoginRequest` → `setAccessToken` → `backofficeMeRequest` → hidrata sesión + rol → `router.push(continueTo)`), **sin** paso 2FA (el `BackofficeApi` real no lo pide).
   - Error de credenciales → mensaje genérico. `account_locked` → estado `locked` con countdown. Error de red en login real → `backofficeLogoutRequest()` de limpieza + `clearAccessToken()`.
6. **Panel**: cada `page.tsx` llama `useRequirePermission('<modulo>.read')`. Si el rol hidratado no tiene el permiso → `router.replace('/es/forbidden?missing=<permiso>')`. Hasta que la sesión se hidrata (`role === null`) no se redirige prematuramente.
7. **Logout** → `POST backoffice/auth/logout` + limpieza local + `/es/login?logout=1`.

## Conexiones

- **Prefijo API backend**: todos los contracts admin llaman bajo `backoffice/*`; `apiClient` (ky, `@shared/api`) añade el prefijo `/api/v1` una vez → rutas reales `/api/v1/backoffice/*` en el host `BackofficeApi` (`http://localhost:5274`).
- **Auth**: `POST backoffice/auth/login`, `GET backoffice/me`, `POST backoffice/auth/logout` (`backoffice-auth.contract.ts`, REAL). Flujo 2FA `POST backoffice/auth/2fa/verify`, `POST backoffice/auth/recovery` (`auth-admin.contract.ts`, MOCK-only).
- **Token compartido**: `setAccessToken` / `clearAccessToken` de `@shared/auth` (token en memoria; refresh en cookie httpOnly).
- **Mock SELECTIVO**: `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES` (CSV) decide qué módulos pegan al API real; el resto lo intercepta MSW. Gobernado por `apps/web/shared/auth/real-backoffice-modules.ts` (`isRealModule`, `isRealApiPath`, `isAdminPathname`), re-exportado en `lib/admin/real-modules.ts`. Lista vacía = todo mock. El matcher empareja por substring `backoffice/<m>` **salvo `users`**, que es real SOLO en la raíz de colección (`GET backoffice/users`, la lista) porque el backend aún no expone detalle ni mutations de usuarios (esas subrutas siguen en mock aunque `users` esté activo).
- **`identity-access` real**: el panel `/es/admin/identity-access` usa el surface técnico `backoffice/catalog/*` y `backoffice/catalog-sync`. Activando `identity-access` en `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES`, esas llamadas pasan al backend real y dejan de interceptarse por MSW.
- **Navegación**: `ADMIN_ROUTES.*` (derivado de `routes-config.ts`) es la única fuente de URLs; el guard `scripts/audit-admin-routes.mjs` prohíbe literales `/admin/...` sueltos.
- **Módulos del panel** (19 secciones, `nav-config.ts`, agrupadas):
  - **PLATAFORMA**: `dashboard`, `users` (`users.read`), `moderation` (`moderation.read`), `disputes` (`disputes.read`).
  - **SEGURIDAD & AUDITORÍA**: `audit` (`audit.read`), `security` (`security.read`).
  - **PRODUCTO**: `feature-flags` (`feature_flags.read`), `dictionaries` (`dictionaries.read`), `sports-catalog`, `siku` (`siku.read`), `themes` (`themes.read`), `i18n` (`i18n.read`).
  - **NEGOCIO**: `notifications`, `billing`, `coupons`, `kyc`, `kb`, `tickets`, `events`, `tokens` (Tokens · Marketplace) — cada uno con su permiso `<modulo>.read`.
  - Contratos por módulo en `features/admin/api/contracts/`: `dashboard`, `users`, `moderation`, `disputes`, `audit`/`audit-log`, `security`, `feature-flags`, `dictionaries`, `sports-catalog`, `product-config`, `comm-billing`, `promo-kyc`, `events-tokens`, `kb-tickets`, `impersonate`.

## Estado actual

- **Construido y funcional**: app back-office independiente con middleware (locale + host allowlist + guard de auth), login estricto anti-enum con lockout, flujo 2FA/recovery (diseño), shell con sidebar/header/impersonación, modelo de 7 roles + permisos atómicos client-side, audit emit, y 19 módulos de panel cada uno con su página, contrato Zod strict y handlers MSW.
- **Backend REAL** (cuando el módulo está en `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES`):
  - **`auth`**: `POST /api/v1/backoffice/auth/login` → `AuthSessionResponse` (5 campos camelCase, refresh en cookie httpOnly; 403 si el rol no tiene backoffice access), `GET /api/v1/backoffice/me` → `UserAccessView`. **GAP-SHAPE**: el `BackofficeApi` real **no** tiene 2FA en login ni endpoints `/2fa/verify` / `/recovery`; el login real es single-step. La señalización 2FA real es un acuerdo FE↔BE pendiente.
  - **`sports-catalog`**: módulo SportsCatalog del backend ya implementa los endpoints reales (ver `admin-catalogos.md`).
  - **`billing-sales` / `coupons`**: cableados como reales en beta según config de módulos.
  - **`users` (LISTA, lean)**: `GET /api/v1/backoffice/users` ya es real (`IdentityAccess.ListUsers`). Devuelve `UserCatalogView[]` (array, paginado por `skip`/`take`, filtrable por `status`=AccountStatus y `roleCode`). `users.contract.ts` parsea esa shape real y la **mapea** al view-model rico de la tabla, **degradando** los campos que el backend aún no provee (plan, país, KYC, 2FA, último login, avatar → vacío/placeholder) y aproximando `totalCount`. Los filtros q/plan/country/kyc/twoFA/sort no los soporta el backend todavía (se ignoran server-side). **Detalle (`users/{id}`) y mutations (suspend/reactivate/anonymize/bulk/export-rgpd/force-*) siguen en MOCK** (FE-first; el backend no las expone). Pendiente backend: enriquecer el DTO + paginación con total + filtros, e implementar detalle + mutations.
- **MOCK (transport-only / MSW)**: el resto de módulos del panel (moderation, disputes, security, feature-flags, dictionaries, siku, themes, i18n, notifications, kb, tickets, events, tokens, impersonate) responden contra MSW con fixtures; los contratos Zod son strict-match al mock. La señalización de impersonate y el flujo 2FA admin no existen aún en el backend real.
