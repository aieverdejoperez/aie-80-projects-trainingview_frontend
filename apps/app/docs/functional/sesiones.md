# Documentación funcional — Sesiones de entrenamiento + editor (/es/app/planning/sessions, /es/app/planning/sessions/editor)

> Ticket: TV-642 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - `features/planning/sessions/components/session-editor-view.tsx` (visual puro · editor SIKU)
> - `features/planning/sessions/components/session-editor-container.tsx` (wiring de datos)
> - `features/planning/sessions/components/session-editor-view-props.ts` (contrato visual)
> - `features/planning/sessions/api/contracts/sessions.contract.ts` (GET/listado/PATCH + modelo de sesión)
> - `features/planning/sessions/api/mocks/sessions.handlers.ts` (+ `fixtures/sessions.json`)
> - `features/planning/sessions/api/queries/use-sessions.ts` (hooks TanStack Query)
> - `lib/data/session-editor-store.ts` · `lib/data/session-editor-types.ts` · `lib/data/session-editor-mocks` (store del editor)
> - `components/sesiones/*` (sub-componentes: `session-editor-header`, `session-editor-tabs`, `session-structure-panel`, `siku-chat-panel`, `session-tab-placeholder`)
> - `app/(app)/planning/sessions/page.tsx` · `app/(app)/planning/sessions/editor/page.tsx` (rutas) · `lib/routes/config.ts` (`PAGE-R012.C001-session-editor`)

## Funciones

- **Editor SIKU a dos columnas** (`SessionEditorView`): cabecera (`SessionEditorHeader`) + grid `[panel chat | panel derecho]`. En el panel derecho, tabs (`SessionEditorTabs`) sobre un cuerpo conmutado por tab activa (`role="tabpanel"`).
- **Panel de estructura** (tab `training` → `SessionStructurePanel`): edición de la sesión por **bloques** (warmup / mainset / block / cooldown / rest / notes) con **nodos de ejercicio** jerárquicos (árbol V6, hasta 5 niveles).
- **Panel chat SIKU** (`SikuChatPanel`): asistente conversacional asociado a la sesión (mensajes user/siku).
- **Tabs con placeholders** (cuerpo `RightPanelBody`): `activity` (Activity Live), `exercises` (biblioteca técnica), `tracks` (rutas GPX), `report` (análisis plan vs ejecución) — son placeholders informativos (`SessionTabPlaceholder`) con CTA y bullets, aún no funcionales.
- **Indicador de sincronización** (`ApiSyncHint`): estado del contrato `GET training-sessions/{id}` (`Sincronizando…` / `Contrato training-sessions no disponible` / `Contrato training-sessions OK` / `Editor local (sin sesión cargada)`).
- **CRUD de sesión vía contrato** (definido en `sessions.contract.ts`, no todo cableado en UI): detalle (`getSession`), listado con filtros (`listSessions` por athleteId/seasonId/status) y **guardado parcial** (`updateSession`, PATCH).

## Propósito

- Ser el **editor de la sesión de entrenamiento** (pantalla R012.C001, "editor SIKU"): construir y editar la estructura de una sesión por bloques y nodos de ejercicio, asistido por el chat SIKU.
- Modelar la sesión de forma completa y editable: cabecera (atleta, temporada, fecha, hora, deporte, perfiles), bloques con árbol de ejercicios V6, chat, y un **status** del ciclo de vida (`draft` / `planned` / `completed` / `skipped`).
- Soportar **listado** de sesiones (cabeceras ligeras con métricas agregadas) y **edición parcial** (PATCH) para guardar solo lo que cambia.
- Quedar API-ready: el contrato Zod + el mock MSW son la spec ejecutable mientras el backend no expone el módulo de training-sessions.

## Comportamiento esperado

- La ruta `/planning/sessions` (y `/planning/sessions/editor`) abre el **editor SIKU como vista por defecto**, en blanco. La gestión múltiple (listado/biblioteca) vive en `/planning/library`.
- El container toma del **store del editor** (`useSessionEditorStore`) la tab activa y el `draft.id` (candidato a id de sesión). El editor rico (header, bloques V6, chat, totales) se alimenta del store local, que arranca con `emptyDraft()` **sin id** proveniente de la ruta.
- `useSessionQuery(sessionId)` está cableado como **capa API-ready** y **deshabilitado** (`enabled: Boolean(id)`) mientras no haya un id real → arranca en `idle` sin pegar a la red. Solo dispararía fetch si el store expusiera un `draft.id` de sesión persistida.
- `apiSync`: `idle` sin sessionId; `loading`/`error`/`ready` según el fetch del contrato.
- **Modelo de sesión** (`TrainingSession`, strict, camelCase): `id`, `athleteId`, `seasonId`, `date` (YYYY-MM-DD), `time` (HH:mm), `sportId`, perfiles opcionales (`specificSportId`, `intensityProfileId`, `materialProfileId`), `title?`, `blocks[]`, `chat[]`, `status` (default `draft`), `dirty`.
- **Bloque** (`SessionBlock`): `kind` (warmup/mainset/block/cooldown/rest/notes), `label`, `nodes?` (árbol V6), `preview?` (barras), `durationMin?`, `distanceM?`, `intensity?`, `expanded`, `selected`. Bloques heterogéneos (algunos sin duración/distancia/nodos).
- **Nodo de ejercicio V6** (`V6ExerciseNode`, recursivo `z.lazy`): `level` 1–5, `kind` (exercise/info), y campos opcionales `multiplier`, `volume`, `style`, `exerciseType` (Tec/Suave/Prog/Sprint), `zone`, `material[]`, `rest` ({mode d|c, value}), `pace`, `prefix`, `text`, `children[]`.
- **PATCH parcial real**: `UpdateSessionRequest` deja todos los campos `.optional()` por diseño (no `.strict()`, es request) — el editor envía solo lo que cambia; el mock hace merge superficial y devuelve `dirty:false`.
- El listado deriva la cabecera ligera del detalle: suma `durationMin`/`distanceM` de los bloques y calcula `blockCount`.

## Conexiones

- **`GET /training-sessions/{id}`** — detalle editable de una sesión. MOCK (frontend-first): AppApi **no** expone hoy training-sessions (solo `activities/*` configure/schedule/calendar). El mock sirve `fixtures/sessions.json` (404 si el id no existe). Hook: `useSessionQuery` (API-ready, deshabilitado sin id).
- **`GET /training-sessions?athleteId&seasonId&status`** — listado de cabeceras (`TrainingSessionSummary[]`). MOCK. El handler filtra por los query params y deriva cada summary. Hook: `useSessionsQuery` (**no cableado** en el editor; disponible para la pantalla de listado/biblioteca).
- **`PATCH /training-sessions/{id}`** — guardado parcial. MOCK (merge superficial, `dirty:false`, 404 si no existe). Hook: `useUpdateSessionMutation`.
- **Store**: `lib/data/session-editor-store.ts` (zustand) es la **fuente de verdad real** del editor mientras no haya ruta con `sessionId` ni hidratación desde `getSession`.

## Estado actual

- **View limpio (cumple B8)** y marcado con `// figma-frame: R012.C001`. Pero sus hijos (`SessionEditorHeader`, `SessionEditorTabs`, `SessionStructurePanel`, `SikuChatPanel`) **todavía leen `useSessionEditorStore` internamente** — su conversión a props es la siguiente capa del split.
- **Editor en blanco, alimentado por store local**: el legacy nunca cableó un id de sesión desde la ruta; el editor arranca con `emptyDraft()`. **No se hace swap store→contrato lossy**: queda como finding. El swap completo requiere (1) ruta con `sessionId` (p.ej. `/planning/sessions/editor/{id}`) y (2) hidratar el store desde `getSession`.
- **Contrato completo, cableado parcial**: `getSession`/`listSessions`/`updateSession` + hooks existen; en el editor solo se usa `useSessionQuery` como sonda API-ready. El listado (`useSessionsQuery`) y el guardado por PATCH (`useUpdateSessionMutation`) aún no están conectados a esta pantalla.
- **Tabs activity/exercises/tracks/report son placeholders** (no funcionales todavía).
- **Backend**: gap completo (frontend-first, TV-699). Cuando el módulo TrainingSession exponga `training-sessions/*`, este contrato strict (camelCase) es el shape a cumplir 1:1.
