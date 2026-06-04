# Frontend · TrainingView

> **Idioma del repositorio.** Toda la documentación pública de este repo (README, CHANGELOG y cualquier doc en `docs/` que sea pública) se mantiene en **español**. Cualquier regeneración o actualización debe seguir manteniendo el español. Solo los identificadores técnicos, comandos, paths y nombres propios de tecnologías quedan en inglés.

Cliente web-desktop del producto TrainingView. Construido con **Next.js 15 App Router**, **React 19**, **TypeScript estricto**, **Tailwind v4** (tokens OKLCH) y arquitectura modular feature-first con split `view`/`container` y vertical slicing de la capa `api/`.

---

## 🧭 Qué es esto

Este repositorio contiene **toda la interfaz de usuario** del producto: landing pública, flujos de autenticación, app de atletas y coaches, panel admin de clubs y backoffice interno. Consume las APIs HTTP que expone el backend (repo hermano).

El backend vive en un repo separado y NO debe importarse desde aquí. La comunicación es 100% HTTP/JSON tipada con contratos Zod (ver §"Integración con backend").

---

## ⚡ Arranque rápido

### Requisitos

- **Node.js 20+**
- **npm 10+**

### Comandos

```bash
npm install
cp .env.example .env.local        # ajusta NEXT_PUBLIC_MOCK_API si vas a tirar del backend real
npm run dev                       # http://localhost:3100 (Turbopack)
```

### Scripts más usados

```bash
npm run dev                       # servidor dev, puerto 3100
npm run build                     # next build (producción)
npm run typecheck                 # tsc --noEmit
npm run lint                      # biome check
npm run test                      # vitest run (unit)
npm run test:watch                # vitest watch
npm run test:coverage             # informe de cobertura v8
npm run test:e2e                  # playwright
npm run tokens:audit              # compliance design-tokens (código nuevo)
npm run boundaries:audit          # boundaries arquitectónicos (código nuevo)
npm run audit:all                 # tokens + boundaries + typecheck + lint
npm run audit:legacy              # mismas auditorías sobre código legacy (burndown)
```

---

## 🏗️ Arquitectura

El código está en migración **feature-first**. Conviven dos superficies — la canónica (donde va todo el código nuevo) y la legacy (se va vaciando):

```text
frontend/
├── app/                          Next.js App Router — orquestadores delgados de ruta
├── features/                     ⭐ Módulos por bounded-context (canónico)
│   ├── auth/                     Login, registro, recovery, 2FA, magic-link
│   ├── account/                  Settings (perfil, seguridad, preferencias, …)
│   ├── admin/                    Backoffice interno (catálogos, moderación, audit)
│   ├── onboarding/               Onboarding multi-step
│   ├── r012-siku/                SIKU AI (contracts listos)
│   ├── r013/                     Planning (contracts listos)
│   └── user-profile/             Perfil público
├── shared/                       ⭐ Primitivas, design system y analytics cross-feature
│   ├── design/                   Tokens (TS) + DESIGN.md (contrato visual)
│   ├── ui/                       Primitivas (Button, Input, Card, Text, …) + compositos
│   ├── analytics/                Registro tipado de eventos + adapters
│   ├── forms/                    useTypedForm — única entrada a react-hook-form
│   ├── utils/                    cn (clsx + tailwind-merge)
│   └── types/                    Tipos cross-feature
├── components/                   ⏳ Legacy — migrándose a features/ + shared/ui/
├── lib/                          ⏳ Legacy — migrándose
└── tests/
    ├── e2e/                      Playwright
    └── shared/                   Setup de Vitest + helpers
```

### Patrón canónico por feature

Cada feature sigue esta estructura:

```text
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

**Por qué el split view/container:** un re-export desde Figma toca solo el `*-view.tsx`. Container, hooks, contracts y tests sobreviven a los rediseños.

### Reglas arquitectónicas (CI las bloquea)

| Regla | Dónde | Enforcement |
|---|---|---|
| Solo tokens (sin hex literales, sin sombras hardcoded) | `features/`, `shared/` | `npm run tokens:audit` |
| Sin imports cross-feature (B1) | `features/X` no importa de `features/Y` | `npm run boundaries:audit` |
| Sin `<button>` / `<input>` raw (B4/B5) | Fuera de las primitivas en `shared/ui/primitives/` | `npm run boundaries:audit` |
| Sin `useForm` directo de react-hook-form (B6) | Fuera de `shared/forms/use-typed-form.ts` | `npm run boundaries:audit` |
| Cada primitiva interactiva emite evento tipado | Button requiere `eventId: EventId` | TypeScript |
| `*-view.tsx` no importa de `api/` (B8) | Cualquier view | `npm run boundaries:audit` |

---

## 🔌 Integración con backend

El backend vive en el repo hermano `backend/` (`.NET 10`, dos hosts: `AppApi` y `BackofficeApi`, ambos prefijados `/api/v1/`). El frontend nunca importa código del backend: la única vía de comunicación es HTTP/JSON contra contratos tipados.

### Patrón de contratos (obligatorio)

Cada llamada al backend pasa por `features/<x>/api/contracts/<endpoint>.contract.ts`. Los componentes **nunca** llaman `fetch` o `ky` directamente: consumen el `apiClient` (instancia ky en `lib/api/client.ts`) a través de la función tipada del contrato. Si un endpoint aún no existe en el backend real, se mockea con MSW hasta que el equipo backend lo implemente. Así, cambiar de mock a real (o de transporte público a privado) es un cambio de variable, no de código.

### Dos ejes de configuración independientes

El frontend resuelve **a quién** y **cómo** habla con el backend mediante dos variables ortogonales:

**1. Origen de datos** — `NEXT_PUBLIC_MOCK_API`

| Valor | Comportamiento |
|---|---|
| `true` (default en dev) | **MSW** intercepta cada fetch en el navegador. El backend puede estar caído; las respuestas salen de los fixtures locales. |
| `false` | Las peticiones llegan al backend real. |

**2. Transporte** — `NEXT_PUBLIC_API_TRANSPORT` (solo aplica con `MOCK_API=false`)

| Valor | Ruta de la petición | La API queda… |
|---|---|---|
| `direct` (default) | navegador → `NEXT_PUBLIC_API_BASE_URL` (API pública) | …expuesta a internet (protegida por el WAF de Cloudflare si el dominio está *proxied*) |
| `proxy` | navegador → `/bff/api/v1/*` (mismo origen) → Next.js reenvía server-side por la red privada de Railway (`API_INTERNAL_ORIGIN`) | …**nunca** expuesta a internet |

El conmutador vive en [`lib/api/base-url.ts`](./lib/api/base-url.ts). El proxy es un route handler catch-all en [`app/bff/[...path]/route.ts`](./app/bff/[...path]/route.ts) que reenvía método, headers, body, query y cookies `Set-Cookie` de forma transparente. Cambiar de un modo a otro = cambiar 1 variable + redeploy; cero cambios en contratos, queries ni componentes.

```text
direct:  [navegador] ──HTTPS──> api.trainingview.es/api/v1/...        (API pública)

proxy:   [navegador] ──same-origin──> www.trainingview.es/bff/api/v1/...
                                              │  (Next.js server)
                                              └──red privada──> backend.railway.internal:8080/api/v1/...
```

### URLs por entorno

| Entorno | Frontend | API producto (AppApi) | API admin (BackofficeApi) |
|---|---|---|---|
| **Local (dev)** | `http://localhost:3100` | `http://localhost:5174/api/v1` | `http://localhost:5274/api/v1` |
| **Producción (Railway)** · pública | `https://www.trainingview.es` | `https://api.trainingview.es/api/v1` *(en proceso)* | `https://backoffice.trainingview.es/api/v1` *(en proceso)* |
| **Producción (Railway)** · interna privada | — | `http://backend.railway.internal:8080` | *(nombre interno propio)* |
| **Producción (Railway)** · dominio generado | `frontend-production-f935.up.railway.app` | `stg-app-api-trainingview.up.railway.app` | `stg-backoffice-api-trainingview.up.railway.app` |

> Los dominios `*.up.railway.app` los genera Railway automáticamente y son siempre públicos. Los custom domains (`*.trainingview.es`) se enlazan en Railway y se verifican vía DNS en Cloudflare. La URL interna `*.railway.internal` solo es alcanzable desde dentro del proyecto Railway (private networking) y es la base del modo `proxy`.

### Variables de entorno

Copia `.env.example` a `.env.local` (lo hace `postinstall` automáticamente en dev; se omite en CI/Railway/Vercel). Todas las `NEXT_PUBLIC_*` se inyectan en el bundle del navegador y se validan en boot con Zod en [`lib/env.ts`](./lib/env.ts) — la app **no arranca** si la combinación es inválida (p. ej. `MOCK_API=true` en producción, o `transport=proxy` sin `API_INTERNAL_ORIGIN`).

| Variable | Ámbito | Para qué |
|---|---|---|
| `NEXT_PUBLIC_MOCK_API` | navegador | `true` = MSW; `false` = backend real. En prod **debe** ser `false`. |
| `NEXT_PUBLIC_MOCK_AUTH_DEFAULT` | navegador | `true` = simula sesión iniciada en dev. En prod **debe** ser `false` (el visitante anónimo ve la landing, no `/home`). |
| `NEXT_PUBLIC_API_TRANSPORT` | navegador | `direct` o `proxy`. Default `direct`. |
| `NEXT_PUBLIC_API_BASE_URL` | navegador | URL pública de AppApi. Solo se usa en `transport=direct`. |
| `NEXT_PUBLIC_BACKOFFICE_API_BASE_URL` | navegador | URL pública de BackofficeApi (pantallas `/admin/*`). |
| `API_INTERNAL_ORIGIN` | **solo servidor** | Origen interno privado para el modo `proxy` (ej. `http://backend.railway.internal:8080`). No es público; nunca lleva prefijo `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | navegador | Locale por defecto (`es`). |

### Configuración actual en Railway

El proyecto Railway **TrainingView** (workspace AIE Verdejo Perez, región `europe-west4` · Amsterdam) tiene estos servicios en el environment `production`:

| Servicio | Repo / rama | Builder | Puerto | Healthcheck |
|---|---|---|---|---|
| `frontend` | `TrainingView/frontend@main` | Nixpacks (`next build` / `next start -p 3100`) | 3100 | *(desactivado — ver nota)* |
| `app-api` | `TrainingView/backend@main` | Dockerfile (`src/Apps/AppApi/Dockerfile`) | 8080 | *(pendiente, TV-668)* |
| `backoffice-api` | `TrainingView/backend@main-to-deploy-backoffice` | Dockerfile | 8080 | *(pendiente, TV-668)* |
| `Postgres` | imagen `postgres-ssl:18` | — | 5432 (TCP proxy) | — |

- **Estado de hosting:** Railway es el hosting **interino**. La decisión arquitectónica firmada (TV-619) plantea migrar a **Vercel** (frontend) + **AWS** (backend, silos por jurisdicción RGPD). El conmutador de transporte y el endpoint `/api/health` están diseñados para sobrevivir a esa migración sin cambios.
- **Variables `NEXT_PUBLIC_*`** se configuran en el dashboard de cada servicio (Railway → service → Variables). Evitar referencias `${{servicio.var}}` a servicios inexistentes: se resuelven a `undefined` silenciosamente.
- **DNS:** los custom domains se enlazan en Railway (service → Settings → Networking → Custom Domain) y se apuntan vía CNAME en Cloudflare. Para custom domains con SSL gestionado por Railway, usar Cloudflare en modo *DNS only* o SSL/TLS *Full (strict)*; *Flexible* rompe el handshake.
- **Healthcheck:** el endpoint `GET /api/health` ([`app/api/health/route.ts`](./app/api/health/route.ts)) sigue existiendo y devuelve la config efectiva del bundle desplegado (commit, modo mock, host de la API). Verificación post-deploy en 5 s: `curl https://www.trainingview.es/api/health`. **El healthcheck de Railway que apuntaba a esta ruta se desactivó** porque la prueba interna fallaba con *service unavailable* y bloqueaba todas las promociones de deploy (2026-06-03). Pendiente reconfigurarlo bien (puerto 3100 explícito + grace period) antes de reactivarlo.

### Inspeccionar usuarios y datos en la BD (Railway Postgres)

Para ver los usuarios registrados u otros datos directamente en la base de datos de producción, sin cliente SQL externo, se usa el explorador integrado de Railway:

1. Railway dashboard → abrir el servicio **`Postgres`** (debe estar *Online*).
2. Pestaña **`Database`** (sub-tab **`Data`**).
3. En el desplegable **`Schema`**, seleccionar el schema del módulo que te interesa. Cada bounded context del backend tiene su propio schema (patrón modular monolith): los usuarios viven en **`identity_access`**.
4. En **`Tables`**, abrir **`user_accounts`** — son las cuentas de usuario registradas. Otras tablas útiles del schema `identity_access`: `user_sessions`, `audit_log`, `email_verification`, `password_reset`, `roles`, `permissions`, `role_permissions`, `user_account_roles`.
5. Alternativamente, ejecutar SQL en la caja de query: `SELECT * FROM identity_access.user_accounts;`

![Cómo ver los usuarios en Railway: Postgres → Database → schema identity_access → tabla user_accounts](docs/assets/railway-db-usuarios.png)

> Otros módulos tienen su propio schema (`user_profile`, `sports_catalog`, `billing_sales`, `training_session`, etc.). Selecciónalos en el mismo desplegable **Schema** para inspeccionar sus tablas.

### Para el equipo backend

- **Prefijo global** `/api/v1/` en todas las rutas. El frontend lo añade una sola vez vía `NEXT_PUBLIC_API_BASE_URL` (modo `direct`) o vía el path `/bff/api/v1` (modo `proxy`), de modo que los paths de los contratos nunca lo incluyen.
- **CORS:** en modo `direct` el navegador hace peticiones cross-origin (`www.trainingview.es` → `api.trainingview.es`). El backend debe permitir el origen `https://www.trainingview.es` (y `http://localhost:3100` en dev) con `Access-Control-Allow-Credentials: true`. En modo `proxy` no hay CORS: todo es same-origin.
- **Cookies de auth:** en modo `proxy`, las cookies `Set-Cookie` viajan vía el BFF y el navegador las asocia al origen `www.trainingview.es`. El backend debe emitirlas **sin `Domain` fijo** (host-only) o coordinar el dominio para que el navegador las acepte.
- **Endpoints reales vs mock:** lo que el backend aún no implementa se expone como *transport-only mock* (ver `backend/docs/skills/transport-mock-endpoints/SKILL.md`). El contrato Zod del frontend es la fuente de la forma esperada; alinear el DTO de C# con él.
- **Healthcheck:** se pide `GET /health` (sin `/api/v1`, sin auth) que devuelva 200 con estado de la conexión a BD, para que Railway/Vercel/AWS detecten despliegues caídos (TV-668).

---

## 🔀 Workflow de Git (frontend)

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

---

## 🧩 Repositorios hermanos del workspace

Este frontend forma parte de un workspace con **cuatro repositorios** que se mantienen alineados. Si entras solo a este repo, conviene clonar también los otros tres en la misma carpeta padre:

```text
TRAININGVIEW/
├── frontend/   ← este repo (Next.js 15 — producto)
├── backend/    ← API .NET 10 + PostgreSQL (producto, repo hermano)
├── handbook/   ← reglas operativas del equipo (workflow Jira, naming, capacidades de IA)
└── skills/     ← procedimientos técnicos reutilizables (conectores MCP, runners, importers)
```

| Repo | URL | Para qué te interesa |
|---|---|---|
| **backend** | <https://github.com/TrainingView/backend> | Expone los contratos HTTP que consume este frontend. Si tocas un contrato Zod en `features/<x>/api/contracts/`, verifica que el endpoint real existe o coordina con el equipo backend para crearlo. |
| **handbook** | <https://github.com/TrainingView/handbook> | Define cómo trabaja el equipo: tipos de tarea Jira, lifecycles, naming de ramas/commits, etiquetas, qué pueden hacer los asistentes de IA en este repo. **Léelo antes de proponer cambios en Jira o naming.** |
| **skills** | <https://github.com/TrainingView/skills> | Procedimientos operativos paso a paso: cómo conectar el MCP de Jira o de Discord, cómo lanzar un runner, cómo configurar herramientas locales. Si necesitas montar parte de tu entorno y no encuentras la guía, mira ahí primero. |

### Si no tienes acceso a alguno

Los cuatro repos son **privados de la organización TrainingView en GitHub**. Si al clonar recibes un error de autenticación o un `404`:

1. Verifica que tu usuario GitHub está añadido como `Member` de la organización **TrainingView**.
2. Verifica que tu *Personal Access Token* (fine-grained) tiene scope mínimo de lectura para los repos que necesitas.
3. Si lo anterior no resuelve, **solicita acceso al CTO Carles Siles** → <carles.siles@aieverdejoperez.com>.

### Sincronización del workspace

El script `../sync.ps1` (en la raíz del workspace) mantiene los cuatro repos en sus respectivos `main` con un solo comando:

```powershell
powershell -ExecutionPolicy Bypass -File .\sync.ps1
```

Ejecútalo al iniciar cada sesión para asegurar que trabajas sobre la doctrina vigente del handbook.

---

## ➕ Añadir una feature nueva

1. Crear `features/<feature>/` con el layout estándar (`api/contracts/`, `api/mocks/`, `api/queries/`, `components/`, `pages/`, `index.ts`).
2. Definir contracts Zod por endpoint, alineados con paths reales del backend (sin el prefijo `/api/v1`, lo añade el cliente HTTP).
3. Crear MSW handlers realistas en `api/mocks/` para desarrollo offline.
4. Crear `view` + `container` por pantalla (split obligatorio).
5. Componer desde primitivas de `@/shared/ui`.
6. Forms con `useTypedForm` de `@/shared/forms`.
7. Registrar eventos en `shared/analytics/events.ts`; etiquetar cada `<Button>` con su `eventId`.
8. Cablear la ruta desde `app/(group)/<route>/page.tsx` importando el `Page` de la feature.
9. Test unit en `features/<feature>/components/<screen>-view.test.tsx` (props mock, sin MSW, sin red).

`features/auth/` (login, magic-link, recovery, 2FA) es la referencia viva. Copia su forma cuando empieces una feature nueva.

---

## 🎨 Importar HTML/CSS crudo

Si recibes un drop de HTML o CSS (de Figma export, de una landing externa, etc.) que hay que adaptar al sistema:

1. Deja el archivo en `html-to-trainingview/_inbox/`.
2. Pide al asistente de IA que lo adapte siguiendo las reglas del repo.
3. El asistente mapea colores a tokens, sustituye HTML raw por primitivas de `@/shared/ui`, registra eventos de analytics que falten y produce el componente React en la feature destino. El original se mueve a `_processed/`.

---

## 🚀 Rutas principales

> **Convención canónica** (ADR [`routing-002`](./docs/adrs/routing-002-url-conventions.md)): slugs en **inglés**, auth bajo **`/auth/`**, **locale prefix obligatorio** (`/{locale}/...`). Todas las URLs se declaran en `lib/routes/config.ts` (SSoT). Las rutas FÍSICAS aún están en transición a esta convención (Stage 2); abajo se listan las URLs **canónicas**.

**Públicas** (accesibles sin auth):

- `/{locale}/` Landing
- `/{locale}/auth/login`, `/{locale}/auth/sign-up`, `/{locale}/auth/recovery`
- `/{locale}/auth/login/magic-link`, `/{locale}/auth/login/2fa`, `/{locale}/auth/sign-up/verify`, `/{locale}/auth/recovery/confirm`
- `/{locale}/auth/logout` (server route — borra cookies, redirige a `/{locale}?logout=1`)

**Protegidas** (middleware redirige a `/{locale}/auth/login` si no hay sesión):

- `/{locale}/home`, `/{locale}/feed`, `/{locale}/messages`
- `/{locale}/planning/*`, `/{locale}/monitoring/*`, `/{locale}/social-training/*`
- `/{locale}/business/*`, `/{locale}/train-link/*`, `/{locale}/marketplace`
- `/{locale}/settings/*`, `/{locale}/profile/*`

> Entrada sin prefijo de locale → el middleware negocia el idioma (`Accept-Language`: es/ca → es, otro → en) y redirige. Ver [`docs/I18N.md`](./docs/I18N.md).

**Backoffice** (solo operadores internos):

- `/admin/*` — gated por auth-admin

> ⚠️ El backoffice está en proceso de **extracción a una app Next.js independiente** (`apps/back-office/` en puerto `:3200`). Ver §"Backoffice extraído" más abajo.

---

## 🏛️ Backoffice extraído (en curso)

Pedro está liderando la separación del área admin en una **app Next.js independiente** que vive bajo `apps/back-office/` y arranca en puerto `:3200`. Branch: [`TV-573_init-backoffice`](https://github.com/TrainingView/frontend/tree/TV-573_init-backoffice).

### Por qué

| Beneficio | Detalle |
| --- | --- |
| Aislamiento de blast-radius | Un bug en admin no afecta al producto público y viceversa |
| Despliegue independiente | Cada app tiene su pipeline + dominio + CDN propio |
| Bundle independiente | Producto no carga el código admin que el usuario público no usa |
| Stack flexible | El admin puede divergir en versiones de deps si necesita (e.g. data-grid pesada) |

### Estructura tras el merge

```text
frontend/
├── app/                          Producto (puerto :3100)
├── apps/
│   └── backoffice/               ⭐ Backoffice independiente (puerto :3200)
│       ├── app/admin/*           Pages admin (movidas desde app/(auth-admin)/)
│       ├── features/
│       ├── lib/
│       └── package.json          Sub-app con sus propios scripts
├── features/, shared/, lib/      Compartido entre las dos apps (workspace npm)
└── package.json                  Workspace root con scripts dev:all
```

### Scripts una vez mergeado

```bash
npm run dev                       # solo producto (:3100)
npm run dev:backoffice            # solo backoffice (:3200)
npm run dev:all                   # ambos en paralelo
npm run build:backoffice          # build admin standalone
```

### Conexión real al backend

El backoffice se conecta al `BackofficeApi` real (HTTP `:5274`) en lugar de MSW cuando configuras `NEXT_PUBLIC_MOCK_API=false` en `apps/back-office/.env.local`:

```env
NEXT_PUBLIC_MOCK_API=false
NEXT_PUBLIC_API_BASE_URL=http://localhost:5274/api/v1
BACKOFFICE_E2E_BASE_URL=http://localhost:3200
```

Cuentas reales de prueba (seed local — password común `Test1234!`):

| Email | Rol |
| --- | --- |
| `super.admin@trainingview.test` | super_admin |
| `platform.admin@trainingview.test` | platform_admin |
| `compliance@trainingview.test` | compliance |

Test E2E con backend real: `tests/e2e/admin-auth-backoffice-real.spec.ts` (skipped por defecto si `NEXT_PUBLIC_MOCK_API=true`).

### Estado actual del merge

Pedro va a empujar `TV-573_init-backoffice` próximamente. Su branch arrancó pre-branding-v2 + pre-URL-registry, así que **NO se mergea FF** — requiere rebase sobre `main` actual. Plan de integración:

1. Pedro hace rebase de su branch sobre `main` (Carles le da soporte si hay conflictos)
2. Se resuelven los conflictos en `app/(auth-admin)/` (Pedro borra, branding-v2 los tiene migrados)
3. Merge a `main` con squash o merge commit
4. Branding v2 del admin login (`apps/back-office/app/admin/login/page.tsx`) **queda pendiente** — Pedro lo movió pero no lo migró visualmente

---

## 🎨 Branding v2 — estado de migración

Migración a la nueva identidad visual (lima neon `#ccff00` + Montserrat ExtraBold Italic + Hanken Grotesk + sistema plano sin sombras + pill universal). Spec completa en [`docs/BRANDING_V2_GUIDE.md`](./docs/BRANDING_V2_GUIDE.md).

| Page | Status v2 | Layout |
| --- | --- | --- |
| `/auth/login` | ✅ | split-hero responsive |
| `/auth/sign-up` | ✅ | split-hero responsive |
| `/auth/sign-up/verify` | ✅ | split-hero responsive |
| `/auth/sign-up/welcome` (step 3) | ✅ | split-hero responsive |
| `/auth/sign-up/sso` (callback) | ✅ | multi-phase responsive |
| `/auth/recovery` | ✅ | split-hero responsive |
| `/auth/recovery/confirm` | ✅ | split-hero responsive |
| `/auth/login/2fa` | ✅ | split-hero responsive |
| `/auth/login/2fa/recovery` | ✅ | split-hero responsive |
| `/auth/login/magic-link` | ✅ | split-hero responsive |
| `/auth/login/sso` (callback) | ✅ | centered card (transient) |
| `/admin/login` (`apps/back-office` :3200) | ✅ | split-hero responsive |

**🎉 12/12 pages auth migradas + 3 sub-auth admin — cierre 100% completo (auth + admin sub-flows).**

Adicionales migradas:

- `/admin/login/2fa` (TOTP) — split-hero responsive con `AdminTotpInput`
- `/admin/login/locked` (cuenta bloqueada) — centered card con `ShieldAlert`
- `/admin/login/recovery` (código backup) — split-hero responsive con uppercase input mono

Resto del producto (`/home`, `/planning/*`, `/settings/*`, etc) sin migrar todavía — esperará a que Laurent entregue mockups específicos.

### Decisiones cerradas

- **Fonts**: Montserrat + Hanken Grotesk cargadas vía `next/font/google` en `app/layout.tsx`
- **Tokens v2**: archivo único `app/branding-v2-tokens.css` con prefijo `--brand-v2-*`. Coexiste con tokens legacy `--color-*` durante migración
- **success / info v2**: deferred — pages que los necesiten usan `--color-success` / `--color-info` legacy hasta que Laurent entregue
- **Sport colors**: deferred — mismo principio

---

## 🛣️ URL Registry schema-driven

Todas las URLs del producto están declaradas en **un solo archivo TypeScript** que genera constantes tipadas, JSON para backend, sitemap y matchers de middleware. Convención: **slugs en inglés** (sin español), auth bajo **`/auth/`**, **locale prefix `always`**. Decisión y razones: ADR [`routing-002`](./docs/adrs/routing-002-url-conventions.md). Spec en handbook: [`url-routing-conventions.md`](https://github.com/TrainingView/handbook/blob/main/specs/03-constraints/url-routing-conventions.md).

**SEO (sitemap.xml + robots.txt):** qué rutas son públicas, cómo añadir una, el gate `sitemap:audit` y la directiva de mantener backend/admin ocultos en ficheros públicos → [`docs/SITEMAP.md`](./docs/SITEMAP.md).

```ts
// lib/routes/config.ts — SoT (slugs SIEMPRE en inglés)
export const routesConfig = {
  localePrefix: 'always',
  modules: {
    auth: { prefix: 'auth', pages: { login: { path: 'login' }, signUp: { path: 'sign-up' } } },
    app:  { prefix: '',     pages: { home:  { path: 'home' }, messages: { path: 'messages' } } },
    // ...
  },
} as const;
```

```ts
// Consumo en código
import { ROUTES } from '@/lib/routes/gen';

<Link href={ROUTES.auth.login()}>...        // → /auth/login
<Link href={ROUTES.auth.signUp('es')}>...   // → /es/auth/sign-up (con locale)
```

```bash
npm run routes:gen                 # regenera gen.ts + routes.json + sitemap
npm run routes:gen:check           # CI: bloquea si hay drift config↔gen
```

**Para Pedro (BE):** `frontend/lib/routes/routes.json` está commited y contiene todas las URLs del frontend. Cuando construyas URLs absolutas para emails/SMS/push (e.g. magic-link, password reset), lee de ahí en vez de hardcodear. Hoy los emails de recovery/verify del backend NO usan URLs frontend (envían solo OTP code o contraseña temporal), pero cuando se implemente magic-link sí lo necesitarás.

**Stage 2 (planificado, no hecho):** mover físicamente las páginas a `app/[locale]/auth/login/` etc. Requiere coordinar Pedro BE (emails) + actualizar callbacks SSO en consolas Google/Apple/Microsoft. Sesión dedicada.

---

## 🧰 Stack

Next.js 15 · React 19 · TypeScript estricto · Tailwind 4 (`@theme` directive, colores OKLCH) · TanStack Query · Zustand · nuqs · Zod · react-hook-form · ky · MSW · next-intl · Radix Primitives · class-variance-authority · lucide-react · Biome · Husky · Vitest · Playwright.

---

## ✅ CI

Workflow de GitHub Actions corre `typecheck`, `lint`, ambas auditorías y tests unit en cada push y PR. Pre-commit (lint-staged) y pre-push hooks en `.husky/` replican lo que CI valida, así los fallos saltan en local antes de pushear.

---

## 🩺 Red de seguridad de configuración

Dos mecanismos hacen que un fallo de configuración se detecte en el arranque, no en producción frente a un usuario:

- **Validación de entorno en boot** ([`lib/env.ts`](./lib/env.ts)) — un esquema Zod parsea todas las variables al iniciar. La app **no arranca** si la combinación es inválida: `MOCK_API=true` en producción, `API_BASE_URL` apuntando a `localhost` en producción, `transport=proxy` sin `API_INTERNAL_ORIGIN`, etc. El contenedor falla con un mensaje claro en los logs de Railway en lugar de servir un bundle mal configurado.
- **Endpoint de health introspectivo** ([`app/api/health/route.ts`](./app/api/health/route.ts)) — `GET /api/health` devuelve la configuración efectiva del bundle desplegado (commit, `nodeEnv`, modo mock, transporte, host de la API). Es el healthcheck que Railway consulta y la verificación manual post-deploy en 5 segundos:

```bash
curl https://www.trainingview.es/api/health
# → {"status":"ok","nodeEnv":"production","mockApi":false,
#    "mockAuthDefault":false,"apiHost":"api.trainingview.es","commit":"…"}
```

Tras cada deploy a producción, confirmar que `/api/health` reporta `mockApi:false`, `mockAuthDefault:false` y el `apiHost` correcto.

---

## 🛠️ Notas para mantenedores

Cualquier duda doctrinal sobre Jira workflow, naming, capacidades AI o convenciones del equipo se resuelve en el repo `handbook`. Si la respuesta no está allí, abrir issue en `handbook` antes de inventar una regla local. Procedimientos operativos (conectar MCPs, runners, importers) viven en el repo `skills`.

---

**Última actualización:** 2026-06-03 · Carles Siles (CTO).
