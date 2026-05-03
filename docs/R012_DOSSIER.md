# R012 · Session Editor SIKU — Dossier

> **Bloque PRD:** R012 — Generador individualizado de sesiones SIKU.
> **Ruta canónica:** `/planning/sesiones/editor`.
> **Status:** fase-5 implementado 2026-05-03 (frontend doctrina API-ready · backend MSW handlers pendientes).
> **Plantilla:** sigue patrón R001/R011 dossier maestro.

---

## §0 Mapa de pantallas R012

| Frame | Ruta | Página | Estado |
|---|---|---|---|
| `R012.C001` | `/planning/sesiones/editor` | `PAGE-R012.C001-session-editor` | implemented 2026-05-03 |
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
    │       ├── SportAvatar (color invariante --color-sport-*)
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
    │           │   │   └── Body (detail · steps · groups · preview)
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

**Stories** (4 hermanas planas bajo TV-338, cross-stack):

| Story | Resumen | Subtareas fe+be |
|---|---|---|
| [TV-340](https://trainingview.atlassian.net/browse/TV-340) | Layout 2-col + Header + SportProfileBar + Tabs + Kebab | [TV-347](https://trainingview.atlassian.net/browse/TV-347) (fe) blocks [TV-348](https://trainingview.atlassian.net/browse/TV-348) (be) |
| [TV-341](https://trainingview.atlassian.net/browse/TV-341) | Chat SIKU + generate flow · POST /siku/sessions/generate | [TV-349](https://trainingview.atlassian.net/browse/TV-349) (fe) blocks [TV-350](https://trainingview.atlassian.net/browse/TV-350) (be) |
| [TV-342](https://trainingview.atlassian.net/browse/TV-342) | Structure panel + 6 block kinds + BlockCard editor | [TV-351](https://trainingview.atlassian.net/browse/TV-351) (fe) blocks [TV-352](https://trainingview.atlassian.net/browse/TV-352) (be) |
| [TV-343](https://trainingview.atlassian.net/browse/TV-343) | Refine flow + Save draft + integración calendar R011 | [TV-353](https://trainingview.atlassian.net/browse/TV-353) (fe) blocks [TV-354](https://trainingview.atlassian.net/browse/TV-354) (be) |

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

---

## §7 Referencias

- **PRD:** `TrainingView_PRD.docx` §3.X (sección SIKU + Session Generator).
- **UIUX Spec:** `TrainingView_UIUX_Master_Spec.docx` §17 (Session Editor).
- **Q&A canónicas:** `Preguntas_Skills_old.docx` (sobrescriben PRD/UIUX si divergen).
- **Registry SSoT:** `frontend/docs/registry.json` v0.13.0 → entrada `frames.R012.C001`.
- **Changelog operativo:** `frontend/docs/registry-changelog.md` § 2026-05-03.
- **Contracts spec:** `frontend/docs/FRONT_API_CONTRACTS.md`.
- **Schema IDs:** `frontend/docs/FRONTEND_ID_SCHEMA.md`.
- **JIRA naming:** `frontend/docs/JIRA_TASK_SPEC.md` §3 (regla 2026-05-02).
- **Sport icons:** `frontend/docs/SPORT_ICONS.md` (los iconos de deporte en SportProfileBar consumen `<ActivityIcon>`).
- **Theme tokens:** `frontend/docs/THEME_TOKEN_COMPLIANCE.md` (NUNCA hex literales en este editor).
- **Figma:** fileKey `YYxnM1ZL3VM9VXW3c0NPYj` · página `1 — App Principal` · frame R012.C001 (figma_node TBD).
