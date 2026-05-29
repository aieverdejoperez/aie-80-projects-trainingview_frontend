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

**Última actualización:** 2026-05-29 · Carles Siles (CTO).
