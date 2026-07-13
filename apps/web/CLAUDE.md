# Frontend · TrainingView

Single source of truth for engineering decisions in this repository. Workspace-wide rules live in `../CLAUDE.md`; when this file and the root file disagree about a frontend-specific concern, this file wins.

## 0. Repositorios hermanos del workspace

Aunque hayas entrado solo a este repositorio, el código frontend forma parte de un workspace con **cuatro repos** que se mantienen alineados. Conviene clonarlos todos en la misma carpeta padre:

```text
TRAININGVIEW/
├── frontend/   ← este repo (Next.js 15 — producto)
├── backend/    ← API .NET 10 + PostgreSQL (producto, repo hermano)
├── handbook/   ← reglas operativas del equipo (workflow Jira, naming, capacidades AI)
└── skills/     ← procedimientos técnicos reutilizables (conectores MCP, runners, importers)
```

### Por qué te interesan los otros tres

- **`backend/`** define los contratos HTTP que consume este frontend. Si tocas un contrato Zod en `features/<x>/api/contracts/`, verifica que el endpoint real existe en `backend/src/apps/webApi/` o avisa al equipo backend.
- **`handbook/`** ([github.com/TrainingView/handbook](https://github.com/TrainingView/handbook)) es la fuente de verdad para nombrar ramas, escribir commits, gestionar tickets Jira y entender qué puede hacer un asistente de IA en este proyecto. Léelo **antes** de proponer cambios en Jira o naming.
- **`skills/`** ([github.com/TrainingView/skills](https://github.com/TrainingView/skills)) contiene los procedimientos operativos: cómo conectar el MCP de Jira, cómo lanzar un runner, cómo importar desde Figma. Si necesitas configurar algo de tu entorno y no encuentras la guía, mira ahí primero.

### Si no tienes acceso

Los cuatro repos son privados de la organización **TrainingView** en GitHub. Si al clonar recibes un error de autenticación o un `404`:

1. Verifica que tu usuario GitHub está añadido como `Member` de la organización **TrainingView**.
2. Verifica que tu *Personal Access Token* (fine-grained) tiene scope mínimo de lectura para los repos que necesitas.
3. Si lo anterior no resuelve, **solicita acceso al CTO Carles Siles** (`carles.siles@aieverdejoperez.com`).

### Sincronización

El script `../sync.ps1` en la raíz del workspace mantiene los cuatro repos en sus respectivos `main` con un solo comando:

```powershell
powershell -ExecutionPolicy Bypass -File .\sync.ps1
```

Ejecútalo al iniciar cada sesión para asegurar que trabajas sobre la doctrina vigente.

## 0.1. Personal operator layer (opcional)

Si la sesión de Claude corre en una máquina donde `gh auth status` reporta el GitHub user **`carlescsb1990`**, o `git config user.email` devuelve **`71840321+carlescsb1990@users.noreply.github.com`** (o equivalente personal), entonces existe un layer operativo adicional en `../carles.md` (workspace root, fuera del repo). Ese archivo no se commitea — si no existe, ignora esta sección.

Cuando existe, complementa (no sustituye) las reglas de este documento.

## Documentos SDD del producto TrainingView (single source of truth en handbook)

> **Principio SDD aplicado**: los docs Charter/Constitution/Spec/Roadmap NO se duplican entre repos. Viven en el repo `handbook` como un set unico para todo el producto TrainingView. Este repo (producto) solo tiene CLAUDE.md (instrucciones propias) + CHANGELOG.md (historial propio).

Tabla SDD del producto (single source of truth, repo hermano `handbook`):

| Doc | Donde vive | Para que sirve |
|---|---|---|
| Charter | `../handbook/PROJECT_CHARTER.md` | 8 fases SDD del producto + semaforo estado |
| Constitution | `../handbook/CONSTITUTION.md` | Stack, principios, estandares, quality gates de FE + BE |
| Spec resumen | `../handbook/SPEC.md` | TLDR + pointer a spec ejecutable |
| Spec ejecutable | `../handbook/docs/specs/spec.md` | QUE construye el producto (cross-repo) |
| Roadmap | `../handbook/ROADMAP.md` | Estado + proximos pasos producto |
| Doctrina Jira / branches / commits | `../handbook/specs/03-constraints/jira-task-methodology.md` | Workflow obligatorio para tickets + ramas + commits |
| Vision producto | `../handbook/specs/00-vision/product-vision.md` | Que es y que NO es TrainingView |
| Capabilities AI | `../handbook/specs/01-core-capabilities/` | Que puede hacer el asistente IA en cada area |
| Constraints | `../handbook/specs/03-constraints/` | Reglas duras cross-stack (RGPD, API conventions, etc) |

Tabla docs LOCALES de este repo (instrucciones especificas):

| Doc | Path | Para que sirve |
|---|---|---|
| Instrucciones repo | `CLAUDE.md` (este archivo) | Stack repo, comandos, estructura, reglas especificas |
| Historial propio | `CHANGELOG.md` | Cambios significativos en este repo |
| README publico | `README.md` | Onboarding tecnico para devs externos |
| ⭐ SIKU producto/metodología | `docs/SIKU_PRODUCT_SPEC.md` | **Autor: Carles Siles — MANDA sobre los otros dos docs SIKU.** Decisiones de producto firmadas + secciones `[CARLES]` que solo él rellena |
| SIKU arquitectura | `docs/SIKU_SPEC.md` | SDD del motor SIKU (superficies, endpoints, tools, SSE, seguridad). Leer el Revision Log antes de asumir vigente nada |
| SIKU autolearning | `docs/SIKU_LEARNING_SPEC.md` | Feedback, pattern cache, memoria por atleta, eval harness, router v2 |
| ⭐ SIKU auto-mejora (estrategia) | `docs/SIKU_SELF_IMPROVEMENT_STRATEGY.md` | Data flywheel, política de tokens en cascada, camino al modelo propio (N1→N2→N3: teacher abierto, DPO, Orca, QLoRA), guardarraíles dedup/PII/DPIA, restricción ToS. Investigación con fuentes |
| ⭐ SIKU roadmap competitivo | `docs/SIKU_COMPETITIVE_ROADMAP.md` | Qué falta para ser el mejor del mercado: capacidades vs líderes (WHOOP/Oura/Strava/Athletica…), gaps técnicos reales, qué desbloquea SIKU ya (Trust&Safety, Explicabilidad) vs qué bloquea Pedro (dato ejecutado, carga, wearables, scheduler) / Carles (metodología). Con fuentes |
| ⭐ SIKU checklist de encendido | `docs/SIKU_GO_LIVE_CHECKLIST.md` | Runbook para poner la ANTHROPIC_API_KEY en beta-siku: qué encender, qué no tocar, pasos post-key (evals, baseline, ahorros) |
| Mapa Figma | `docs/FIGMA_MAP.md` | nodeIds de cada pantalla en Figma (fileKey `YYxnM1ZL3VM9VXW3c0NPYj`) — consultar antes de tocar layout/estilos |

Tabla repos hermanos para consultar info externa:

| Repo | URL | Para que |
|---|---|---|
| handbook | https://github.com/TrainingView/handbook | Doctrina TrainingView (incluye los 5 docs SDD del producto) |
| skills | https://github.com/TrainingView/skills | Procedimientos operativos reutilizables (conectores MCP, runners) |
| backend | https://github.com/TrainingView/backend | El otro lado del HTTP |
| aieverdejo handbook | https://github.com/AIE-VERDEJO-PEREZ/aie-handbook | Handbook empresa madre AIE (corporativo, no producto) |

**Regla operativa**: antes de cualquier tarea, el agente IA o ingeniero verifica que los docs SDD del handbook estan actualizados. Si encuentra drift entre handbook y realidad codigo, abrir PR de update al handbook antes de continuar.

## 1. What this codebase is

Product-facing web client for TrainingView. Next.js 15 App Router, TypeScript strict, server-rendered or client-rendered per route. The backend is a separate repository (`../backend/`) split into two .NET 10 hosts: `AppApi` (product-facing) and `BackofficeApi` (internal/admin). Communication is HTTP/JSON over a typed contract layer; there is no direct module coupling across repositories.

## 2. Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack dev) + React 19 |
| Language | TypeScript strict |
| Styling | Tailwind 4 + Class Variance Authority + Radix Primitives + Lucide icons (no shadcn) |
| State | TanStack Query (server) · Zustand (client) · nuqs (URL) |
| Validation | Zod + react-hook-form |
| HTTP | ky |
| i18n | Custom ligero (`lib/i18n/`: dictionaries + `useDict` + locale prefix `/{locale}/`). next-intl fue retirado. |
| Mocks (dev) | MSW intercepting at the network layer |
| Tests | Vitest (unit) · Playwright (e2e) |
| Lint/format | Biome (`npm run lint`) |
| Security scan | Semgrep + custom rules in `semgrep.yml` |

Authoritative manifest: [package.json](./package.json). When the stack drifts, this section is wrong and should be updated.

## 3. Run

```bash
npm install
npm run dev         # http://localhost:3100 — Turbopack, MSW active when NEXT_PUBLIC_MOCK_API=true
npm run build       # production bundle
npm run typecheck   # tsc --noEmit
npm run test        # vitest
npm run lint        # biome check
npm run tokens:audit  # blocks pre-commit if hex literals / hardcoded shadows / static bg-* classes appear
```

Dev port is fixed at **3100**. Do not change without updating the backend CORS allow-list (`backend/src/apps/webApi/appsettings.Development.json`).

## 4. Backend integration

The backend is real for: auth (login, register, refresh, change-password, forgot/reset password, verify-email, sessions), user profile (read/update/sports/zones), onboarding (progress/step/skip/complete/sport-questionnaire), user contracts (visibility, rules), training-session activities, backoffice (operator login, user list, audits, sports catalog, coupons). Everything else is mocked exclusively in frontend/MSW (`features/<x>/api/mocks/`). See [`handbook/specs/03-constraints/politica-mocks-fe-be.md`](https://github.com/TrainingView/handbook/blob/main/specs/03-constraints/politica-mocks-fe-be.md) for the current FE↔BE mock policy.

> ⚠️ **"Real en backend" ≠ "activado".** Un endpoint solo deja de mockearse si su módulo está
> en `MODULE_REAL_PATHS` **y** el módulo aparece en `NEXT_PUBLIC_REAL_APP_MODULES` del entorno.
> `training-session` (POST /activities, POST /activities/{id}/schedule, GET /activities/calendar)
> lleva tiempo implementado en backend y persiste en Postgres, pero **no estaba declarado** en
> `real-app-modules.ts`: no había forma de activarlo. Ya lo está; falta añadir `training-session`
> a `NEXT_PUBLIC_REAL_APP_MODULES` en el servicio beta.
>
> La fuente de verdad de qué expone el backend es el OpenAPI commiteado en `api-spec/`
> (ver [`docs/API_CODEGEN.md`](./docs/API_CODEGEN.md)), no esta lista en prosa.

### Base URLs (development)

| Host | URL |
|---|---|
| `AppApi` | `http://localhost:5174` (HTTPS: `https://localhost:7163`) |
| `BackofficeApi` | `http://localhost:5274` (HTTPS: `https://localhost:7263`) |

All backend routes are prefixed `/api/v1/...`. The frontend client adds that prefix once via `NEXT_PUBLIC_API_BASE_URL`. Authoritative source: `backend/src/Apps/<App>/Properties/launchSettings.json`.

### Mode switch

| `NEXT_PUBLIC_MOCK_API` | Behaviour |
|---|---|
| `true` (default) | MSW intercepts every fetch and replies from `lib/api/mocks/` or `features/<feature>/api/mocks/`. Backend can be down. |
| `false` | Requests reach the real backend at `NEXT_PUBLIC_API_BASE_URL`. CORS, JWT, and cookies become live. |

For local integration, start the backend Docker-first (PostgreSQL must be up before any API): `docker compose up -d` from the backend repo root, then `cd backend/src/apps/webApi && dotnet run`. Without Docker the database does not boot and neither API starts. Set `NEXT_PUBLIC_MOCK_API=false` plus `NEXT_PUBLIC_API_BASE_URL=http://localhost:5174/api/v1` in `.env.local` to point the frontend at the live host.

### Estrategia beta/staging: mock-first con real selectivo (⭐ directiva Carles 2026-06-17)

**Regla de producto para beta**: que cada apartado **cargue en REAL lo que el backend ya tiene implementado, y en MOCK lo que aún no**. Es decir: si el endpoint existe en `backend/src/apps/webApi/Endpoints` → pasa por BD/backend real; si no → MSW lo sirve mockeado para que la pantalla cargue igual. Según se van implementando endpoints, se pasan de mock a real **añadiendo su módulo a `NEXT_PUBLIC_REAL_APP_MODULES`** (ver `shared/auth/real-app-modules.ts`, que es la fuente de verdad de qué paths son reales por módulo).

Esto exige que **beta corra mock-first** aunque sea build de producción. Por eso:

| Entorno | `NEXT_PUBLIC_APP_ENV` | `NEXT_PUBLIC_MOCK_API` | `NEXT_PUBLIC_REAL_APP_MODULES` | Resultado |
|---|---|---|---|---|
| **beta / staging** | `staging` | `true` | `auth,onboarding,user-profile,user-contracts` (lo implementado hoy) | MSW sirve lo no implementado; lo listado pega al backend real. |
| **prod real (main)** | `production` (default) | `false` | (n/a) | Todo real. MSW PROHIBIDO (lo bloquea `lib/env.ts`). |
| **dev local** | `development` | `true` | vacío (todo mock) o lo que quieras probar real | Offline-friendly. |

- `lib/env.ts` permite `MOCK_API=true` en build de producción **solo** si `NEXT_PUBLIC_APP_ENV=staging`. En prod real sigue prohibido (hard-fail en boot).
- Al implementar un endpoint nuevo en backend: añade su fragmento de path al módulo correcto en `real-app-modules.ts` y/o el módulo a `NEXT_PUBLIC_REAL_APP_MODULES` del servicio beta → deja de mockearse y pasa por BD.
- **Nunca** quitar un módulo ya real para volver a mock (directiva `no-downgrade-to-mock`).

### Contract layer (mandatory pattern)

Every backend call goes through a contract file. Each file declares:

1. A Zod schema for the request body (when applicable).
2. A Zod schema for the response — strict, no `.passthrough()` unless the backend response is explicitly tolerated for legacy reasons.
3. A typed async function that calls `apiClient` (ky), parses the response, and returns the inferred type.

Components never call `fetch`, `ky`, or invent ad-hoc URLs. They consume the contract function. MSW handlers match the same URL the contract uses, so swapping between mock and real mode is a single env flag.

**Location** — two surfaces during the active migration tracked in TV-526:

- ⭐ **New canonical** (target state): `features/<feature>/api/contracts/<endpoint>.contract.ts`, one file per endpoint, co-located with the feature that consumes it. Same shape for `features/<feature>/api/mocks/<endpoint>.handlers.ts` and `features/<feature>/api/queries/use-<thing>.ts`. See §10 for the full pattern.
- ⏳ **Legacy** (in migration): `lib/api/contracts/<feature>.contract.ts`, monolithic per-feature. New code MUST land in the new location. Legacy stays as transparent re-export until every importer points at the new path; then it is deleted (tracked in TV-533).

### JSON casing

The backend host serializes camelCase by default. Frontend contracts may demand snake_case (historical), in which case the backend record annotates each property with `[JsonPropertyName("snake_case")]`. When you add a new contract, decide casing once and use it consistently in the Zod schema. Prefer snake_case for fields that carry meaningful underscores (`access_token`, `expires_at`), camelCase for everything else.

### Adding a new endpoint

1. Write the Zod schema in `features/<feature>/api/contracts/<endpoint>.contract.ts` (canonical) — **not** `lib/api/contracts/` (legacy, in migration).
2. Add an MSW handler in `features/<feature>/api/mocks/<endpoint>.handlers.ts` so the UI can be developed offline.
3. **Verificar si el endpoint ya existe en el backend real.** Inspeccionar `backend/src/Apps/AppApi` y `backend/src/Apps/BackofficeApi`:
   - **Existe** → consumirlo directamente; mantener el handler MSW solo para desarrollo offline.
   - **No existe** → mantener o crear el mock en frontend/MSW y registrar el gap como trabajo backend real en Jira. **No crear transport-only mocks en el backend** (política retirada 2026-06-25; ver [`handbook/specs/03-constraints/politica-mocks-fe-be.md`](https://github.com/TrainingView/handbook/blob/main/specs/03-constraints/politica-mocks-fe-be.md)).
4. Once the real backend endpoint exists, flip the module in `NEXT_PUBLIC_REAL_APP_MODULES` (or `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES`) and verify the contract parses the live response.

Never duplicate business logic on the frontend that belongs in the backend. The Zod schema is a transport contract, not a domain model.

## 5. Repository layout

Monorepo: **`apps/web`** (esta app — producto usuario) + **`apps/back-office`** (admin, app
Next.js independiente con su propio dominio) + **`apps/siku-service`** (motor IA SIKU — servicio
Next.js API-only en Railway, doctrina propia en `apps/siku-service/CLAUDE.md`) +
**`packages/siku`** (`@tv/siku` — lógica SIKU compartida: router, KB, tools, schemas Zod, agentic
loop; sin dependencia de Next.js). El área admin ya NO vive aquí; consume esta app
solo vía `@shared/*`. Estructura de `apps/web`:

```
app/                  Next.js App Router routes
  (landing)/          public marketing pages (indexadas en sitemap)
  (auth)/             /auth/* — login, sign-up, recovery, magic-link, SSO, 2FA
  (app)/              authenticated product area (/home, planning, settings, ...)
  (onboarding)/       onboarding flow
  sitemap.ts robots.ts   SEO nativo Next 15 (desde el registry de rutas)
features/<x>/         ⭐ canónico — bounded contexts (api/ + components/ + pages/)
shared/               ⭐ canónico — design tokens, ui primitives, analytics, forms
components/ lib/       ⏳ legacy — migrándose a features/ + shared/
lib/
  api/                ky client + contracts + MSW mocks + query hooks (legacy)
  auth/               session (access token EN MEMORIA) + refresh-token logic
  i18n/               i18n custom: locales, dictionaries, withLocale, link
  routes/             config.ts (SSoT de URLs) → gen.ts + routes.json + sitemap.gen
  theme/              applyTheme + brand palettes
scripts/              audits (tokens, boundaries, sitemap), route-gen, security
docs/                 engineering docs (BRAND_SYSTEM, ROUTES, SITEMAP, audits/)
```

> ⭐ **Routing de la sección season:** vive bajo `/season/[seasonSlug]/*` — el slug es híbrido `slugify(nombre)-<sufijo de id>` y se resuelve SOLO por el sufijo (renombrar no rompe URLs; slugs stale se canonicalizan), con puentes legacy desde las rutas antiguas. Detalle y matriz completa en [`docs/ROUTES.md`](./docs/ROUTES.md); helpers en `features/planning/seasons/lib/season-slug.ts`.

## 6. Engineering rules

| Rule | Why |
|---|---|
| **View/container split for every screen-level component** | Re-exporting a design from Figma must not touch logic. The `*-view.tsx` is the regenerable visual surface; the `*-container.tsx` wires data and stays stable. See §10. |
| **Split-on-export: ninguna pantalla sin `<screen>-view-props.ts` + `<screen>-view.tsx` + `<screen>-container.tsx`** | El diseño se re-exporta a menudo; el re-import regenera solo el view contra el contrato estable (`<screen>-view-props.ts`) y nunca toca `api/`. El marcador `// figma-frame:` activa el guard B10. Ver [`docs/DESIGN_IMPORT_GUIDE.md`](./docs/DESIGN_IMPORT_GUIDE.md) + spec en `docs/superpowers/specs/2026-06-04-figma-reimport-safe-design.md`. |
| **`*-view.tsx` MUST NOT import from `api/`** (own feature's or any other's) | The view is pure presentation; if it talks to the network its replaceability is lost. Enforced by `npm run boundaries:audit` (rule B8). |
| No mocks in components | Components must be agnostic of dev/prod mode. Mocks live exclusively in `features/<x>/api/mocks/` (or legacy `lib/api/mocks/` during migration). |
| **Cada endpoint SIEMPRE deja su mock MSW** (request + response + escenarios de error) | Regla de oro: el frontend funciona **sin backend** (`NEXT_PUBLIC_MOCK_API=true`) gracias al contrato Zod + el mock MSW. Nunca dejar un endpoint sin mock: rompería la app y bloquearía el trabajo paralelo. Cuando llegue el backend real, el mock se ajusta o se retira sin crear stubs backend provisionales. |
| **URLs: slugs en INGLÉS, sin español. Toda URL se declara en `lib/routes/config.ts`** | Los slugs son identificadores estables, no contenido — no se traducen (el contenido se localiza con `useDict`). Todas las áreas en inglés: `/auth/login`, `/auth/sign-up`, `/home`, `/messages`, `/planning/calendar`, `/settings/profile`, `/company`, `/onboarding/intro`. **Prohibido** reintroducir slugs en español (`/inicio`, `/mensajes`, `/empresa`…). Auth bajo `/auth/`; locale prefix `always` (`/{locale}/...`). Ninguna URL como string suelto en el código: se declara en `config.ts` (SSoT) + `npm run routes:gen`. Decisión: [`docs/adrs/routing-002-url-conventions.md`](./docs/adrs/routing-002-url-conventions.md). |
| No hex literals, no hardcoded shadows, no static `bg-white`/`text-black` | Tokens are the only way to keep 19 brand themes coherent. `npm run tokens:audit` enforces this in pre-commit. |
| Use `var(--color-*)`, `var(--radius-*)`, `var(--shadow-*)` | Brand theme variables are set by `applyTheme()` and switched at runtime. |
| Validation at the boundary only | Zod parses on the way in (network response) and on the way out (form submission). Inner functions trust their types. |
| Logout always goes through `/logout` server route | Cookie deletion happens server-side; client then lands on `/?logout=1`. Single exit path. |
| `getAccessToken` is the only place that reads the token | Avoid scattering token access; refresh logic lives in `apiClient.afterResponse`. |
| Type-check before pushing | `npm run typecheck` is part of CI and pre-push. |
| Tests for contracts and utilities | E2E covers golden paths; unit covers parsing, transforms, and edge cases. |
| **Doc funcional al día** — al cambiar una página/feature, actualizar su doc en [`docs/functional/<página>.md`](./docs/functional/) en el mismo cambio | La documentación funcional (TV-549) es la spec viva de qué hace cada apartado; si el código cambia y el doc no, deja de ser fuente de verdad. Cada doc cita sus archivos fuente en la cabecera: si tocas esos archivos, revisa el doc. Índice + regla en [`docs/functional/README.md`](./docs/functional/README.md). |

### 6.0 Checklist obligatoria al generar un apartado/pantalla nuevo

> Nacida de las correcciones reales del flujo auth/SSO (2026-06). Cada punto existe porque
> su ausencia produjo un defecto que hubo que rehacer. NO se da por terminado ningún apartado
> nuevo sin cumplir TODOS los puntos. (Formalizada en beta tras el review de la rama `laurent`.)

1. **Figma PRIMERO, con SPEC EXACTO, no a ojo.** Localizar el frame real vía MCP de Figma (fileKey `YYxnM1ZL3VM9VXW3c0NPYj`, mapa en [`docs/FIGMA_MAP.md`](./docs/FIGMA_MAP.md)) y pedir `get_design_context` del componente/frame concreto para leer **medidas, posición y color en px reales** — nunca dimensionar "a ojo" desde un screenshot. Construir 1:1: layout, copy, iconos exactos, tamaños, alineación.
2. **Componentes canónicos, nunca réplicas.** Consultar [`docs/CANONICAL_COMPONENTS.md`](./docs/CANONICAL_COMPONENTS.md) y reutilizar (`Pill`, `AccentLine`, `BrandLockup`, `Button`, `SocialButton`…). Si la primitiva no cubre el caso, se amplía, no se forkea con `<span>`+`style`.
3. **Solo tokens `var(--*)` QUE EXISTEN.** Verificar con grep en `app/brand-tokens.css` / `lib/theme/themes.ts` antes de usar un token. Cero `style` inline para color/espaciado; micro-interacciones vía `--motion-*`.
4. **Endpoint nuevo = 4 piezas en el mismo cambio:** contrato Zod + handler MSW (con triggers de error) + fixture que refleja la respuesta REAL del contrato + caso en el test golden-parse (`features/<x>/api/contracts/*-mocks.contract.test.ts`).
5. **Cero fallos silenciosos.** Toda acción async desde UI lleva `catch` con feedback visible y traducido. Un botón que no hace nada al fallar es un bug.
6. **i18n completo o nada.** Una clave nueva se añade al interface + los **7 locales** (es/en/ca/fr/de/it/pt) en el mismo commit.
7. **Logo de marca SIEMPRE presente en auth.** El wordmark `BrandLockup` arriba-izquierda en toda pantalla de auth, aunque el componente Figma del hero lo omita.
8. **Renderizar en la RUTA real y revisar wrappers de página.** Los `*-view.tsx` de auth son split-screen full-bleed (gestionan su propio `min-h-screen`); el `*-page.tsx` renderiza el container directo (`return <XContainer />`), nunca en un wrapper centrado. Verificar en la URL real.
9. **Responsive 100% + verificación antes de afirmar "hecho".** Cero overflow horizontal, `w-full max-w-[N]`, breakpoints sm/md/lg. `typecheck` + tests + `tokens:audit` + `boundaries:audit` + biome en verde, **y** captura en navegador real (mock) comparada lado a lado con el frame de Figma — ejecutar `npm run fidelity:check` (score ≥ 85; ver skill `figma-implementation` Fase 3). Lo no verificado se reporta como no verificado.

### 6.1 Convención de commits (obligatoria)

Los commits se escriben **en español** y **explican lo hecho por puntos**, como un SDD engineer — no mensajes flojos de una línea. El subject sigue el formato del handbook (`tipo(scope): resumen`); el **body es obligatorio** y desglosa el cambio:

```text
tipo(scope): resumen breve en imperativo

Contexto/por qué en una frase si aporta.

- Punto concreto de lo que se cambió (archivo o área).
- Otro cambio, con el efecto o la razón.
- Decisión tomada y su motivo si no es obvia.
- Riesgo, pendiente o coordinación necesaria (ej. backend/Pedro).
```

Reglas:
- **Español** en subject y body (el equipo lo lee). Términos técnicos exactos.
- **Por puntos**: cada cambio significativo es una viñeta. Nada de "varios fixes".
- **El porqué cuando no es obvio**: un commit es documentación; el `git log` debe contar la historia sin abrir el diff.
- **Verificación**: si hubo build/tests/verificación, mencionarla ("242 tests verde", "verificado con build de producción").
- Subject ≤ ~72 chars; el detalle va al body.

### 6.2 Flujo de ramas: `beta` + Pedro mergea `main` (obligatoria)

Desde 2026-06-03, el flujo de integración del workspace (frontend, backend, backoffice) es:

- **Todo el equipo trabaja sobre `beta`** — la rama de integración compartida. En `beta` **se puede pushear libremente** (features mergean a `beta`, o push directo de cambios pequeños). No pasa nada si se pushea a `beta`.
- **Solo Pedro mergea `beta` → `main`.** Es el responsable del merge a `main` para todos los repos/áreas. Nadie más toca `main` directamente.
- Por tanto: **nunca pushear directo a `main`** ni proponer/ejecutar merges a `main`. El trabajo terminado y verificado se deja en `beta`; Pedro decide cuándo va a `main`.
- `main` queda como rama estable/producción, controlada por una sola persona.

### 6.3 ⚠️ Límite de propiedad — trabajo de diseño / re-export (VINCULANTE)

> **Si esta sesión de Claude está haciendo trabajo de DISEÑO o RE-EXPORT de pantallas** (importar de Figma, regenerar UI, maquetar, ajustar visual), edita **ÚNICAMENTE los `*-view.tsx`** (la capa visual regenerable del split view/container). **Esa es la única superficie del rol de diseño.**

**NO toques nada de lo siguiente — lo gestiona Carles (dueño del frontend); tocarlo rompe el proyecto:**

- **Mockups / assets de diseño / exports crudos de Figma** y cualquier pipeline de import.
- **Contratos** (`features/*/api/contracts/*.contract.ts`), **mocks MSW** (`features/*/api/mocks/`), **fixtures**, y `lib/data/*` (datos seed).
- **Sistema de diseño** (`shared/`, tokens), **i18n** (`lib/i18n/*`, diccionarios), **middleware**, **rutas** (`lib/routes/`).
- **Containers** (`*-container.tsx`), **queries**, **stores**, lógica de negocio.

**Cada `*-view.tsx` se deja i18n-ready:** la copy sale del patrón i18n vigente (`useDict`), **cero strings hardcoded**; el view no importa de `api/` (regla B8) y respeta el contrato `*-view-props.ts` (regla B10). Si un cambio necesita tocar algo fuera de los `*-view.tsx` (contrato, mock, dato, i18n, diseño), **NO lo hagas: déjalo anotado para Carles**. El re-export de diseño jamás modifica la capa de datos ni la de mock.

> ⭐ **Cómo se escribe una view compliant (rutas por `ROUTES.*`, copy por `useDict`, tokens, primitivas, sin hardcodes): spec estricta en [`docs/VIEW_AUTHORING.md`](./docs/VIEW_AUTHORING.md).** Léela antes de tocar una view. Radar advisory: `npm run view-authoring:audit`.

Motivo: el flujo split-on-export separa la capa visual (regenerable por diseño) de la capa estable (datos/mock/i18n, propiedad de Carles). Mezclarlas en un re-export destruye trabajo y desincroniza el proyecto.

**Enforcement — `beta` directo + DESIGN LOCK local (actualizado 2026-06-17).** El rol de diseño (Laurent) trabaja **EN `beta`** como el resto del equipo, **NO en la rama `laurent`/`design/*`**. Como `beta` es push libre, la restricción view-only es **LOCAL** y se arma con el toggle `touch .design-lock` (obligatorio al iniciar sesión de diseño), que activa **dos capas**:
1. **Hook PreToolUse de Claude** ([`apps/web/scripts/laurent-view-only-hook.mjs`](./scripts/laurent-view-only-hook.mjs)) — bloquea *editar* cualquier fichero fuera de la capa de views antes de que ocurra.
2. **`pre-commit`** ([`.husky/pre-commit`](../../.husky/pre-commit) → `audit-view-scope.mjs`) — aborta el *commit* si hay staged algo fuera de views.

Contrato operativo del rol: [`CLAUDE.laurent.md`](./CLAUDE.laurent.md). [`.github/CODEOWNERS`](../../.github/CODEOWNERS) sigue marcando la capa estable (api/, lib/, shared/, i18n, rutas, .github) como propiedad de Carles para cualquier cambio que llegue por PR.

> ⚠️ **Tradeoff del cambio a `beta` directo:** se PIERDE el gate de CI por PR (`view-scope-guard`) y el skill `laurent-merge-review` deja de aplicar (ya no hay merge `laurent`→`beta`). La única línea de defensa pasa a ser el `.design-lock` (sus dos capas locales). Si se quiere una red post-push, añadir un check que corra en push a `beta` y AVISE (no bloquea) cuando un commit tocó fuera de views.

## 7. Security baseline

- Custom Semgrep rules in `semgrep.yml`: `tv-no-inline-mocks`, `tv-cookie-security`, `tv-no-hardcoded-secret`.
- Continuous scan via pre-commit + on-demand `npm run security:audit`.
- Cookies set by the server route should be HttpOnly, Secure (in HTTPS), SameSite=Lax. Open findings are tracked internally; do not silently fix a cookie/CSP issue without an audit entry.
- Access tokens should live in memory only. Any deviation from this rule must be tracked as a security finding.
- The refresh handshake is a single retry per 401, gated by `X-TV-Auth-Retry` to prevent loops.

### 7.1 Periodic security audits (mandatory)

Security audits run on a fixed cadence — see [`docs/SECURITY_PROTOCOL.md`](./docs/SECURITY_PROTOCOL.md):

| Trigger | Scope |
|---|---|
| Quarterly | Full scan of 14 vectors |
| Pre-release to staging | Delta scan since last audit |
| PR touching auth/session | Targeted auth scan |
| PR adding a 3rd-party SDK | Targeted CSP + secrets + cookies |
| On-demand | As requested |

When you touch auth, session, cookies, CSP, or any 3rd-party SDK integration, **open or update the current audit entry** — do NOT silently fix a security issue without tracking it.

## 8. Known cross-stack gaps to track

These are the integration items that need closure before declaring the frontend production-ready against the real backend. Update or remove this section as gaps close.

| Gap | Owner |
|---|---|
| Some admin contracts call `/admin/*` while the canonical backend prefix for backoffice is `/api/v1/backoffice/*`. Backend now exposes both via mocks; align frontend on `backoffice/*` when wiring the real backoffice flow. | Frontend |
| `PATCH /users/me/profile` is mocked while the real backend only exposes `PUT`. Decide whether profile updates remain full-replace (PUT) or partial (PATCH) and align both sides. | Frontend + Backend |
| Several public auth flows (SSO, magic-link, validate-promo) still hit frontend MSW mocks; 2FA verify/recovery are real when `auth` is enabled in `NEXT_PUBLIC_REAL_APP_MODULES`. | Backend |

## 9. Governance scripts

Three custom audits guard the new architecture. CI runs them on every push.

| Script | Purpose | Default scope |
|---|---|---|
| `npm run tokens:audit` | No hex literals, no `bg-white`, no `rounded-[12px]`, no `[#hex]` utilities | `features/` + `shared/` |
| `npm run boundaries:audit` | No cross-feature imports, no raw `<button>`/`<input>`, no direct `useForm` | `features/` + `shared/` |
| `npm run audit:all` | tokens + boundaries + typecheck + lint | same |
| `npm run audit:legacy` | Same audits but across `components/` + `app/` + `lib/` for burndown tracking | full repo |
| `node scripts/rewrite-tokens.mjs [--dry]` | Mechanical hex → token rewriter (used during the May 2026 mass cleanup that brought the legacy code from 696 violations to 0) | all |

Pre-commit (`.husky/pre-commit`) runs lint-staged which applies Biome + the audits to staged files. Pre-push (`.husky/pre-push`) runs the full audit suite. CI workflow in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

## 10. Component split (view/container) + vertical slicing `api/`

> ⭐ **Para importar un diseño nuevo** (Figma, HTML, capturas), lee primero [`docs/DESIGN_IMPORT_GUIDE.md`](./docs/DESIGN_IMPORT_GUIDE.md). Es la referencia operativa concreta de qué tocar y qué NO tocar. Esta sección §10 explica el patrón canónico; la guía de import lo aplica paso a paso.

Tracked in TV-526 + subtareas TV-527…TV-534. The canonical structure for every feature is:

```text
features/<feature>/
  api/
    contracts/
      <endpoint>.contract.ts        ← one file per endpoint, Zod schemas + typed call fn
      ...
      index.ts                       (barrel)
    mocks/
      <endpoint>.handlers.ts        ← MSW handlers per endpoint
      fixtures/                      (JSON snapshots)
      index.ts                       (barrel exports the feature's handlers[])
    queries/
      use-<thing>-query.ts          ← TanStack Query hooks (queries + mutations)
      use-<thing>-mutation.ts
      index.ts
  components/
    <screen>-view.tsx               ← visual ONLY · props in / events out · no fetch · no hooks de datos
    <screen>-container.tsx          ← wires queries/mutations + state · renders <ScreenView .../>
  pages/                            ← route-level composition that renders the container
  store.ts                          ← zustand state local al feature
  index.ts                          ← barrel público de la feature
```

> ⭐ **Anidar por pantalla cuando el feature crece (>2-3 pantallas).** La estructura plana
> de arriba vale para features de pocas pantallas (auth, account, siku, performance,
> user-profile). Cuando un feature tiene varias pantallas distintas (p.ej. **planning** =
> calendar / sessions / seasons / activities), cada pantalla pasa a ser un **slice vertical
> autocontenido** dentro del feature, para que no se vuelva un caos saber qué es de qué:
>
> ```text
> features/planning/
>   calendar/   { api/{contracts,mocks,queries}, components/{view,container,view-props}, index.ts }
>   sessions/   { ídem }
>   seasons/    { ídem · _shared.ts vive aquí si es propio de la pantalla }
>   activities/ { ídem }
>   index.ts    ← barrel público: re-exporta contratos/queries de las pantallas (SIN msw)
>   mocks.ts    ← agrega los handlers MSW de todas las pantallas (separado del barrel)
> ```
>
> Regla: el barrel público del feature (`index.ts`) re-exporta solo contratos/queries; los
> handlers MSW se agregan aparte (`mocks.ts`) para no arrastrar `msw` al bundle de componentes.
> Los componentes consumen `@/features/planning`; el worker MSW importa de `@/features/planning/mocks`.

### Why split view from container

A re-export from Figma (manual o vía Code Connect / Anima / Locofy) toca solo el `*-view.tsx`. El contract, el container, los hooks y los tests sobreviven. Sin split, cada rediseño obliga a rehacer la lógica.

El contrato visual entre diseñador y dev son las `<ScreenViewProps>`: campos tipados que el container rellena. Ampliar las props es una decisión explícita; nunca aparece por sorpresa de un re-export.

### Plantilla mínima

```tsx
// login-view.tsx — visual puro
export interface LoginViewProps {
  email: string;
  password: string;
  remember: boolean;
  loading: boolean;
  errorMessage?: string;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onRememberChange: (v: boolean) => void;
  onSubmit: () => void;
  onSsoClick: (provider: 'google' | 'apple' | 'microsoft') => void;
}

export function LoginView(props: LoginViewProps) {
  // JSX + tokens + primitivas. Sin imports de api/.
}
```

```tsx
// login-container.tsx — wiring estable
'use client';
import { useState } from 'react';
import { useLoginMutation } from '../api/queries';
import { LoginView } from './login-view';

export function LoginContainer() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const mutation = useLoginMutation();

  return (
    <LoginView
      email={email}
      password={password}
      remember={remember}
      loading={mutation.isPending}
      errorMessage={mutation.error?.message}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onRememberChange={setRemember}
      onSubmit={() => mutation.mutate({ email, password, remember })}
      onSsoClick={(provider) => { /* delegado al hook correspondiente */ }}
    />
  );
}
```

> ⭐ El contrato (`<Screen>ViewProps`) vive en `<screen>-view-props.ts` (archivo propio), NO inline en el view — así un re-export de Figma regenera el view sin pisar el contrato. Lo enforce la regla **B10** de `boundaries:audit` cuando el view lleva el marcador `// figma-frame:`. Protocolo completo en [`docs/DESIGN_IMPORT_GUIDE.md`](./docs/DESIGN_IMPORT_GUIDE.md) §4-bis; exemplar vivo en `features/auth/components/login-*`.

### Reglas de oro

- `*-view.tsx` no importa nada de `@/features/*/api/` ni de `@/lib/api/`. Enforced por `npm run boundaries:audit` (B8 — añadida en TV-530).
- Hooks de TanStack Query viven en `features/<x>/api/queries/`. El container los consume; el view nunca.
- Tests del view se escriben pasando props mock directas — sin MSW, sin red, sin providers de query. Rápidos y deterministas.
- Tests del container y del hook van por separado (mock del hook o setup MSW estándar).
- Una sola pantalla = exactamente 1 view + 1 container. Si el container crece demasiado, extrae lógica a un custom hook en `api/queries/`, no rompas el split.

### Migración feature por feature

Cada feature legacy (`auth`, `account`, `onboarding`, `admin`, `r012-siku`, `r013`, `user-profile`) se migra en su propio Subtarea de TV-526. Durante la migración el `lib/api/contracts/<feature>.contract.ts` se mantiene como re-export transparente para no romper imports existentes; se borra al final (TV-533) cuando todos los importadores apuntan al nuevo path.

## 11. References

- [`../CLAUDE.md`](../CLAUDE.md) — workspace doctrine (separation of concerns, sync protocol, command table, Supabase pointer).
- ⭐ [`handbook` single-source-of-truth.md](https://github.com/TrainingView/handbook/blob/main/specs/03-constraints/single-source-of-truth.md) — **regla SSoT (creada por Carles Siles): una sola fuente de verdad por cosa; referenciar, no duplicar.** Incluye el mapa de fuentes de verdad. La mecánica de tokens/import vive en `docs/DESIGN_IMPORT_GUIDE.md` §12; la doctrina figma en el handbook.
- [`../backend/CLAUDE.md`](../backend/CLAUDE.md) — backend doctrine (modular monolith, vertical slices, Supabase rules).
- ⭐ [`handbook/specs/03-constraints/politica-mocks-fe-be.md`](https://github.com/TrainingView/handbook/blob/main/specs/03-constraints/politica-mocks-fe-be.md) — política FE↔BE de mocks: cuándo usar MSW, cuándo consumir endpoint real, cómo registrar gaps en Jira.
- [`../backend/supabase/README.md`](../backend/supabase/README.md) — Supabase opt-in scaffold.
- ⭐ [`docs/DESIGN_IMPORT_GUIDE.md`](./docs/DESIGN_IMPORT_GUIDE.md) — **referencia obligatoria** antes de importar cualquier diseño nuevo (Figma, HTML, capturas). Explica qué tocar, qué NO tocar, mapping primitivas, antipatterns y checklist pre-PR.
- ⭐ [`docs/CANONICAL_COMPONENTS.md`](./docs/CANONICAL_COMPONENTS.md) — **registro de componentes canónicos + regla "reuse-first"**: qué componente reusar por cada elemento de UI (logo → `BrandLogo`, shell auth → `AuthSplitShell`, etc.). Al importar de Figma se REUSA el canónico, nunca se forka una copia divergente. Consultar ANTES de crear cualquier componente.
- [`CONTRIBUTING.md`](./CONTRIBUTING.md) — engineering workflow + PR checklist.
- [`shared/design/DESIGN.md`](./shared/design/DESIGN.md) — design system contract (tokens, primitives, motion, z-index, breakpoints, a11y budget).
- [`shared/analytics/ANALYTICS.md`](./shared/analytics/ANALYTICS.md) — event taxonomy + adapters + consent model.
- [`features/auth/README.md`](./features/auth/README.md) — auth feature migration status table.
- [`html-to-trainingview/README.md`](./html-to-trainingview/README.md) — HTML drop → component workflow.
- [`docs/BRAND_SYSTEM.md`](./docs/BRAND_SYSTEM.md) — 19 brand themes, runtime switch, OKLCH rationale.
- [`docs/THEME_TOKEN_COMPLIANCE.md`](./docs/THEME_TOKEN_COMPLIANCE.md) — what the tokens audit enforces.
- [`docs/ROUTES.md`](./docs/ROUTES.md) — public vs protected route matrix and logout flow.
- [`docs/SITEMAP.md`](./docs/SITEMAP.md) — criterio de inclusión en sitemap.xml/robots.txt, hreflang, el gate `sitemap:audit`, y la directiva de mantener backend/admin ocultos en ficheros públicos.
- [`docs/SECURITY_PROTOCOL.md`](./docs/SECURITY_PROTOCOL.md) — security scanning workflow.
- ⭐ [`docs/audits/CONTRACT_AUDIT_2026-06-03.md`](./docs/audits/CONTRACT_AUDIT_2026-06-03.md) — auditoría view/container + contratos Zod laxos + **la verdad del backend auth (`AuthSessionResponse`)** + plan de endurecimiento strict-by-default. Leer antes de tocar contratos o conectar el backend real.
