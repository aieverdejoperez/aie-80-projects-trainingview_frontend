# Documentación funcional — Planificación de temporada (/es/season/[seasonSlug]/plan)

> **Rename 2026-07-09** (doctrina Temporada≠Planificación, `docs/SEASON_PLANNING_MODEL.md`): el
> board dentro de una temporada es su PLANIFICACIÓN — el segmento de URL pasó de `…/seasons` a
> `…/plan` (con puentes legacy) y la pestaña del sub-nav "Temporada" pasó a "Planificación".

> Ticket: TV-641 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - `features/planning/seasons/components/seasons-view.tsx` (visual puro)
> - `features/planning/seasons/components/seasons-container.tsx` (wiring de datos)
> - `features/planning/seasons/components/seasons-view-props.ts` (contrato visual)
> - `features/planning/seasons/api/contracts/_shared.ts` (Season + Planning versionado; árbol Planning→Macro→Meso→Micro→Día→Sesión)
> - `features/planning/seasons/api/contracts/plan-detail.contract.ts` (GET/PATCH plan/:planId) · `plan-versions.contract.ts` (versiones + plan activo)
> - `features/planning/seasons/api/contracts/season-list.contract.ts` · `season-create.contract.ts` · `season-actions.contract.ts`
> - `features/planning/seasons/api/mocks/*.handlers.ts` + `_seasons-store.ts` (+ `fixtures/season-list.json`, `fixtures/plan-detail.json`)
> - `features/planning/seasons/api/queries/use-planning.ts` (hooks TanStack Query)
> - `features/planning/seasons/season-store.ts` (identidad: lista de temporadas del servidor + activa, `tv:season:v1`)
> - `features/planning/seasons/store.ts` (árbol editable del creator, `tv:planning-creator:v1` v2)
> - `components/planning/*` (sub-componentes legacy: `season-roadmap`, `planning-editor`, `planning-chart-frame`, `reorderable-panel`)
> - `app/(app)/season/[seasonSlug]/plan/page.tsx` (ruta, dynamic import) · `lib/routes/config.ts` (`figmaFrame: PAGE-R013.C001-seasons`)

## Funciones

- **Selector de plannings** (`PlanningSelector`, popover custom): lista los plannings disponibles del usuario; el activo lleva check. Cada fila ofrece **renombrar inline** (icono lápiz → input editable con commit en Enter/blur, cancelación en Escape) y un botón de **configuración** (placeholder, sin acción aún). Sustituye al `Select` genérico para tener filas espaciadas y acciones por item.
- **Crear macrociclo** (botón `+` primario): añade un nuevo macrociclo al planning activo (`onAddMacrocycle`).
- **Selector de deporte** (`Select`): 8 deportes canónicos TV (Triatlón, Running, Ciclismo, Natación, Fuerza, Trail, Yoga, Escalada). Dato **informativo** (acuerdo TV-706 2026-07-15, glosario §7 de `SEASON_PLANNING_MODEL.md`): describe el enfoque de la temporada y no restringe las modalidades de sus sesiones. (El selector de **modo** Competiciones/Entrenamientos se eliminó — decisión Carles↔Pedro 14/07/2026.)
- **Rango de fechas** (popover con `Calendar`): selección en dos pasos (primero inicio, luego fin; el fin no puede ser anterior al inicio). Botones Limpiar / Cerrar. Al completar, recalcula el árbol vía `onRangeChange(startISO, endISO)`.
- **Árbol de periodización (paneles reordenables)** (`ReorderablePanelsStack`): cuatro paneles que el usuario reordena arrastrando desde el grip; el orden se persiste en `localStorage` (`tv-planning-panel-order`):
  - **Línea temporal de la temporada** (`SeasonRoadmap`): roadmap Gantt de la jerarquía **Macrociclo → Mesociclo → Microciclo → Día → Sesión**.
  - **Gráfica Volumen / Tiempo** (`PlanningChartFrame`).
  - **Editor de periodización** (`PlanningEditor`): edición por columnas del árbol.
  - **Volumen / Tiempo (hoja)** (`VolumeTimeSheet`, Figma 17643:17757): hoja de cálculo por microciclo — pills de meso/micro, tipo de micro, tiempo h:mm por zona (Z1 = sesiones `low`, Z2 = `moderate`, Z3 = `high`+`maximal`), columnas Σ Zona y %, y fila Total con gran total destacado. Las celdas de zona son **editables** (input inline H:MM o minutos; Enter/blur commit, Escape cancela): el commit llama a `setMicroZoneTime` del store, que escala proporcionalmente las sesiones de esa zona (o crea una en el primer día del micro si no hay), respetando el cap de 600 min/sesión del contrato — la gráfica, el editor y la línea temporal lo reflejan al instante. Σ Zona, % y Total son derivadas (read-only).
- **Selector de temporada en la sub-nav** (`SeasonSelector` en `components/nav/top-nav.tsx`, Figma 17213:17199): pill a la izquierda de la sub-navegación de la sección Temporada (visible en todas sus sub-páginas) con el nombre de la temporada activa; el popover lista las temporadas **del servidor** (`GET season/list` → `useSeasonStore`, hidratado una vez desde el top-nav) y al elegir una la **activa de verdad** (`setActiveSeason`, que arrastra el árbol del creator: guarda el saliente en `planningsById` —persistido— y restaura el del entrante, o siembra uno vacío si nunca se abrió) y navega al **mismo subpath** actual bajo el slug de la nueva (`/season/<slug>/<subpath>`).
- **Identidad vs árbol** (F2, doctrina Temporada≠Planificación): `useSeasonStore` (`season-store.ts`) es dueño de la lista de temporadas y de la activa — es lo que vertebra las URLs; `usePlanningCreatorStore` (`store.ts`) solo guarda el **árbol** editable por temporada, en localStorage. El nombre/deporte que se muestra sale siempre de la temporada (el árbol local puede tener el nombre stale y se re-ancla al cambiar de temporada).
- **URLs con slug de TEMPORADA**: toda la sección vive bajo `/season/<seasonSlug>/…` (p.ej. `/es/season/planning-anual-triatlon-2026-ample1/plan`). El slug es híbrido `slugify(nombre)-<sufijo de id>` y la resolución es **solo por el sufijo de id** → renombrar no rompe URLs (el layout `app/(app)/season/[seasonSlug]/layout.tsx` activa la temporada del slug y canonicaliza slugs stale/solo-sufijo con `router.replace`; slug inválido → redirect a la activa). Las URLs viejas sin slug (`/season/seasons`, `/season/calendar`, …) son puentes client (`SeasonPathRedirect`) que redirigen a la equivalente de la activa. Helpers: `features/planning/seasons/lib/season-slug.ts`; templates en el registro: `ROUTES.app.season.bySeason.*()`.
- **Acciones de pie**: Configurar / Compartir / Exportar (placeholders), más el aviso "Los cambios se guardan automáticamente en este dispositivo." (refleja la persistencia en localStorage).
- **Indicador de sincronización** (`SeasonsApiSyncHint`): estado del contrato `GET planning/:id` (`Sincronizando…` / `Contrato planning no disponible` / `Contrato planning OK` / `Sin planning activo`).

## Propósito

- Ser el **tablero de periodización deportiva** (visión R013): planificar la temporada completa siguiendo la jerarquía canónica **Planning → Macrociclo → Mesociclo → Microciclo → Día → Sesión** (modelo Bompa/Issurin para tipos de meso y orientación de micro).
- Permitir definir cabecera de temporada (nombre, deporte informativo, rango de fechas) y construir/editar el árbol de ciclos con vista timeline + editor + gráfica.
- Gestionar **varios plannings** por usuario, con renombrado inline y cambio del activo desde el selector.

## Comportamiento esperado

- El planning activo, los plannings disponibles y todos los setters (rename, sport, rango, addMacrocycle) provienen del **store zustand** (`usePlanningStore`), persistido en `localStorage` (`tv:planning:v1`). El árbol editable **no** se sustituye por la respuesta del mock.
- En paralelo, el container cablea `usePlanningDetailQuery(planning.id)` como **capa API-ready**: solo expone `apiSync`; su respuesta no muta el render (decisión honesta de migración para no perder el árbol editable).
- `apiSync`: `idle` si no hay planning activo; `loading`/`error`/`ready` según el estado del fetch del contrato.
- El modelo jerárquico (`_shared.ts`) es **strict** con casing **snake_case** (histórico R013, fijado en el fixture y consumido por el store): `Planning{ macrocycles[] }`, `Macrocycle{ mesocycles[] }`, `Mesocycle{ type, objectives[], microcycles[] }`, `Microcycle{ focus, days[] }`, `Day{ date, sessions[] }`, `Session{ name, type, duration_min, intensity, description }`.
- Enums: `MesoType` (preparation_general, preparation_specific, pre_competition, competition, transition, recovery), `MicroFocus` (volume, intensity, recovery, capacity, base, taper), `Sport` (8). (`PlanningMode` se eliminó — TV-706.)
- La pantalla se carga vía **dynamic import** (`next/dynamic`, con Spinner) porque el render rico (timeline + drag&drop + editor + gráfica) es pesado; el container es `'use client'`.

## Conexiones

- **`GET /planning/:id`** — detalle completo de la temporada (árbol entero). MOCK (frontend-first): AppApi no expone hoy planning-detalle (solo `activities/*` + visibility); el mock devuelve el fixture `planning-detail.json` (`sample-1`) inyectando el id solicitado. Hook: `usePlanningDetailQuery` (cableado como API-ready, no muta el render).
- **`PATCH /planning/:id`** — guardar el árbol editado. Contrato + handler MOCK listos (echo del body + id + `updated_at` fresco); existe `useUpdatePlanningMutation` pero **el render sigue guardando en el store local**, no vía este endpoint.
- **`GET /planning/list`** — lista resumida de plannings (cards). MOCK. **Schema-only**: `planning-list.contract.ts` exporta solo el schema, sin función tipada → no hay `usePlanningListQuery`; el selector se alimenta del store (`availablePlannings`). La lista incluye `sample-1`, coherente con el detalle.
- **`POST /planning/create`** — alta de cabecera de planning. MOCK. **Schema-only** (sin función tipada → sin hook); el mock hace echo del body + id determinista (`planning_created_mock`) + `macrocycles:[]`.
- **Store**: `lib/data/planning-store.ts` (zustand + localStorage) es la **fuente de verdad real** de la edición del árbol mientras el backend no implemente los endpoints de planning.

## Estado actual

- **View limpio (cumple B8)**: `seasons-view.tsx` no importa `api/`. Pero sus hijos (`SeasonRoadmap`, `PlanningEditor`, `PlanningChartFrame`, paneles reordenables) **todavía leen el store/localStorage internamente** — su conversión a props es la siguiente capa del split.
- **Sin marcador `// figma-frame:`** en el view: el legacy (`CMP-R013-PlanningSchedulePage`) no llevaba `data-figma-frame`, solo `data-page-id="PAGE-R013-Seasons"`; se conserva el `data-page-id`.
- **Edición vive en el store local**, no en el backend: el contrato `planning/:id` es frontend-first y el swap store→contrato queda como **finding** (requiere que el backend, Pedro, implemente GET/PATCH `planning/:id` contra el shape del contrato sin perder el árbol editable).
- **List/create son schema-only**: faltan las funciones tipadas (`getPlanningList`/`createPlanning`) para poder cablear hooks; documentado en `use-planning.ts`.
- Persistencia actual: **local al dispositivo** (localStorage), reflejado en el aviso de pie de la UI.
