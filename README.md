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

El backend vive en el repo hermano `backend/` (`.NET 10`, dos hosts: `AppApi` en `localhost:5174`, `BackofficeApi` en `localhost:5274`, ambos prefijados `/api/v1/`).

| Modo | Comportamiento |
|---|---|
| `NEXT_PUBLIC_MOCK_API=true` (default en dev) | **MSW** intercepta cada fetch. El backend puede estar caído. |
| `NEXT_PUBLIC_MOCK_API=false` | Las peticiones llegan al backend real en `NEXT_PUBLIC_API_BASE_URL`. |

**Patrón de contratos:** cada llamada al backend pasa por `features/<x>/api/contracts/<endpoint>.contract.ts`. Los componentes nunca llaman `fetch` o `ky` directamente. Si un endpoint aún no existe en el backend real, se mockea aquí vía MSW hasta que el equipo backend lo implemente.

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

**Públicas** (accesibles sin auth):

- `/` Landing
- `/login`, `/register`, `/recovery`
- `/login/magic-link`, `/login/2fa`, `/register/verify`, `/recovery/confirm`
- `/logout` (server route — borra cookies, redirige a `/?logout=1`)

**Protegidas** (middleware redirige a `/login` si no hay sesión):

- `/inicio`, `/feed`, `/mensajes`
- `/planning/*`, `/monitoring/*`, `/social-training/*`
- `/negocio/*`, `/train-link/*`, `/marketplace`
- `/settings/*`, `/perfil/*`

**Backoffice** (solo operadores internos):

- `/admin/*` — gated por auth-admin

> ⚠️ El backoffice está en proceso de **extracción a una app Next.js independiente** (`apps/backoffice/` en puerto `:3200`). Ver §"Backoffice extraído" más abajo.

---

## 🏛️ Backoffice extraído (en curso)

Pedro está liderando la separación del área admin en una **app Next.js independiente** que vive bajo `apps/backoffice/` y arranca en puerto `:3200`. Branch: [`TV-573_init-backoffice`](https://github.com/TrainingView/frontend/tree/TV-573_init-backoffice).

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

El backoffice se conecta al `BackofficeApi` real (HTTP `:5274`) en lugar de MSW cuando configuras `NEXT_PUBLIC_MOCK_API=false` en `apps/backoffice/.env.local`:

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
4. Branding v2 del admin login (`apps/backoffice/app/admin/login/page.tsx`) **queda pendiente** — Pedro lo movió pero no lo migró visualmente

---

## 🎨 Branding v2 — estado de migración

Migración a la nueva identidad visual (lima neon `#ccff00` + Montserrat ExtraBold Italic + Hanken Grotesk + sistema plano sin sombras + pill universal). Spec completa en [`docs/BRANDING_V2_GUIDE.md`](./docs/BRANDING_V2_GUIDE.md).

| Page | Status v2 | Layout |
| --- | --- | --- |
| `/login` | ✅ | split-hero responsive |
| `/register` | ✅ | split-hero responsive |
| `/register/verify` | ✅ | split-hero responsive |
| `/register/welcome` (step 3) | ✅ | split-hero responsive |
| `/register/sso` (callback) | ✅ | multi-phase responsive |
| `/recovery` | ✅ | split-hero responsive |
| `/recovery/confirm` | ✅ | split-hero responsive |
| `/login/2fa` | ✅ | split-hero responsive |
| `/login/2fa/recovery` | ✅ | split-hero responsive |
| `/login/magic-link` | ✅ | split-hero responsive |
| `/login/sso` (callback) | ✅ | centered card (transient) |
| `/admin/login` (`apps/backoffice` :3200) | ✅ | split-hero responsive |

**🎉 12/12 pages auth migradas + 3 sub-auth admin — cierre 100% completo (auth + admin sub-flows).**

Adicionales migradas:

- `/admin/login/2fa` (TOTP) — split-hero responsive con `AdminTotpInput`
- `/admin/login/locked` (cuenta bloqueada) — centered card con `ShieldAlert`
- `/admin/login/recovery` (código backup) — split-hero responsive con uppercase input mono

Resto del producto (`/inicio`, `/planning/*`, `/settings/*`, etc) sin migrar todavía — esperará a que Laurent entregue mockups específicos.

### Decisiones cerradas

- **Fonts**: Montserrat + Hanken Grotesk cargadas vía `next/font/google` en `app/layout.tsx`
- **Tokens v2**: archivo único `app/branding-v2-tokens.css` con prefijo `--brand-v2-*`. Coexiste con tokens legacy `--color-*` durante migración
- **success / info v2**: deferred — pages que los necesiten usan `--color-success` / `--color-info` legacy hasta que Laurent entregue
- **Sport colors**: deferred — mismo principio

---

## 🛣️ URL Registry schema-driven (Stage 1)

Todas las URLs del producto están declaradas en **un solo archivo TypeScript** que genera constantes tipadas, JSON para backend, sitemap y matchers de middleware. Spec en handbook: [`url-routing-conventions.md`](https://github.com/TrainingView/handbook/blob/main/specs/03-constraints/url-routing-conventions.md).

```ts
// lib/routes/config.ts — SoT
export const routesConfig = {
  modules: {
    auth: { prefix: 'auth', pages: { login: { path: 'login', ... } } },
    app:  { prefix: '',     pages: { home:  { path: 'inicio' } } },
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

## 🛠️ Notas para mantenedores

Cualquier duda doctrinal sobre Jira workflow, naming, capacidades AI o convenciones del equipo se resuelve en el repo `handbook`. Si la respuesta no está allí, abrir issue en `handbook` antes de inventar una regla local. Procedimientos operativos (conectar MCPs, runners, importers) viven en el repo `skills`.

---

**Última actualización:** 2026-06-02 · Carles Siles (CTO).
