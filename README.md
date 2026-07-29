# TrainingView · Frontend (monorepo)

> **Idioma del repositorio:** toda la documentación pública (README, CHANGELOG, docs públicas) se mantiene en **español**. Solo identificadores técnicos, comandos, paths y nombres de tecnologías quedan en inglés.

Monorepo con **toda la interfaz de usuario** del producto TrainingView. Stack: **Next.js 15** (App Router) · **React 19** · **TypeScript estricto** · **Tailwind v4** (tokens OKLCH) · arquitectura feature-first con split `view`/`container` y vertical slicing de la capa `api/`. Las APIs HTTP las expone el backend (repo hermano).

---

## 📦 Apps del workspace

| App | Carpeta | Qué es | Doc |
|---|---|---|---|
| **Producto** | [`apps/web/`](./apps/web) | Web del usuario: landing pública, auth, app de atletas/coaches, admin de clubs, onboarding. Dev en `:3100`. | [`apps/web/README.md`](./apps/web/README.md) |
| **Back-office** | [`apps/back-office/`](./apps/back-office) | Panel admin interno de TrainingView (app Next.js independiente). Consume `apps/web` solo vía `@shared/*`. | [`apps/back-office/`](./apps/back-office) |

> Workspaces npm (`apps/*`). El back-office es una app separada con su propio dominio; la frontera entre ambas la vigila `npm run audit:cross-app`.

---

## 🚀 Arranque rápido

```bash
npm install              # instala ambas apps (workspaces)
npm run dev              # producto (apps/web) → http://localhost:3100
npm run dev:back-office  # back-office (admin)
npm run dev:all          # ambas a la vez
```

Por defecto el frontend corre con **mocks** (`NEXT_PUBLIC_MOCK_API=true`, MSW intercepta la red) — funciona sin backend. Para apuntar al backend real: `NEXT_PUBLIC_MOCK_API=false` + `NEXT_PUBLIC_API_BASE_URL` en `apps/web/.env.local`. Detalles en [`apps/web/README.md`](./apps/web/README.md).

---

## 🧪 Comandos del workspace

| Operación | Comando |
|---|---|
| Build (producto / back-office) | `npm run build` · `npm run build:back-office` |
| Typecheck | `npm run typecheck` · `npm run typecheck:back-office` |
| Lint (Biome) | `npm run lint` |
| Tests (Vitest) | `npm run test` |
| Suite de gobernanza (producto) | `npm run audit:all` |
| **Suite completa (ambas apps + frontera)** | `npm run verify:all` |
| Frontera cross-app | `npm run audit:cross-app` |

`verify:all` = `audit:all` (producto) + `audit:all:back-office` + `audit:cross-app`. Corre en el hook `pre-push` y en CI.

---

## 🧱 Gobernanza (qué bloquea CI)

- **tokens** — cero hex/clases estáticas; solo tokens semánticos (`var(--color-*)`…).
- **boundaries** — cero imports cross-feature, vistas sin tocar `api/`, split-on-export (B10).
- **route-slice** — cada ruta del registro (`lib/routes`) tiene su `view`+`container`+`view-props`; marcador `// figma-frame:` = ruta.
- **view-authoring** — cero copy/rutas hardcodeadas en vistas (todo por `useDict` + `ROUTES.*`).
- **rol de diseño** — el re-export de Figma edita **solo** `*-view.tsx` (check `view-scope-guard` + `apps/web/CLAUDE.laurent.md`).

Doctrina de ingeniería completa en [`apps/web/CLAUDE.md`](./apps/web/CLAUDE.md).

---

## 🔗 Repos hermanos

| Repo | Para qué |
|---|---|
| `backend` | API .NET 10 + PostgreSQL — el otro lado del HTTP. |
| `handbook` | Doctrina del equipo (workflow Jira, naming, capacidades AI). |
| `skills` | Procedimientos operativos reutilizables del asistente IA. |

---

## 🔀 Flujo de ramas

Todo el equipo trabaja sobre **`beta`** (push libre). El merge `beta → main` lo hace el responsable del repo. `main` = rama estable/producción.

---

## 🎨 Integración de Diseño (Figma / Laurent)

Cuando se integren diseños visuales creados por roles de UX (ej. la rama de Laurent), es **obligatorio** seguir estas directrices para no corromper el producto:
- **Respeto al Backend:** La lógica de negocio, colores dinámicos (ej. procedentes de `useSportsQuery()`) y estructuras de mutación prevalecen. Nunca se debe hardcodear un color o eliminar un selector en cascada por hacer que la UI encaje.
- **Doctrina:** Consulta las reglas de gobernanza en `../CLAUDE.md` y `../.agents/AGENTS.md` para evitar romper las integraciones con el Backend.
