# R012 · Session Editor SIKU — Dossier

> **Bloque PRD:** R012 — Generador individualizado de sesiones SIKU.
> **Ruta canónica:** `/planning/sesiones/editor`.
> **Status:** fase-5 implementado 2026-05-03 (frontend doctrina API-ready · backend MSW handlers pendientes). **Editor de creación manual añadido 2026-08-14** — ver §8.5b.
> **Plantilla:** sigue patrón R001/R011 dossier maestro.

---

## §0 Mapa de pantallas R012

| Frame | Ruta | Página | Estado |
|---|---|---|---|
| `R012.C001` | `/planning/sesiones/editor` | `PAGE-R012.C001-session-editor` | implemented 2026-05-03 + v6-tree-2026-05-03 |
| `R012.C002` | `/planning/sesiones/editor/templates` | TBD (plantillas SIKU pre-generadas) | placeholder_deferred |
| `R012.C003` | `/planning/sesiones/editor/exports` | TBD (exportar TCX/FIT/PDF) | placeholder_deferred |

> R012.C002 y R012.C003 se documentan en JIRA/Excel como pendientes; NO se implementan ahora (regla §6 CLAUDE.md `placeholder_deferred`).

---

## §1 Estructura visual — R012.C001 Session Editor

**Layout desktop ≥1024px:** 2-col responsive.
- **Col izquierda (~440px fixed):** `CMP-R012.C001-CHAT-Panel` — chat SIKU siempre presente.
- **Col derecha (flex-1):** `CMP-R012.C001-EDITOR-RightPanel` — header de tabs + body que cambia según tab activa.

**Layout <1024px:** stack vertical (chat arriba, panel abajo).

**Header global** (full-width sticky top): `CMP-R012.C001-EDITOR-Header`.

### Composición de componentes

```
PAGE-R012.C001-session-editor (page.tsx wrapper)
└── SessionEditorPage (orquestador)
    ├── SessionEditorHeader
    │   ├── PillSelect × 4 (atleta · temporada · fecha · hora)
    │   ├── Acciones (cloud sync · refresh · download · share · settings)
    │   └── SportProfileBar
    │       ├── SportAvatar (color del catálogo, colorHex)
    │       └── PillSelect × 4 (sport · specific · intensity · material)
    ├── Grid 2-col
    │   ├── SikuChatPanel (col izq)
    │   │   ├── MessageList
    │   │   │   └── MessageBubble × N (user vs siku · attachments · status)
    │   │   ├── QuickPromptsChips (cuando vacío)
    │   │   └── Composer (textarea + attachments + send)
    │   └── RightPanel (col der)
    │       ├── SessionEditorTabs (Training/Activity/Exercises/Tracks/Report)
    │       │   └── KebabOverflow (restablecer/duplicar/exportar/eliminar)
    │       └── RightPanelBody (switch por tab activa)
    │           ├── tab=training → SessionStructurePanel
    │           │   ├── Header (título + totales duración/distancia)
    │           │   ├── SessionBlockCard × N
    │           │   │   ├── Header (checkbox + label + acciones)
    │           │   │   └── Body
    │           │   │       ├── SessionBlockTree (si block.nodes V6 presente · NEW 2026-05-03)
    │           │   │       └── Legacy (detail · steps · groups · preview · deprecated · backwards-compat)
    │           │   └── ComposerAddBlock (kind chips: warmup/mainset/block/cooldown/rest/notes)
    │           └── tab≠training → SessionTabPlaceholder
    │               ├── icon · title · description · bullets
    │               └── ctaLabel
```

### Bloques (`SessionBlock`)

6 kinds canónicos:
- `warmup` — Calentamiento.
- `mainset` — Bloque principal.
- `block` — Bloques múltiples (sub-grupos).
- `cooldown` — Vuelta a la calma.
- `rest` — Descanso.
- `notes` — Notas / Resumen.

Cada bloque expone: `label` (cabecera larga) · `detail` (texto inferior expandible) · `steps` (lista bullets) · `groups` (sub-bloques en grid 3-cols) · `preview` (visualización con bars+title) · `duration_min` · `distance_m` · `intensity` (Z1..Z5).

---

## §2 Estado y modelo

### Zustand store · `lib/data/session-editor-store.ts`

```ts
interface SessionEditorState {
  draft: SessionDraft;
  activeTab: EditorTab;
  setActiveTab: (t: EditorTab) => void;
  setAthlete / setSeason / setDate / setTime: (...) => void;
  setSport / setSpecificSport / setIntensityProfile / setMaterialProfile: (...) => void;
  appendChat / replaceBlocks / addBlock / updateBlock / removeBlock / duplicateBlock / toggleExpanded / toggleSelected: (...) => void;
}

const selectTotals = (s: SessionEditorState) => ({ duration, distance });
```

### Types · `lib/data/session-editor-types.ts`

- `SessionDraft` — estado completo (metadata + blocks + chat + status + dirty flag).
- `SessionBlock` — bloque individual (kind + label + detail + steps + groups + preview).
- `ChatMessage` — autor (user|siku), text, time, status (sent|thinking|error), attachments?.
- `EditorTab` — `'training' | 'activity' | 'exercises' | 'tracks' | 'report'`.
- Catálogos: `SportProfileOption`, `IntensityZoneProfile`, `MaterialProfile`.

### Mocks · `lib/data/session-editor-mocks.ts`

- `MOCK_ATHLETES` (3) — Marti · Laia · Nico.
- `MOCK_SEASONS` (n) — temporadas con sport + rango fechas.
- `SPORT_OPTIONS` / `SPECIFIC_SPORT_OPTIONS` — catálogos perfil.
- `INTENSITY_PROFILES` — zonas pace/HR por deporte.
- `MATERIAL_PROFILES` — equipo (Pull/Tabla, etc.).
- `INITIAL_BLOCKS` — fixture sesión natación con 3 bloques (warmup + mainset con 4 grupos + cooldown).
- `SIKU_QUICK_PROMPTS` — chips de inicio del chat.
- `emptyDraft()` — factory de draft inicial.

---

## §3 APIs y contratos

### Contract Zod · `lib/api/contracts/r012-siku.contract.ts`

| Endpoint | Método | Path | Request | Response | Mock |
|---|---|---|---|---|---|
| `API-POST-siku-generate` | POST | `/siku/sessions/generate` | `SikuGenerateRequest` | `SikuGenerateResponse` | `MOCK-r012-siku-generate-success` |
| `API-POST-siku-refine` | POST | `/siku/sessions/refine` | `SikuRefineRequest` | `SikuRefineResponse` | `MOCK-r012-siku-refine-success` |
| `API-POST-sessions-save` | POST | `/sessions` | `SaveSessionRequest` (= `SessionDraft`) | `SaveSessionResponse` | (deferred) |

### Schemas Zod (resumen)

```
SessionBlockSchema = { id, kind, label, detail?, steps?, groups?, duration_min?, distance_m?, intensity? }
SessionDraftSchema = { id, athlete_id, season_id, date(YYYY-MM-DD), time(HH:MM), sport_id, ..., blocks: SessionBlock[] }
SikuGenerateRequestSchema = { athlete_id, sport_id, prompt(3-2000), ... }
SikuGenerateResponseSchema = { reply, blocks, total_distance_m, total_duration_min, warning? }
SikuRefineRequestSchema = { draft_id, prompt(3-2000), current_blocks }
SikuRefineResponseSchema = (== SikuGenerateResponse)
SaveSessionResponseSchema = { ok: true, session_id }
```

### Doctrina API-ready

Ningún componente embebe datos. Todo pasa por:
1. Mocks tipados (`session-editor-mocks.ts`) — válidos contra Zod schemas.
2. Cuando exista backend: `NEXT_PUBLIC_MOCK_API=false` y los mismos Zod schemas validan response real.

---

## §4 Flows

| ID | Trigger | Side effects |
|---|---|---|
| `FLW-R012.C001-siku-generate-session` | user envía prompt en chat con sport/specific seleccionados | append user msg + thinking msg → POST generate → replace blocks + append siku msg + dirty=true |
| `FLW-R012.C001-siku-refine-blocks` | prompt con blocks ya existentes | POST refine → replace blocks + append siku msg explicando cambios + dirty=true |
| `FLW-R012.C001-edit-block-structure` | user edita BlockCard (label/detail/steps/kind) | updateBlock/addBlock/removeBlock/duplicateBlock + dirty=true |
| `FLW-R012.C001-tab-switch` | click en SessionEditorTabs | setActiveTab(t) → RightPanel body cambia (chat se mantiene) |
| `FLW-R012.C001-save-draft` | click cloud sync icon o auto-save | POST sessions-save + dirty=false + toast |

### Cross-página

- **R012.C001 → R011.C001 (calendar):** después de save-draft la sesión guardada aparece en `/planning/calendario` en la fecha indicada (wiring vía `planning-store` — pendiente OQ-R012-02).
- **R011.C001 → R012.C001 (entry point):** desde DayCell `+` o session-card → "Editar con SIKU" abre R012.C001 con `?session=<id>` o nuevo draft.

---

## §5 Plan JIRA cross-stack (sync 2026-05-03)

**Epic:** [TV-338](https://trainingview.atlassian.net/browse/TV-338) — `/planning/sesiones   --->   (Listado + editor SIKU + biblioteca personal)`.

**Stories** (5 hermanas planas bajo TV-338, cross-stack):

| Story | Resumen | Subtareas fe+be |
|---|---|---|
| [TV-340](https://trainingview.atlassian.net/browse/TV-340) | Layout 2-col + Header + SportProfileBar + Tabs + Kebab | [TV-347](https://trainingview.atlassian.net/browse/TV-347) (fe) blocks [TV-348](https://trainingview.atlassian.net/browse/TV-348) (be) |
| [TV-341](https://trainingview.atlassian.net/browse/TV-341) | Chat SIKU + generate flow · POST /siku/sessions/generate | [TV-349](https://trainingview.atlassian.net/browse/TV-349) (fe) blocks [TV-350](https://trainingview.atlassian.net/browse/TV-350) (be) |
| [TV-342](https://trainingview.atlassian.net/browse/TV-342) | Structure panel + 6 block kinds + BlockCard editor (+ V6 extension scope) | [TV-351](https://trainingview.atlassian.net/browse/TV-351) (fe) blocks [TV-352](https://trainingview.atlassian.net/browse/TV-352) (be) |
| [TV-343](https://trainingview.atlassian.net/browse/TV-343) | Refine flow + Save draft + integración calendar R011 | [TV-353](https://trainingview.atlassian.net/browse/TV-353) (fe) blocks [TV-354](https://trainingview.atlassian.net/browse/TV-354) (be) |
| [TV-361](https://trainingview.atlassian.net/browse/TV-361) **(NEW 2026-05-03)** | V6 exercise tree · jerarquía 5 niveles · símbolos •◦▪-› · doc + prototipo | TV-362 (fe · pendiente crear) |

Cada Story tiene `parent=TV-338`. Cada Subtarea tiene `parent=Story`. Cross-stack vía link `Blocks` (frontend → backend) según regla CLAUDE.md §8.

**Estado workflow:** todas en `Borrador` (creadas 2026-05-03 desde sync). Próximo paso → mover a `REFINEMENT BACKLOG` cuando entren al sprint.

---

## §6 Open questions

| ID | Pregunta | Owner | Prioridad |
|---|---|---|---|
| OQ-R012-01 | Handlers MSW para SIKU generate/refine/save pendientes | frontend | P1 |
| OQ-R012-02 | Integración Calendar (R011.C001) ↔ Editor (R012.C001) — wiring planning-store post save | frontend | P1 |
| OQ-R012-03 | Persistencia draft local (localStorage) si user navega fuera sin guardar — UX TBD | UX | P2 |
| OQ-R012-04 | Collaborative editing multi-coach (cursor compartido) — feature post-MVP backend | backend | P3 |
| OQ-R012-05 | Export TCX/FIT/PDF de sesión guardada (R012.C003) — formato y trigger | producto | P3 |
| OQ-R012-06 | Templates SIKU pre-generadas (R012.C002) — catálogo y filtros | producto | P3 |
| OQ-R012-07 | Soft delete vs hard delete de bloques (kebab) — confirmación modal? | UX | P2 |
| OQ-R012-08 | Diff de bloques pre/post-refine para que SIKU explique cambios visuales | frontend | P2 |
| OQ-R012-09 **(NEW 2026-08-14)** | El asistente de alta (`/sessions/create/assistant`, paso 1) elige deporte y lo manda como `?sport=` al navegar al editor, pero `session-editor-container.tsx`/`page.tsx` del editor solo leen `searchParams.id` — el `sportCode` elegido se descarta y el draft nuevo siempre nace `sportId: 'swimming'` (`emptyDraft()`). Cable roto, no decisión de producto: arreglarlo es leer `searchParams.sport` y llamar `setSport()` cuando no hay `id`. | frontend | P1 |

---

## §7 Referencias

- **PRD:** `TrainingView_PRD.docx` §3.X (sección SIKU + Session Generator).
- **UIUX Spec:** `TrainingView_UIUX_Master_Spec.docx` §17 (Session Editor).
- **Q&A canónicas:** `Preguntas_Skills_old.docx` (sobrescriben PRD/UIUX si divergen).
- **Registry SSoT:** `frontend/docs/registry.json` v0.13.1 → entrada `frames.R012.C001`.
- **Changelog operativo:** `frontend/docs/registry-changelog.md` § 2026-05-03 (entry V6 superior + entry session-editor inicial).
- **Modelo de datos canónico (V6):** `frontend/docs/SESSION_SCHEMATIC_MODEL.md` — capas A/B/C JSONB · IR jerárquico · 4 vistas · roadmap. Prototipo `frontend/prototypes/R012_session_schematic_v1.html`.
- **Contracts spec:** `frontend/docs/FRONT_API_CONTRACTS.md`.
- **Schema IDs:** `frontend/docs/FRONTEND_ID_SCHEMA.md`.
- **JIRA naming:** `frontend/docs/JIRA_TASK_SPEC.md` §3 (regla 2026-05-02).
- **Sport icons:** `frontend/docs/SPORT_ICONS.md` (los iconos de deporte en SportProfileBar consumen `<ActivityIcon>`).
- **Theme tokens:** `frontend/docs/THEME_TOKEN_COMPLIANCE.md` (NUNCA hex literales en este editor).
- **Figma:** fileKey `YYxnM1ZL3VM9VXW3c0NPYj` · página `1 — App Principal` · frame R012.C001 (figma_node TBD).

---

## §8 Modelo V6 — extensión jerárquica de bloques (NEW 2026-05-03)

**Scope:** extensión backwards-compatible del renderer de bloques. `SessionBlock` ahora soporta opcionalmente `nodes: V6ExerciseNode[]` con jerarquía 5 niveles fiel a la notación SIKU del prompt V6 / Manual v5.0.

### §8.1 Símbolos jerárquicos (vinculantes)

| Nivel | Símbolo | Indent | Token color | Semántica típica |
|---|---|---|---|---|
| 1 | `•` | 0 | `--navy` | Bloque |
| 2 | `◦` | 18px | `--navy` | Serie |
| 3 | `▪` | 36px | `--teal` | Repetición |
| 4 | `–` | 54px | `--ink-muted` | Ejercicio |
| 5 | `›` | 72px | `--ink-faint` italic | Nota / refinamiento |

**Regla:** la jerarquía se expresa **sólo** mediante símbolos + indentación + multiplicadores. **PROHIBIDO** escribir literalmente "Bloque", "Serie", "Repetición".

### §8.2 Orden de campos (siempre el mismo, intermedios opcionales)

```
[Multiplicador] [Volumen] | [Estilo] | [Tipo] | [Zona] | [Material] | [Descanso] | [Ritmo|Potencia]
```

Ejemplos:

```
8×100m | Esp | Tec | Z2 | Pal+Tub | d./30'' | Ritmo: 1:40/100
4×10' | Z4 | 88-94% FTP | d./5' Z1
500m | Z1
```

### §8.3 Defaults que NO se imprimen

- Estilo Crol simple (sin mezcla).
- Sin material.
- Piscina 25m.

### §8.4 Tipos canónicos

```ts
type V6Level = 1 | 2 | 3 | 4 | 5;
type V6NodeKind = 'exercise' | 'info';
type V6InfoPrefix = 'Variación' | 'Patrón' | 'Patrón progresivo' | 'Nota' | 'Bucle continuo';
type V6RestMode = 'd' | 'c';                          // d./pasivo · c./ciclo total
type V6ExerciseType = 'Tec' | 'Suave' | 'Prog' | 'Sprint';

interface V6ExerciseNode {
  id: string;
  level: V6Level;
  kind: V6NodeKind;
  multiplier?: string;       // "8x", "3x"
  volume?: string;           // "100m", "30''", "45'"
  style?: string;            // "Crol", "Esp+PB", "PiesCrol+Tab"
  exerciseType?: V6ExerciseType;
  zone?: string;             // "Z1".."Z5", "Z2-Z4", "Z3b"
  material?: ReadonlyArray<string>;
  rest?: { mode: V6RestMode; value: string };
  pace?: string;             // "1:35/100"
  prefix?: V6InfoPrefix;     // sólo info nodes
  text?: string;             // sólo info nodes
  children?: ReadonlyArray<V6ExerciseNode>;
}
```

### §8.5 Componente render

`CMP-R012.C001-EDITOR-BlockTree` (`frontend/components/sesiones/session-block-tree.tsx`) — recursivo. Cuando `SessionBlock.nodes` está presente, `SessionBlockCard` renderiza `<SessionBlockTree nodes={block.nodes} />` y omite el renderer legacy. Cuando `nodes` es `undefined`, sigue el renderer legacy (`detail` / `steps` / `groups`). Backwards-compatible al 100%.

### §8.5b Editor de creación manual (NEW 2026-08-14) — resuelve OQ-R012-V6-01

**Antes de esta tanda:** `addBlock(kind)` creaba un `SessionBlock` correcto pero con `nodes: []` — no existía NINGUNA acción de store para meter contenido dentro. La única vía que poblaba `nodes` era el chat SIKU (`applyGeneratedBlocks`, sustituye TODOS los bloques a la vez). Un entrenador que creaba un bloque a mano se quedaba con un título y nada más.

**Ahora:** el store gana 5 acciones nuevas, todas en `lib/data/session-editor-store.ts`, todas trabajando sobre el mismo `V6ExerciseNode` de siempre — **cero cambio de forma del modelo**, así que el contrato Zod de `packages/siku/src/schemas/session.schema.ts` no se ha tocado y sigue siendo válido para lo que la IA genera:

```ts
addNode: (blockId: string, parentNodeId: string | null, node: Omit<V6ExerciseNode, 'id' | 'level'>) => void;
removeNode: (blockId: string, nodeId: string) => void;
duplicateNode: (blockId: string, nodeId: string) => void;
moveNode: (blockId: string, nodeId: string, dir: -1 | 1) => void;
renameBlock: (id: string, label: string) => void;
```

`addNode` calcula `id`/`level` de TODO el subárbol que recibe (no solo la raíz que inserta) — necesario porque el formulario puede mandar un nodo con hijos ya colgados (p. ej. una Nota) sin saber en qué nivel va a acabar.

**UI nueva** (`components/sesiones/`):
- `session-node-create-form.tsx` — formulario inline "Añadir paso" (Tipo Serie/Ronda · Repeticiones · Zona · Recuperación · Volumen · Estilo · Material · Ritmo · Intención · Nota), disponible en la raíz de cada bloque y dentro de cada Ronda anidada.
- `session-node-field-editors.tsx` — los editores de campo, extraídos de `session-block-tree.tsx` para que los reutilicen tanto el formulario de creación como los popovers de edición que ya existían.
- `session-node-variant-editor.tsx` — crear/editar/eliminar **variaciones por repetición** ("+ Añadir rango": 1º-4º Z1 d./10'', 5º-10º Z2 d./20''…). El modelo YA las soportaba (`kind:'info', prefix:'Variación'` agrupando rangos `kind:'exercise'` con `text`+`zone`+`rest` — es exactamente lo que SIKU ya genera, ver `m1-1` en `INITIAL_BLOCKS`); lo que faltaba era la UI para crearlas a mano. Incluye `coberturaDeRangos()`: avisa ("X de Y cubiertas", ámbar si no cuadra) cuando los rangos no suman el total del multiplicador.
- `sport-field-catalog.ts` (`shared/session-format/`) — **presentación pura, no modelo**: por deporte (`ActivityType`), qué unidad tiene `volume` (m/km/reps/min), si `style` es un catálogo cerrado o texto libre, qué opciones tiene `material`, y el rótulo/formato de `pace` ("Ritmo objetivo" en natación, "Carga" en fuerza, "Potencia/velocidad" en ciclismo). Cubre los 8 deportes con estructura prescribible: `swimming · running · trail · cycling · cycling-road · strength · mobility · brick`. `physio/nutrition/psychology/recovery/rest` quedan fuera a propósito — sesiones de apoyo sin series que prescribir, el bloque `notes` (texto libre) ya las cubre. **No añade campos al `V6ExerciseNode`**: reutiliza `volume`/`style`/`material`/`pace` tal cual, solo cambia su unidad/opciones/rótulo según el deporte de la sesión.

**Selector de deporte, cable arreglado de paso:** `SportProfileBar` (`components/sesiones/sport-profile-bar.tsx`) existía como componente probado desde antes, pero no se montaba en ninguna pantalla — `draft.sportId` solo podía ser `'swimming'` en toda la app. Ahora vive como fila 2 de `SessionEditorHeader`. Sigue pendiente el cable del asistente de alta (OQ-R012-09, §6).

**Verificado:** 58 tests (`tests/unit/session/`) + a mano en el navegador con natación y fuerza — el catálogo de fuerza (Ejercicio libre, reps/'', "Carga: 60kg · %70 1RM", Material Barra/Mancuernas/Máquina/Peso corporal/Bandas/Kettlebell) se confirmó en pantalla tras arreglar `SportProfileBar`. `running/trail/cycling/cycling-road/mobility/brick` solo por test de componente — sin verificar a golpe de click todavía.

### §8.6 Referencias canónicas

- **Doc maestra:** `frontend/docs/SESSION_SCHEMATIC_MODEL.md` v1.0 (modelo PostgreSQL · capas JSONB A/B/C · IR · notación · 4 vistas · roadmap).
- **Prototipo HTML:** `frontend/prototypes/R012_session_schematic_v1.html` (4 vistas navegables con datos sintéticos).
- **Fuentes vinculantes:** `Prompt_Entrenamiento_V4_Corregido.md` (notación SIKU canónica) · `X. Sesión de Entrenamiento.docx` (manual técnico v5.0) · `chat_Descripcion_Sesiones.docx` (decisiones Marti) · `0X__1. Listado de Informacion.docx` §11 (PRD).

### §8.7 Open questions V6

| ID | Pregunta | Owner | Prioridad |
|---|---|---|---|
| ~~OQ-R012-V6-01~~ | ~~Editor inline de chips V6~~ — **RESUELTO 2026-08-14**, ver §8.5b. | — | — |
| OQ-R012-V6-02 | Compilador IR → C_dense plan[] (desnormalización para timeline V3) — backend job | backend | P1 |
| OQ-R012-V6-03 | Validador zonas/material vs `intensity_profile_id` + `equipment_profile_id` de la sesión | frontend | P2 |
| OQ-R012-V6-04 | Drag-and-drop entre niveles (subir/bajar nivel del nodo) — sigue abierta; §8.5b añadió mover ENTRE hermanos del mismo nivel (`moveNode`), no entre niveles distintos | UX | P2 |
| OQ-R012-V6-05 | Persistencia `node_id` estable en refines SIKU para preservar referencias chat | frontend | P1 |
| OQ-R012-V6-06 **(NEW 2026-08-14)** | Sin deshacer: borrar un paso/ronda/bloque a mano es irreversible salvo rehacerlo. Con `addNode`/`removeNode`/`moveNode`/`duplicateNode` ya construidos, un historial deshacer/rehacer sería relativamente barato (mismo patrón immer/zundo sobre el store). | frontend | P2 |
| OQ-R012-V6-07 **(NEW 2026-08-14)** | Un rango de "Variaciones por repetición" (§8.5b) solo lleva texto+zona+descanso; no puede llevar `style`/`pace` propios (un `12×100m` real a veces cambia de estilo o ritmo por tramo, no solo de zona). El campo ya existe en el modelo — falta ofrecerlo en `VariantRangeEditor`. | frontend | P3 |
| OQ-R012-V6-08 **(NEW 2026-08-14)** | Sin plantillas: no se puede guardar un bloque como plantilla propia del entrenador ni copiar un paso de un bloque a otro (solo duplicar en el mismo sitio). Relacionado con OQ-R012-06 (templates SIKU) pero es un caso distinto — plantillas del propio coach, no generadas. | producto | P3 |
| OQ-R012-V6-09 **(NEW 2026-08-14)** | Sin validación de mínimos: se puede guardar una Serie completamente vacía (sin volumen, sin nada) desde `session-node-create-form.tsx` — crea un nodo sin contenido, sin ningún aviso. | frontend | P3 |
