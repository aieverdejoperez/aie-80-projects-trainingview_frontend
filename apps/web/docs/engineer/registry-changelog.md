# Registry Changelog (operational)

> Bitácora cronológica de cambios sobre `registry.json` y los dossiers asociados (R0NN). Complementa el `_meta.changelog` y `changelog[]` del propio JSON con narrativa de implementación. SSoT del dato sigue siendo `registry.json`; este archivo es lectura humana.

---

## 2026-05-03 · R012 V6 exercise tree + R016 performance refinement + doc session-schematic-model

**Scope:** `R012.C001` (Session Editor SIKU · extensión modelo bloques) · `R016.C001` (Performance overview · refinement) · doc nueva.

### R012 — modelo V6 jerárquico (extensión backwards-compatible)

**Tipos nuevos** (`lib/data/session-editor-types.ts`):

- `V6Level` — `1 | 2 | 3 | 4 | 5` (símbolos `•◦▪-›` indent 18px por nivel).
- `V6NodeKind` — `'exercise' | 'info'` (chips de campos vs prefijo informativo).
- `V6InfoPrefix` — `'Variación' | 'Patrón' | 'Patrón progresivo' | 'Nota' | 'Bucle continuo'`.
- `V6RestMode` — `'d' | 'c'` (descanso pasivo `d./30''` vs ciclo total `c./1'30''`).
- `V6ExerciseType` — `'Tec' | 'Suave' | 'Prog' | 'Sprint'` (semántica · no default).
- `V6ExerciseNode` — nodo recursivo con campos en orden vinculante: `[Multiplicador] [Volumen] | [Estilo] | [Tipo] | [Zona] | [Material] | [Descanso] | [Ritmo]`.

**Cambios sobre componentes existentes:**

- `SessionBlock` ahora expone `nodes?: ReadonlyArray<V6ExerciseNode>`. Cuando está presente sustituye al renderer legacy (`detail` / `steps` / `groups` quedan deprecated · backwards-compatible · existing data sigue renderizando).
- `INITIAL_BLOCKS` (mocks) extendido con árboles V6 fieles a SIKU prompt (natación con bloques múltiples Crol/Esp/PB/Pal · variaciones · patrones progresivos).
- Store sin cambios de API: mismo `updateBlock` muta `nodes` indirectamente.

**Componente nuevo:**

- `CMP-R012.C001-EDITOR-BlockTree` (`frontend/components/sesiones/session-block-tree.tsx`) — renderer recursivo de `V6ExerciseNode`. Símbolos por nivel + chips por campo (multiplier · volume · style · zone · material · rest · pace) + prefijos info en italic. Tokens-only.

**Doc canónica nueva:**

- `frontend/docs/SESSION_SCHEMATIC_MODEL.md` (v1.0 · 2026-05-03) — modelo de datos completo:
  - §1 Capa relacional PostgreSQL hot path (`sessions`, `session_summary_*`, `session_payloads` JSONB, `workout_drafts` cold path).
  - §1.2 Capas A/B/C del JSONB `session_payloads.payload` (meta · timelines segmentados · arrays paralelos densos).
  - §1.3 IR (Intermediate Representation) AST jerárquico.
  - §2 Notación visual SIKU V4/V5 (símbolos, orden de campos, defaults que sí/no se imprimen).
  - §3 4 vistas canónicas (V1 calendar card · V2 ficha completa · V3 timeline ejecución · V4 coach editor).
  - §4 Especialización por deporte (módulos estancos combinables).
  - §5 Estados de la sesión (máquina draft→planned→live→completed).
  - §6 Roadmap producción Next.js (componentes, contratos, MSW handlers).

**Prototipo HTML:**

- `frontend/prototypes/R012_session_schematic_v1.html` — prototipo navegable de las 4 vistas con datos sintéticos (referencia visual para Pedri/Carles).

### R016 — Performance overview refinement

**`performance-page.tsx` +295 líneas:**

- Best efforts × deporte expandidos con grid horizontal + iconos custom.
- Adherencia donut con segments token (color-success/warn según %).
- Tooltips PMC mejorados (CTL/ATL/TSB/TSS día hover).
- Period switcher refactor (7d/28d/90d/6m/1y/all/custom · query state).
- Charts SVG in-house pulidos (NO recharts/D3).

**`performance-mocks.ts` +140 líneas:**

- Datasets best-efforts complementados (5 deportes × N marcas).
- Achievements adicionales (medallas SVG inline).

**Sin nuevas Stories JIRA** — son refinements bajo TV-344/345/346 ya existentes (Borrador). Anotación en TV-344 con delta.

### Sync

- `registry.json` v0.13.0 → **v0.13.1** · entrada `R012.C001` actualizada (componente `CMP-R012.C001-EDITOR-BlockTree` añadido · notes V6 · status `v6-tree-2026-05-03`).
- `registry.json._meta.related.session_schematic_model` → `./SESSION_SCHEMATIC_MODEL.md`.
- `R012_DOSSIER.md` §8 nueva (Modelo V6) + §1 composición tree actualizada + §7 referencia SESSION_SCHEMATIC_MODEL.md.
- `TrainingView_Frontend_Registry.xlsx` regenerado (`scripts/create_registry_xlsx.py`).
- JIRA: TV-342 + TV-338 descriptions actualizadas con scope V6 · nueva Story V6 bajo TV-338 · comment TV-344 con delta.

---

## 2026-05-01 · R011 3-lane calendar + chart restructure + reorderable stack

**Scope:** `R011.C001` (Calendar) · `R011.C002` (Activities Catalog) · `R013.C001` (Seasons Editor)

**Cambios sobre componentes existentes:**

- `CMP-R011.C001-CAL-DayCell` → DEPRECATED. Reemplazado por:
  - `CMP-R011.C001-CAL-DayHeader` (NUEVO) — cabecera de día (LUN 27 + TSS + barra intensidad).
  - `CMP-R011.C001-CAL-DayLaneCell` (NUEVO) — celda 1 carril × 1 día con `data-lane="0|1|2"`. Botón "+" ghost-slot (`h-0 opacity-0 → group-hover/lane:h-7 opacity-100 + transition`).
- `CMP-R011.C001-CAL-NewSessionModal` — nuevas props:
  - `initialActivity?: { type, label }` — auto-skip a `step=form` con prefill (cross-page con catálogo).
  - `restrictToLane?: 0 | 1 | 2` — filtra `SPORTS` / `HEALTH_ITEMS` / `LIBRARY` por carril activo. Mapa `HEALTH_LANE_BY_ID` resuelve casos donde tests vs suplementación comparten `ActivityType`.
- `CMP-R011.C002-ACT-Card` — refactor a layout horizontal compacto (~41px alt vs 100-120px previo):
  - Border-left 2px + icon tint con color único por actividad.
  - `ACTIVITY_COLOR_BY_ID` Map module-level: distribución golden-ratio (137.508° hue) en OKLCH para 70 actividades únicas.
  - Eliminadas etiquetas facet y footer hover (densidad informacional).
- `CMP-R011.C002-ActivitiesCatalogPage` — `useSearchParams()` lee `date` + `from`; subtítulo contextual; helper `formatReturnDate(iso)`; `calendarHref` preserva fecha en botón Volver.
- `CMP-R013-SeasonRoadmap` — eliminada leyenda Familias (clutter cromático innecesario).
- `CMP-R013-INTERACTIVE-CHART` (VolumeTimeChart) — fondo por microciclo `opacity 0.22` + separadores `var(--color-surface)` para mejor lectura cross-tema.
- `CMP-R013-PlanningSchedulePage` — añade `<ReorderablePanelsStack>` envolviendo los 3 paneles principales con orden persistido en localStorage.

**Componente nuevo:**

- `CMP-R013-ReorderablePanel` (`frontend/components/planning/reorderable-panel.tsx`) — wrapper draggable + hook `usePanelOrder<TId>`. Drop indicator before/after + handle `GripVertical` lateral izquierdo + persistencia localStorage. Refs sincronizados (`draggingIdRef`, `dropPositionRef`) para evitar stale closures en el drag.

**Flows nuevos:**

- `FLW-R011-day-add-via-catalog` — DayCell `+` → modal browse → "Ver todas las actividades" → catálogo (`?date&from=calendar`) → ActivityCard click → calendar (`?newSession&prefill&date`) → modal pre-rellenado en `step=form` → submit añade sesión al día originario.
- `FLW-R011-lane-restricted-add` — DayCell `+` por carril → modal con `restrictToLane` → solo categorías del carril visibles.
- `FLW-R013-reorder-panels` — drag desde `GripVertical` handle → drop indicator (before/after) → `setOrder` → localStorage persiste.

**Rutas verificadas:** `/planning/calendario`, `/planning/temporadas`, `/planning/actividades` registradas con estado `implementado fase 2026-05-01`.

**Sync:** `TrainingView_Frontend_Registry.xlsx` regenerado · `R011_DOSSIER.md` actualizado · `THEME_TOKEN_COMPLIANCE.md` patrón ghost-slot · `BRAND_SYSTEM.md` nota `ACTIVITY_COLOR_BY_ID`.

---

## 2026-05-02 · Sport icons system + cross-app sync + new-session-modal symmetric

**Scope:** transversal (calendar · catalog · onboarding · sesiones · sport-profile-bar)

**Sistema unificado de iconos de actividad/deporte:**

- **10 SVG flat-sticker** en `frontend/public/sport-icons/` — paleta interna FIJA (multicolor, NO se tiñen): `trail · running · cycling · mtb · swim-pool · kayak · strength · triathlon · supplementation · alimentacion`.
- **Wrappers obligatorios:** `<SportIcon sport={code}>` (pictograma del set Figma resuelto por el `code` del catálogo deportivo) + `<ActivityIcon icon={lucide} customSportIcon={icon-id}>` (ilustración custom de ACTIVIDAD, calendar/catalog).
- **Registry dispatch:** `frontend/lib/sport-icons/custom-icon-assets.ts` con `CUSTOM_ICONS` (icon-id→ruta SVG) + `ACTIVITY_TO_CUSTOM_ICON` (CatalogActivity.id→icon-id). NO usar `mapsTo` para dispatch (varios `mapsTo` comparten valor — ej. sp-mtb/sp-cycling/sp-gravel todas a 'cycling').
- **Sub-modalidades:** nuevos `ActivityType` 'trail' + 'cycling-road' (subtypes de running/cycling para evitar contagio cross-modalidad) + lane switches actualizados (`getLane` views.tsx + `laneOfType` new-session-modal.tsx).
- **12 sites migrados a wrappers:** session-card · session-detail-panel · views.tsx · new-session-modal form-step · calendar-toolbar ×2 · metrics-panel · activity catalog · sesiones sport-profile-bar · onboarding sport-chip + step-nivel.
- **PROHIBIDO** `meta.icon`/`sport.icon` directo — auditoría limpia post-migración.

**Activity catalog uniformity:** cards h-11 (39px) · BrowseStep refactor 3 secciones lane-aware (Deportes / Recuperación·Tests·Pro / Nutrición·Suplementación) · cards horizontales simétricas con catalog (h-11 + slot 52px + border-left 2px + ActivityIcon fill) · grid 3-cols · MRU caps (9 sports · 9 health · 5 library) · search input filtra biblioteca.

**Etiquetas:** `nu-plan` 'Plan de alimentación' → 'Alimentación' + `nu-session` 'Sesión nutrición' → 'Suplementación'.

**Doc canónica:** `frontend/docs/SPORT_ICONS.md` (12 secciones · pipeline · troubleshooting · checklist add/replace).

**Reglas durables CLAUDE.md §10 update 2026-05-02:**
- Sport icons system vinculante para futuras piezas frontend que rendericen actividades.
- JIRA naming convention sustituye reglas previas. Patrón canónico `<ruta-canónica>   --->   (<contexto opcional>)`. PROHIBIDO prefijos `EPIC `, `[STORY]`, `[FRONTEND]`, `[FASE-N]`. Issues transversales sin URL → prefijo literal `[Infra]   --->   (...)`. Detalle `JIRA_TASK_SPEC.md` §3.

---

## 2026-05-03 · R012.C001 Session Editor SIKU + R016.C001 Performance + sync integral

**Scope:** `R012.C001` (Session Editor SIKU) · `R016.C001` (Performance) · corrección mapping registry

### Componentes nuevos R012.C001 — `/planning/sesiones/editor`

Editor SIKU completo. Layout 2-col desktop: Chat SIKU izq (interlocución cross-tab) + RightPanel der (Tabs como header del panel).

| ID | Archivo | Rol |
|---|---|---|
| `PAGE-R012.C001-session-editor` | `app/(app)/planning/sesiones/editor/page.tsx` | Route App Router |
| `CMP-R012.C001-EDITOR-Header` | `components/sesiones/session-editor-header.tsx` | Top bar (atleta · temporada · fecha · hora + acciones cloud/refresh/download/share/settings) + SportProfileBar embebido |
| `CMP-R012.C001-EDITOR-SportProfileBar` | `components/sesiones/sport-profile-bar.tsx` | Sport · Specific · Intensity Profile · Material Profile (4 pill-selects + avatar deporte) |
| `CMP-R012.C001-EDITOR-Tabs` | `components/sesiones/session-editor-tabs.tsx` | Training / Activity / Exercises / Tracks / Report (underline animado + kebab overflow menu) |
| `CMP-R012.C001-EDITOR-RightPanel` | `components/sesiones/session-editor-page.tsx` | Container wrapper del body que cambia según tab activa |
| `CMP-R012.C001-EDITOR-StructurePanel` | `components/sesiones/session-structure-panel.tsx` | Lista editable de bloques (warmup · mainset · block · cooldown · rest · notes) + composer "añadir bloque" |
| `CMP-R012.C001-EDITOR-BlockCard` | `components/sesiones/session-block-card.tsx` | Card de bloque expandible: header (checkbox + label + acciones) + body (detail · steps · groups · preview) |
| `CMP-R012.C001-EDITOR-TabPlaceholder` | `components/sesiones/session-tab-placeholder.tsx` | Placeholder reutilizable para Activity/Exercises/Tracks/Report |
| `CMP-R012.C001-CHAT-Panel` | `components/sesiones/siku-chat-panel.tsx` | Chat con SIKU AI (mensajes + composer + attachments + chips quick-prompts) |

### Estado y contratos R012

- **Zustand store:** `lib/data/session-editor-store.ts` — draft + chat + UI flags + acciones tipadas. Selectors: `selectTotals`.
- **Types:** `lib/data/session-editor-types.ts` — `SessionDraft`, `SessionBlock`, `BlockKind`, `ChatMessage`, `EditorTab`, profile catalogs.
- **Mocks:** `lib/data/session-editor-mocks.ts` — `MOCK_ATHLETES`, `MOCK_SEASONS`, `SPORT_OPTIONS`, `SPECIFIC_SPORT_OPTIONS`, `INTENSITY_PROFILES`, `MATERIAL_PROFILES`, `INITIAL_BLOCKS`, `SIKU_QUICK_PROMPTS`.
- **Contract Zod:** `lib/api/contracts/r012-siku.contract.ts` — `SessionDraftSchema`, `SessionBlockSchema`, `SikuGenerateRequest/Response`, `SikuRefineRequest/Response`, `SaveSessionRequest/Response`. Endpoints: `API-POST-siku-generate`, `API-POST-siku-refine`, `API-POST-sessions-save`.

### Flows R012 nuevos

- `FLW-R012.C001-siku-generate-session` — prompt en chat → `API-POST-siku-generate` → `replaceBlocks` → draft.dirty.
- `FLW-R012.C001-siku-refine-blocks` — prompt con bloques existentes → `API-POST-siku-refine`.
- `FLW-R012.C001-edit-block-structure` — edición inline BlockCard.
- `FLW-R012.C001-tab-switch` — cambio entre 5 tabs (chat siempre persistente).
- `FLW-R012.C001-save-draft` — `API-POST-sessions-save` → integración futura calendar R011.C001.

### Componentes nuevos R016.C001 — `/planning/performance`

Overview rendimiento completo. 4 tabs · charts SVG in-house (NO recharts/D3 — tokens DS y multitema).

| ID | Archivo | Rol |
|---|---|---|
| `PAGE-R016.C001-performance-overview` | `app/(app)/planning/performance/page.tsx` | Route + container |
| `CMP-R016-PerformancePage` | `components/performance/performance-page.tsx` | Página completa 606+ líneas con 4 tabs inline |
| `CMP-R016-Header` | (en performance-page.tsx) | Header con period selector + sport filter |
| `CMP-R016-IntensityProfileHeader` | (en performance-page.tsx) | Header de zonas con profile selector |

**Tabs:** Rendimiento (PMC CTL/ATL/TSB + evolution series + weekly volume + adherencia + streak) · Zonas y perfil (distribución × deporte + KPI bands + intensity profiles + sport profile bar) · Objetivos (mock goals con editor inline) · Logros (achievements + medallas).

### Estado y mocks R016

- **Mocks:** `lib/data/performance-mocks.ts` (606 líneas) — `PERFORMANCE_PERIODS`, `ADHERENCE_DATA`, `BEST_EFFORTS_BY_SPORT`, `INTENSITY_PROFILES`, `KPI_BAND_BY_SPORT`, `MOCK_ACHIEVEMENTS`, `MOCK_GOALS`, `SPORT_PROFILE_BY_SPORT`, `STREAK_BEST`, `STREAK_DAYS`, `ZONE_DISTRIBUTION_BY_SPORT`, `ZONE_SETS_BY_SPORT` + builders `buildPMC`, `buildEvolutionSeries`, `buildWeeklySeries`.
- **Contract:** `r016.contract.ts` PENDIENTE generar (mientras tanto solo mocks tipados).

### Flows R016 nuevos

- `FLW-R016.C001-period-switch` — chip 7d/28d/90d/6m/1y/all/custom → rebuild charts.
- `FLW-R016.C001-tab-switch` — Rendimiento/Zonas/Objetivos/Logros.
- `FLW-R016.C001-sport-filter` — SportIcon chip → filter cross-tab.
- `FLW-R016.C001-edit-goal` — pencil → modal/sheet inline → `API-PATCH-performance-goal` (deferred).
- `FLW-R016.C001-pmc-zoom` — hover tooltip + range zoom.

### Corrección mapping registry

- **`/planning/performance`** antes apuntaba a `PAGE-R012.C001-performance-overview` (mal mapeado). Ahora correctamente `PAGE-R016.C001-performance-overview`. R012 queda exclusivamente para Session Editor SIKU.

### Otros cambios

- **`CMP-ICN-TrailShoe`** NEW — `components/icons/trail-shoe.tsx` icono custom para sub-modalidad trail.
- Componentes planning (calendar header/page/toolbar · planning-chart-frame · planning-editor · planning-schedule-page · reorderable-panel · season-roadmap) refinados (motion + tokens + a11y).
- `lib/data/planning-store.ts` ampliado con acciones cross-page editor↔calendar.

### Sync

- `frontend/docs/registry.json` v0.12.0 → **v0.13.0** (R012.C001 + R016.C001 frames · 3 contracts SIKU · 9 DTOs · 10 flows · changelog · route correction).
- `frontend/docs/R012_DOSSIER.md` NEW (plantilla replicable Session Editor).
- `frontend/docs/R011_DOSSIER.md` revisado.
- `frontend/docs/THEME_TOKEN_COMPLIANCE.md` + `BRAND_SYSTEM.md` revisados.
- `TrainingView_Frontend_Registry.xlsx` regenerado.

### Open questions

- OQ-R012-01: handlers MSW para SIKU generate/refine/save pendientes.
- OQ-R012-02: integración Calendar (R011.C001) ↔ Editor (R012.C001) — wiring planning-store pendiente.
- OQ-R012-03: persistencia draft local (localStorage) si user navega fuera del editor sin guardar — UX TBD.
- OQ-R016-01: contract Zod `r016.contract.ts` pendiente.
- OQ-R016-02: edit-goal modal/sheet — diseño Figma pendiente.
- OQ-R016-03: PMC tooltip/zoom interaction final TBD.
