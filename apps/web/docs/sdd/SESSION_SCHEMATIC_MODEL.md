# Sesión esquemática · Modelo de datos + componentes frontend

**Versión:** v1.0 · 2026-05-03
**Alcance:** R012 (Sesiones) + R029.lane (Calendar card) + R018-R022 (Live tracking visualization)
**Fuentes vinculantes:** `Prompt_Entrenamiento_V4_Corregido.md` (notación SIKU) · `X. Sesión de Entrenamiento.docx` (manual técnico v5.0) · `chat_Descripcion_Sesiones.docx` (decisiones Marti) · `0X__1. Listado de Informacion.docx` (PRD §11)
**Prototipo HTML:** [`frontend/prototypes/R012_session_schematic_v1.html`](../prototypes/R012_session_schematic_v1.html)

---

## 1. Modelo de datos canónico

### 1.1 Capa relacional (PostgreSQL hot path)

```
sessions
├── session_id PK
├── user_id FK → users
├── kind smallint                  -- 1 = workout_plan (prescriptivo) | 2 = activity (telemetría)
├── sport_id FK → catalog_sports
├── sports_modality_id FK          -- ej. piscina_25m, ciclismo_carretera, trail
├── specific_modality_id FK        -- ej. resistencia_aerobica, sweet_spot, series
├── started_at timestamptz
├── title text
├── duration_total_s int
├── distance_total_m int
├── load_score numeric             -- TSS / TRIMP equivalente
├── dict_version smallint          -- snapshot de diccionarios al guardar
├── intensity_profile_id FK        -- perfil zonas FC/Power/Pace
├── equipment_profile_id FK        -- perfil materiales disponibles
├── status enum                    -- draft|planned|live|completed|partial|skipped|discarded
├── origin enum                    -- siku|coach|library|user|sync_garmin|sync_strava
├── plan_id FK?                    -- microciclo del que viene
├── coach_id FK?                   -- prescriptor
└── created_at, updated_at

session_summary_common (1:1)
├── calories_kcal, elevation_gain_m, avg_hr_bpm, max_hr_bpm, avg_speed_cms, …

session_summary_swim (1:1, opcional según deporte)
├── pool_length_m, strokes_count, swolf_avg, …

session_summary_bike, session_summary_run, … (mismo patrón)

session_payloads (1:1, JSONB write-once)
├── payload_id PK
└── payload jsonb                  -- ver §1.2

workout_drafts (cold path edición)
├── draft_id PK
├── user_id FK
├── raw_input text                 -- texto libre del coach
├── normalized_text text           -- post agente 1
├── ir_json jsonb                  -- post agente 2 (UI editable)
├── state enum                     -- draft|normalized|ir_ready|saved|abandoned
└── target_session_id FK?          -- al compilar
```

### 1.2 Capas del JSONB de session_payloads.payload

```
{
  "A_meta": {                        // Capa A: constantes
    "session_meta": { "session_id":..., "kind":1, "title":..., "sport":"swim" },
    "units": { "distance":"m", "duration":"s", "speed":"cms", "power":"w" },
    "dictionaries_snapshot": { "zones":[...], "materials":[...], "strokes":[...] }
  },
  "B_timelines": {                   // Capa B: segmentos {from_index,to_index,value}
    "intensity_profile": [...],
    "material_profile":  [...]
  },
  "C_dense": {                       // Capa C: arrays paralelos densos
    "plan":  [ {step_seq, type_state, parent_node_id, distance_m?, duration_s?, ...} ],
    "track": [ {t_ms, lat_e7?, lon_e7?, speed_cms?, hr_bpm?, power_w?, alt_dm?} ]
  }
}
```

**Invariantes (decisiones literales chat):**

- `step_seq` estrictamente creciente.
- `type_state ∈ {0=REST, 1=WORK, 2=RECOVERY}`.
- Exclusión mutua: cada step tiene **distance_m** XOR **duration_s** (no ambos).
- "12×50 + descanso 40s" se materializa como **2 filas** WORK + REST con mismo `rep_no`.
- `t_ms` monotónico. `null` puntual permitido. Si un sensor está ausente toda la sesión → omitir array completo.
- **`node_id` estable** dentro del draft → permite referenciar desde el chat: *"cámbiame este step"*.

### 1.3 IR (Intermediate Representation) — AST jerárquico para edición UI

```ts
type SessionIR = {
  session_id: string;
  meta: { sport: SportSlug; pool_length_m?: 25|50|100; ... };
  blocks: Block[];                   // 1..N bloques
}
type Block = {
  node_id: string;                   // node-blk1
  label: string;                     // "Calentamiento" | "Principal" | "Vuelta a la calma" | custom
  blockKind: 'warmup'|'main'|'cooldown'|'transition'|'custom';
  multiplier?: { count:number; rest:Duration };  // 2× | d./3'
  variation?: VariationLine;         // "Variación: [1º | Z2] / [2ª | Z3]"
  notes?: string[];
  children: (Set | Step)[];          // recursivo
}
type Set = {
  node_id: string;
  multiplier: { count:number; rest: Duration | Cycle };  // 3× | d./30'' o c./1'
  variation?: VariationLine;
  children: (Set | Step)[];
}
type Step = {
  node_id: string;
  type_state: 0|1|2;                 // REST | WORK | RECOVERY
  volume: Distance | Duration;        // 400m | 30''
  stroke?: Stroke;                    // "Crol" no se imprime si es simple
  exerciseType?: 'Tec'|'Suave'|'Prog'|'Sprint';
  zone?: Zone;                        // Z1..Z5 (alguna unidad puede tener target ritmo/power)
  material?: Material[];              // ["PB","Pal","Tub"]
  rest?: Duration | Cycle;            // d./30'' | c./1'
  pace?: PaceTarget;                  // "1:35/100" | "1:30-1:35"
  power?: PowerTarget;                // "245W" | "88-94% FTP"
  pattern?: CompoundPattern;          // (100m Crol/100m PB/300m Esp)
  notes?: string[];
}
```

---

## 2. Notación visual canónica (SIKU V4/V5)

### 2.1 Símbolos jerárquicos (Prompt V2/V5 vinculante)

| Nivel  | Símbolo | Indent | Color token         |
|--------|---------|--------|---------------------|
| Bloque | `•`     | 0      | `--navy`            |
| Serie  | `◦`     | 18px   | `--navy`            |
| Repet. | `▪`     | 36px   | `--teal`            |
| Ejerc. | `–`     | 54px   | `--ink-muted`       |
| Nota   | `›`     | 72px   | `--ink-faint` italic|

**Regla:** la jerarquía se expresa **sólo** mediante símbolos + indentación + multiplicadores. **PROHIBIDO** escribir literalmente "Bloque", "Serie", "Repetición".

### 2.2 Orden de campos (siempre el mismo, aunque falten intermedios)

```
[Multiplicador] [Volumen] | [Estilo] | [Tipo] | [Zona] | [Material] | [Descanso] | [Ritmo|Potencia]
```

Ejemplos:

```
8×100m | Esp | Tec | Z2 | Pal+Tub | d./30'' | Ritmo: 1:40/100
4×10' | Z4 | 88-94% FTP | d./5' Z1
500m | Z1
600m | (200m Crol/200m Esp/100m PB) | Z2
```

### 2.3 Defaults que NO se imprimen

- Estilo Crol simple (sin mezcla).
- Sin material.
- Piscina 25m.

### 2.4 Defaults que SÍ se imprimen

- Cualquier estilo en ejercicio compuesto con mezcla.
- Cualquier material.
- Zona (siempre, cuando aplica).

---

## 3. Pieza visual · 4 vistas

### 3.1 V1 · Card en calendario

| Atributo               | Mapping data                       | Notas visuales                         |
|------------------------|------------------------------------|----------------------------------------|
| Border-left color      | `sport_id` → SPORT_COLORS table    | 4px, redondeado izquierda              |
| Background             | `status` → STATUS_BG table         | tinte 8-15% para estados activos       |
| Badge esquina superior | `origin` → 4 letras + color marca  | SIKU navy · COACH teal · LIB ink · SYNC bike · USR faint |
| Título                 | `title`                            | font-semibold text-sm truncate         |
| Sub-línea              | resumen blocks o coach name        | text-xs text-ink-soft truncate         |
| Chip 1                 | hora `started_at`                  | font-mono                              |
| Chip 2                 | duración estimada                  | font-mono                              |
| Chip 3                 | volumen primario (m/km/min)        | font-mono                              |
| Chip zona              | zona dominante con punto color     | bg tint 15% + texto 700 zona           |
| Estados live           | barra progreso teal + dot pulsing  | porcentaje completado                  |
| Estado parcial         | título tachado + razón en text-z4  | "⚠ Parcial · 4/8 reps · Razón…"        |

**Densidad alta** (vista mensual): 2 líneas — título corto + 1 chip métrico clave.

### 3.2 V2 · Ficha completa atleta

Estructura:

1. **Header navy** (altura ~88px) — ID, fecha, ubicación, título principal, subtítulo (mesociclo + prescriptor), CTAs (Imprimir / Exportar Garmin / Iniciar).
2. **KPI band** (6 columnas) — Volumen · Duración · TSS · RPE · Calorías · #Bloques.
3. **Distribución por zona** — barra horizontal segmentada Z1-Z5 con %.
4. **Bloques expandidos** — header bloque (#01 + label + chip resumen) + lista jerárquica con símbolos.
5. **Footer** — origen, timestamp, info IR (n nodos), CTA "Comparar con ejecución".

Variante compacta: solo header + barra zona + KPI summary, expandible.

### 3.3 V3 · Timeline visual ejecución

Layout horizontal:

```
Y: Zonas Z1→Z5 (de abajo arriba)
X: Tiempo (0:00 → duration_total)
Banda 1: Plan AST (rectángulos sólidos opacidad 60%)
Banda 2: Real (línea SVG con gradiente sobre el plan)
Markers: Bloque dividers (líneas dashed verticales)
Labels bloque: bandas inferiores con nombre y duración
KPI band: 5 cards (tiempo · power · HR · TSS · cumplimiento)
Tabla steps: comparativa step-a-step plan vs real con Δ
```

### 3.4 V4 · Coach editor (Manual v5.0 §6.1 literal)

Layout:

```
┌─────────────────────────────────────────────────────────────────┐
│ Toolbar (selectores deporte + modalidad + perfiles + acciones)  │
├──────────────────────┬──────────────────────────────────────────┤
│                      │                                          │
│  Chat SIKU (440px)   │  Editor estructurado (flex-1)            │
│                      │                                          │
│  - Mensajes          │  - Bloques drag-and-drop                 │
│  - Indicador modo    │  - Steps con node_id visible             │
│  - Selección activa  │  - Hover actions (editar/borrar)         │
│  - Input + comandos  │  - Validaciones SIKU inline              │
│                      │                                          │
└──────────────────────┴──────────────────────────────────────────┘
```

**Sincronización chat ↔ editor:**

- Click en step del editor → `selected_node_id` enviado al chat.
- Chat muestra "Seleccionado: node-blk2-set1-rep3 · 4×50m | Z3 | c./1'".
- Comando del usuario "cámbiame este step" → SIKU opera sobre `selected_node_id`.

---

## 4. Especialización por deporte (multideporte agnóstico)

**Decisión Marti (Listado §3.2):** *"cada deporte va a tener su módulo específico [...] el front-end va a estar especializado completamente en ciclismo, [pero] si hace natación se va a tener en cuenta que un nadador puede hacer trabajo previo en seco"* — **módulos estancos combinables**, no UI unificada con campos vacíos.

| Deporte    | Métricas dominantes      | Volumen        | Notación específica        | Equipamiento típico              |
|------------|--------------------------|----------------|----------------------------|----------------------------------|
| Natación   | Pace /100m · SWOLF · FC  | metros         | Estilos Crol/Esp/Bra/Mar   | PB · Pal · Tab · Alet · Tub      |
| Ciclismo   | Watts · FTP% · Cadencia  | km · minutos   | %FTP · NP · IF             | Carretera · MTB · Indoor · Aero  |
| Carrera    | Pace · FC · Cadencia     | km · minutos   | Pace 5K/10K/HM · vVO2      | Pista · Trail · Asfalto          |
| Triatlón   | Compuesto                | mixto          | Brick                      | Variable según leg               |
| Fuerza     | Series×Reps · %1RM       | repeticiones   | Hipertrofia/Fuerza/Potencia| Gym · Band · BW                  |
| Yoga       | Tiempo · Sesión          | minutos        | Asanas                     | Mat                              |

**Componente visual:** wrapper genérico `<SessionCard>` que delega a `<SwimSessionContent>` / `<BikeSessionContent>` / `<RunSessionContent>` según `sport_id`. La cabecera + KPIs son comunes; el cuerpo de jerarquía y los chips métricos cambian.

---

## 5. Estados de la sesión — máquina

```
draft ──save──▶ planned ──schedule──▶ live ──finish──▶ completed
   │                │                   │              ▲
   │                ▼                   │              │
   └──────────▶ discarded               └──interrupt──▶ partial
                                                      │
                                          ┌───reset───┘
                                          ▼
                                       skipped
```

| Estado     | Color border        | Background tint     | Iconografía          |
|------------|---------------------|---------------------|----------------------|
| draft      | `--ink-faint`       | `--surface-sunk`    | edit-3               |
| planned    | sport color         | `--surface`         | calendar             |
| live       | sport color         | `--teal-tint`       | radio (pulse)        |
| completed  | `--z2`              | `--z2/10`           | check-circle         |
| partial    | `--z4`              | `--z4/10`           | alert-triangle       |
| skipped    | `--ink-faint`       | `--line/40`         | x-circle             |
| discarded  | `--line`            | `--line`            | trash (50% opacity)  |

---

## 6. Roadmap a producción Next.js

### 6.1 Componentes a crear (ordenados)

```
frontend/components/sessions/
├── SessionCard.tsx                  # V1 · 280×80 · default (densa)
├── SessionCardMini.tsx              # V1 · variante 2-líneas mensual
├── SessionFicha.tsx                 # V2 · ficha completa con jerarquía
│   ├── SessionFichaHeader.tsx
│   ├── SessionFichaKPIBand.tsx
│   ├── SessionZoneDistribution.tsx
│   ├── BlockSection.tsx
│   ├── StepLine.tsx                 # renderiza un Step con símbolo de su nivel
│   ├── SetGroup.tsx                 # renderiza Set con multiplicador y children
│   └── VariationLine.tsx
├── SessionTimeline.tsx              # V3 · plan vs real
│   ├── ZoneAxis.tsx
│   ├── PlanLayer.tsx
│   ├── RealLayer.tsx                # SVG path con telemetría
│   ├── BlockMarkers.tsx
│   └── StepsCompareTable.tsx
└── SessionEditor/                   # V4 · coach editor
    ├── EditorShell.tsx
    ├── EditorToolbar.tsx
    ├── SikuChatPanel.tsx
    ├── StructurePanel.tsx
    ├── BlockEditable.tsx
    ├── StepEditable.tsx             # con drag-handle, hover actions, ring selección
    ├── ValidationsAside.tsx
    └── useSelectedNode.tsx          # hook Zustand store {selected_node_id}
```

### 6.2 Stack y doctrina

- Tailwind 4 + cva variants (zone, sport, status, origin).
- Tokens en `frontend/lib/theme/tokens.ts` (extender los actuales con `--z1..z5` y sport colors).
- Zod schemas en `frontend/lib/api/contracts/sessions.contract.ts`:
  - `SessionMetadataSchema`, `SessionIRSchema`, `BlockSchema`, `StepSchema`.
- MSW mocks en `frontend/lib/api/mocks/sessions/`:
  - `swim-z2-3500m.json`, `bike-sweetspot-4x10.json`, `run-series-6x800.json`, `tri-brick-90-20.json`, `strength-tren-inf.json`.
- Estado UI: Zustand `useSessionEditorStore` con `{ ir, selectedNodeId, validations, isDirty }`.
- Persistencia draft: hook `useDraftAutosave` que sincroniza con `workout_drafts` cada 3s.

### 6.3 IDs canónicos (FRONTEND_ID_SCHEMA)

```
PAGE-R012.C001-sessions-hub-default
CMP-R012.C001-PLN-SessionCard
CMP-R012.C001-PLN-SessionFicha
CMP-R012.C001-PLN-SessionTimeline
CMP-R012.C001-PLN-SessionEditor
API-GET-sessions-:id
API-PUT-sessions-:id
API-POST-sessions-compile-ir
API-POST-drafts
API-PUT-drafts-:id
API-POST-drafts-:id-normalize    # llama agente 1
API-POST-drafts-:id-compile-ir   # llama agente 2
API-POST-sessions-from-draft     # llama agente 3 + valida + persiste
DTO-SessionRequest
DTO-SessionResponse
DTO-SessionIR
DTO-DraftRequest
DTO-DraftResponse
MOCK-sessions-swim-z2-success
MOCK-sessions-bike-sweetspot-success
FLW-R012.C001-create-session-from-chat
FLW-R012.C001-edit-step-from-chat
FLW-R012.C001-compare-plan-vs-execution
```

---

## 7. Validaciones SIKU en runtime UI

El editor debe ejecutar y mostrar inline:

1. **Coherencia material-estilo** (tabla 7.4 SIKU V4) — ej. PB con Mariposa = ✗.
2. **Equilibrio asimétrico** — ejercicio unilateral sin contrapartida.
3. **Volumen por zona razonable** (tabla 13.3 SIKU V4) — alertar si Z5 > 15% del total.
4. **Tiempo + material logístico** — alertar si tiempo no completa al menos 1 largo.
5. **Volumen vs patrón exacto** — si TOTALm no es múltiplo del patrón, modal pidiendo decisión.
6. **Compatibilidad piscina-distancia** — evitar 75m en piscina 50m sin confirmación.

Severidad:

- ✗ **Error (bloqueante)** — color Z5, impide compilar IR hasta resolver.
- ⚠ **Warning (no bloqueante)** — color Z3, requiere "Aceptar" o "Modificar".
- ℹ **Info** — color Z1, solo informativa.

---

## 8. Open questions

| ID         | Pregunta                                                                                  | Bloquea |
|------------|-------------------------------------------------------------------------------------------|---------|
| OQ-SES-001 | ¿Mostrar el `node_id` siempre o solo en modo coach editor? Atleta consume sin verlo.      | No      |
| OQ-SES-002 | Vista timeline: ¿incluir banda fisiológica adicional (FC + power simultáneos)?            | No      |
| OQ-SES-003 | ¿Qué estados rastrea Garmin/Strava al sincronizar? Mapping completed vs partial.          | Sí      |
| OQ-SES-004 | ¿Permitir editar la sesión post-completed? (corregir RPE, comentarios). Probable sí.      | No      |
| OQ-SES-005 | Para fuerza: ¿la jerarquía SIKU aplica idéntica o necesita variante (series×reps×kg)?     | Sí      |
| OQ-SES-006 | Comparativa plan vs real: ¿alineación temporal por step nominal o por step ejecutado?     | Sí      |
| OQ-SES-007 | Modo "creación SIKU completa" vs "conversión literal": ¿toggle visible al coach o auto?   | No      |

---

## 9. Referencias internas

- Notación SIKU completa: `Prompt_Entrenamiento_V4_Corregido.md`
- Capas A/B/C JSONB: `X. Sesión de Entrenamiento.docx` §3-§5
- Pipeline 3 agentes IA: `X. Sesión de Entrenamiento.docx` §8
- Decisiones Marti: `chat_Descripcion_Sesiones.docx` líneas 1287, 1372, 1760
- PRD §11 input/output: `0X__1. Listado de Informacion.docx`
- Tokens marca: `frontend/docs/BRAND_SYSTEM.md`
- IDs frontend: `frontend/docs/FRONTEND_ID_SCHEMA.md`
- API contracts: `frontend/docs/FRONT_API_CONTRACTS.md`
