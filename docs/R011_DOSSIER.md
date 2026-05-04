# R011 — Planning (Calendar + Actividades + Temporadas + Biblioteca) · Dossier

> **Estado:** R011.C001 (Calendar) + R011.C002 (Activities Catalog) + R013.C001 (Seasons Editor) implementados 2026-05-01 (frontend completo, backend deferred). 9 sub-rutas vivas bajo `/planning/*`.
> **Figma origen:** Sub-módulo R011 + R013 dentro de página `1 — App Principal` (frame IDs por confirmar — implementación derivada del PRD §planning + Master Guide §11 + criterio user 2026-05-01).
> **Contiene:** mapa pantallas · estructura visual · catálogo actividades · interactividad · APIs deferred · navegación · plan JIRA cross-stack · open questions.

---

## §0 Mapa de pantallas R011 + R013

| Frame | Ruta | Componente principal | Estado |
|---|---|---|---|
| R011.C001 | `/planning/calendario` | `CalendarPage` | ✅ implementado 2026-05-01 (drag&drop reschedule + modal 2-step + 5 panels reordenables) |
| R011.C002 | `/planning/actividades` | `ActivitiesCatalogPage` | ✅ implementado 2026-05-01 (70 actividades · 5 categorías · search) |
| R011.C010 | `/planning/sesiones` | `SessionsListPage` | ✅ implementado (listado sesiones planificadas) |
| R011.C020 | `/planning/biblioteca` | `LibraryPage` | ✅ implementado (4 tabs: mis sesiones · favoritas · compartidas coach · plantillas SIKU) |
| R012.C001 | `/planning/performance` | `PerformanceOverview` | ✅ implementado (widgets agregados) |
| R013.C001 | `/planning/temporadas` | `SeasonsEditor` (PlanningSchedulePage + SeasonRoadmap) | ✅ implementado 2026-04-30 (commit 288ce06 + R013 contract Zod) |
| R014.C001 | `/planning/mi-equipo` | `MyTeamPage` | ✅ implementado (gestión equipo atleta-coach) |
| R014.C010 | `/planning/mis-coaches` | `MyCoachesPage` | ✅ implementado (directorio coaches activos) |

> **Alias:** `/planning` (raíz) renderiza `R011.C001-calendar` por defecto.

---

## §1 Estructura visual — R011.C001 Calendar

```
┌──────────────────────────────────────────────────────────────────────────┐
│ AppShell sidebar (240px) │ PageWrapper                                   │
├──────────────────────────┼───────────────────────────────────────────────┤
│ Sidebar nav              │ CalendarHeader 72px                           │
│  · Inicio                │  ┌────────────────────────────────────────┐   │
│  · Planning ▼            │  │ « Semana 15  Abr 8 — Abr 14, 2026  »   │   │
│    · Calendario ●        │  │ [Hoy] [Semana ▾] [+ Nueva sesión]      │   │
│    · Actividades         │  └────────────────────────────────────────┘   │
│    · Temporadas          │                                               │
│    · Biblioteca          │ CalendarToolbar 56px                          │
│    · Performance         │  Filtros: tipo · intensidad · zona · coach    │
│    · Sesiones            │                                               │
│    · Mi equipo           │ Calendar grid 7-col (lun-dom)                 │
│    · Mis coaches         │  ┌────┬────┬────┬────┬────┬────┬────┐         │
│  · Monitoring            │  │Lun │Mar │Mié │Jue │Vie │Sáb │Dom │         │
│  · Social                │  ├────┼────┼────┼────┼────┼────┼────┤         │
│                          │  │ 🏊 │ 🏃 │ 💪 │ 🚴 │ 🏊 │ 🏃 │ —  │         │
│                          │  │30:00│45:00│60:00│120:00│30:00│90:00│       │
│                          │  └────┴────┴────┴────┴────┴────┴────┘         │
│                          │                                               │
│                          │ Reorderable panels (grip handle drag)         │
│                          │  ┌─────────────────┐ ┌──────────────────┐     │
│                          │  │ ⋮⋮ WeeklySumm.  │ │ ⋮⋮ PlanningChart │     │
│                          │  │ Volumen 5h 30m  │ │ Volumen vs plan  │     │
│                          │  └─────────────────┘ └──────────────────┘     │
│                          │  ┌─────────────────┐                          │
│                          │  │ ⋮⋮ SeasonRoadmap│                          │
│                          │  │ Macro · Meso    │                          │
│                          │  └─────────────────┘                          │
└──────────────────────────┴───────────────────────────────────────────────┘
```

**Modal nueva sesión 2-step:**

- **Step browse:** 8 deportes (cards circulares avatar + letra) · 6 píldoras salud/tests/suplementación · biblioteca personal con 4 tabs (mis sesiones · favoritas · compartidas coach · plantillas SIKU). Footer CTA "Ver biblioteca completa" → `/planning/actividades`.
- **Step form:** título · duración · intensidad · zona · notas. Submit → POST /planning/session (deferred backend).

---

## §2 Estructura visual — R011.C002 Activities Catalog

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Hero header                                                              │
│  ← Volver al calendario                                                  │
│  Catálogo de actividades                                                 │
│  70 actividades · 5 categorías         [🔍 Buscar actividad…]            │
├──────────────────────────────────────────────────────────────────────────┤
│ Nav lateral sticky 200px │ Grid responsive (3-4 cols)                    │
│ ● Todas (70)             │ ▼ Actividades deportivas                      │
│ · Deportes (28)          │   ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐         │
│ · Salud y fitness (12)   │   │ 🏊   │ │ 🏃   │ │ 🚴   │ │ 💪   │         │
│ · Profesionales (8)      │   │Natac.│ │Carr. │ │Cicl. │ │Fuerza│         │
│ · Recuperación (12)      │   └──────┘ └──────┘ └──────┘ └──────┘         │
│ · Nutrición (10)         │                                               │
│                          │ ▼ Salud y fitness                             │
│                          │   …                                           │
└──────────────────────────┴───────────────────────────────────────────────┘
```

**Color único por actividad:** distribución golden-ratio en círculo cromático (137.508° hue) + L/C rotación corta → 70 colores perceptualmente distintos.

**Query state:** `?date=YYYY-MM-DD&from=calendar` para devolución con pre-selección.

---

## §3 APIs (deferred backend)

| Endpoint | Frame | Estado contrato |
|---|---|---|
| `GET /planning/calendar?week=YYYY-Www` | R011.C001 | Pendiente Zod |
| `POST /planning/session` | R011.C001 | Pendiente Zod |
| `PATCH /planning/session/:id/reschedule` | R011.C001 | Pendiente Zod |
| `DELETE /planning/session/:id` | R011.C001 | Pendiente Zod |
| `GET /planning/library` | R011.C020 | Pendiente Zod |
| `POST /planning/library/favorite` | R011.C020 | Pendiente Zod |
| `GET /planning/seasons` | R013.C001 | ✅ Definido en `lib/api/contracts/r013.contract.ts` (commit 288ce06) |
| `POST /planning/season` | R013.C001 | ✅ Definido en `lib/api/contracts/r013.contract.ts` |
| `PATCH /planning/season/:id/block` | R013.C001 | ✅ Definido en `lib/api/contracts/r013.contract.ts` |

Backend (Pedro) implementa los endpoints `planning/*` consumiendo los contratos Zod. Mientras tanto, MSW devuelve fixtures en `lib/api/mocks/fixtures/planning/*.json`.

---

## §4 Navegación

| Trigger | Origen | Destino |
|---|---|---|
| Click `+ Nueva sesión` | R011.C001 | NewSessionModal step=browse |
| Click deporte/salud/biblio item | NewSessionModal browse | NewSessionModal step=form (prefill) |
| Click "Ver biblioteca completa" | NewSessionModal browse footer | `/planning/actividades?date=…&from=calendar` |
| Drag session-card | R011.C001 | PATCH reschedule + optimistic update |
| Drag GripVertical de panel | R011.C001 | usePanelOrder.setOrder + persist localStorage |
| Click activity card en catálogo | R011.C002 | `/planning/calendario?date=…&prefill=<activity.id>` |
| Click ← Volver al calendario | R011.C002 | `/planning/calendario?date=<returnDate>` |
| Click categoría en nav lateral | R011.C002 | filtra a sección única o `all` |

---

## §5 Plan JIRA cross-stack (sync 2026-05-01)

EPIC `TV-110 /planning` (renombrada para englobar 9 sub-rutas) tiene Stories:

| TV-key | Story | Estado FE | Estado BE |
|---|---|---|---|
| TV-244 | Visualizar calendario semanal | ✅ | ⏳ contrato Zod pendiente |
| TV-245 | Crear sesión rápida | ✅ (modal 2-step) | ⏳ |
| TV-246 | Reschedule drag&drop | ✅ optimistic | ⏳ |
| TV-247 | Delete sesión | ✅ | ⏳ |
| **TV-325** | Catálogo actividades 70 items + search + 5 categorías (R011.C002) | ✅ | n/a (FE only) |
| **TV-326** | Biblioteca personal 4 tabs (mis/favs/coach/SIKU) (R011.C020) | ✅ | ⏳ contrato library Zod |
| **TV-322** | Editor R013 Periodización Seasons (macro/meso/micro) | ✅ | ✅ contrato R013 Zod definido |
| **TV-327** | Componente reutilizable ReorderablePanel + hook usePanelOrder | ✅ | n/a |

Cada Story funcional tiene mínimo 2 Subtareas (`frontend` + `backend`) salvo las marcadas n/a-BE. Pedro = `assignee` Story padre cross-stack.

---

## §6 Open questions

- **OQ-R011-001:** ¿Confirmar mapping definitivo `ActivityType` ↔ Catalog item para los 70 ítems? Actualmente algunos mapean a `ActivityType` aproximado (ej. `kayak → swimming`, `hiking → mobility`). Pendiente revisión coach.
- **OQ-R011-002:** ¿Persistencia `localStorage` para `panel-order` debe sincronizarse con backend (preferencias usuario) o queda local? Pendiente decisión Pedro+Carles.
- **OQ-R011-003:** ¿Race-countdown es definitivamente descartado o se reintroduce como widget aparte en performance overview? Carles confirma descartado del calendar; reabrir si user pide.
- **OQ-R011-004:** Frames Figma R011/R013 originales — ¿están en página `1 — App Principal` o pendientes de extraer? Implementación actual derivada de PRD + Master Guide; sincronizar Figma cuando esté disponible.
- **OQ-R011-005:** ¿Library tabs "compartidas por coach" + "plantillas SIKU" requieren contratos Zod separados o un único `GET /planning/library?source={mine,favorite,coach,siku}`? Recomendación: único endpoint con filter param.

---

## §6.1 2026-05-01 · Cambios destacados (refactor 3-lane + chart restructure)

**R011.C001 Calendar — 3 carriles paralelos por día:**

- `CMP-R011.C001-CAL-DayCell` legacy DEPRECATED. Reemplazado por:
  - `CMP-R011.C001-CAL-DayHeader` (cabecera: LUN 27 + TSS + barra intensidad).
  - `CMP-R011.C001-CAL-DayLaneCell` (1 carril × 1 día) con `data-lane="0|1|2"` — `lane=0` deportes · `lane=1` recuperación + profesional · `lane=2` nutrición.
- Botón "+" ghost-slot por carril: `h-0 opacity-0 → group-hover/lane:h-7 opacity-100 + transition`. Affordance revealed-on-hover que mantiene grid denso sin distraer.
- `CMP-R011.C001-CAL-NewSessionModal` añade props:
  - `initialActivity?: { type, label }` — auto-skip a `step=form` con prefill cuando volvemos del catálogo.
  - `restrictToLane?: 0|1|2` — filtra `SPORTS` / `HEALTH_ITEMS` / `LIBRARY` al carril activo. `HEALTH_LANE_BY_ID` resuelve tests vs suplementación cuando comparten `ActivityType`.
- 2 flows nuevos: `FLW-R011-day-add-via-catalog` (cross-page con preserve de día originario) · `FLW-R011-lane-restricted-add` (creación restringida al carril originario).

**R011.C002 Activities Catalog — card horizontal compacta:**

- `CMP-R011.C002-ACT-Card` refactor a layout horizontal (~41px alt vs 100-120px previo). Border-left 2px + icon tint con color único por actividad.
- `ACTIVITY_COLOR_BY_ID` (Map module-level): distribución golden-ratio (137.508° hue) en OKLCH para 70 actividades únicas.
- `useSearchParams()` lee `date` + `from`; subtítulo contextual; helper `formatReturnDate(iso)`; `calendarHref` preserva fecha en botón Volver.

**R013 Seasons (referencia cross-frame):**

- `CMP-R013-SeasonRoadmap` elimina leyenda Familias (clutter cromático innecesario).
- `CMP-R013-INTERACTIVE-CHART` (VolumeTimeChart): fondo por microciclo `opacity 0.22` + separadores `var(--color-surface)` (mejor lectura cross-tema).
- `CMP-R013-PlanningSchedulePage` envuelve los 3 paneles principales en `<ReorderablePanelsStack>` con orden persistido en localStorage.
- `CMP-R013-ReorderablePanel` ya en uso también en R011.C001 (calendar). Drop indicator before/after + handle GripVertical lateral izquierdo + refs sincronizados.

---

## §7 Referencias

- `frontend/docs/registry.json` — frames R011.C001/C002 + R013.C001 + 7 flows nuevos
- `frontend/docs/ROUTES.md` — sección `/planning/*` con 9 sub-rutas
- `frontend/docs/JIRA_ROUTE_EPICS.md` §2.2 TV-110 — épica /planning expandida
- `frontend/lib/data/activities-catalog.ts` — catálogo 70 actividades + 5 categorías
- `frontend/lib/data/calendar-store.ts` — Zustand store sesiones
- `frontend/lib/api/contracts/r013.contract.ts` — contratos Zod seasons
- `frontend/components/planning/calendar/` — Calendar components (header/toolbar/page/session-card/weekly-summary/new-session-modal)
- `frontend/components/planning/activities-catalog/` — Catalog components
- `frontend/components/planning/reorderable-panel.tsx` — wrapper draggable + hook usePanelOrder
