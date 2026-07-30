# Sport Icons · sistema de iconos custom para actividades

Documento canónico del sistema de iconos multicolor de TrainingView. Cubre arquitectura, pipeline de generación, registries de dispatch, consumidores y procedimientos para añadir/reemplazar iconos.

---

## 1. Modelo conceptual

Existen **dos tipos de iconos** en la app y NO deben confundirse:

| Tipo | Ejemplos | Ubicación | Color |
|---|---|---|---|
| **Lucide line icons** | `Footprints`, `Bike`, `Apple`, `Triangle` | `lucide-react` (dependency) | Hereda `currentColor` del padre — usa el sport-color del usuario |
| **Custom flat-sticker icons** | `trail.svg`, `running.svg`, `cycling.svg`, `mtb.svg`, `swim-pool.svg`, `kayak.svg`, `strength.svg`, `triathlon.svg`, `supplementation.svg`, `alimentacion.svg` | `frontend/public/sport-icons/*.svg` | **Paleta interna FIJA** — NO se tiñe con tokens del usuario |

> **Regla canónica:** los iconos custom representan visualmente la actividad (ej. zapatilla naranja+negra para trail). Tienen identidad cromática propia. El **color de deporte** (`colorHex` del catálogo, editable desde el back-office) se usa en bordes/badges/fondos del wrapper, NUNCA dentro del icono.

---

## 2. Pipeline canónico de generación

Para crear/reemplazar un icono custom, seguir EXACTAMENTE estos 5 pasos:

### Paso 1 — Generar PNG en ChatGPT

Prompt-master para coherencia visual cross-set:

> *"Flat illustration of [SPORT-OBJECT], side view, sticker style, bold black outline, 2-3 solid color blocks, no gradient, no shadow, transparent background, no canvas, isolated subject, square 1024×1024 composition, illustrator quality"*

Sustituir `[SPORT-OBJECT]` por el sujeto representativo (ej. *"trail running shoe with aggressive lugged sole"*, *"road racing bicycle side view"*).

### Paso 2 — Vectorizar PNG → SVG

Subir el PNG a [Vectorizer.io](https://vectorizer.io) en modo **"Logo / Flat artwork"**. Configurar:
- Max colors: 4-5
- Process white as transparent: **ON** (si fondo no es transparente desde origen)

Descargar SVG.

### Paso 3 — Flatten cromático

El vectorizer genera 20-40 colores cercanos por anti-aliasing. Hay que reducirlos a **3-5 buckets canónicos planos** mediante script Python:

```python
import re
SRC = "frontend/public/sport-icons/<slug>.svg"
DARK = "#1F2326"; HERO = "#F06D18"; GREY = "#AEAFB1"; LIGHT = "#FAF0E6"
mapping = {
    # Lista de sustituciones: { "<color-original>": <bucket-canónico> }
    "#1F2226": DARK, "#1F2326": DARK, "#202327": DARK,
    "#A55825": HERO, "#D0631C": HERO, "#F06D18": HERO,
    # ... etc
}
with open(SRC, encoding="utf-8") as f: s = f.read()
def sub(m): return mapping.get(m.group(0).upper(), m.group(0))
s = re.sub(r'#[0-9A-Fa-f]{6}', sub, s)
with open(SRC, "w", encoding="utf-8") as f: f.write(s)
```

Verificar: `grep -oh '#[0-9A-Fa-f]\{6\}' file.svg | sort -u` debe devolver ≤ 5 colores.

### Paso 4 — Drop en `public/sport-icons/`

Naming canónico: `<icon-id>.svg` donde `<icon-id>` es:
- `SportSlug` del catálogo onboarding (`running`, `trail`, `cycling`...) si el icono representa un deporte canónico
- Identificador de modalidad (`mtb`, `swim-pool`, `swim-open`, `gravel`, `indoor`...) si es una sub-modalidad sin SportSlug propio

### Paso 5 — Registrar en `custom-icon-assets.ts`

Editar `frontend/lib/sport-icons/custom-icon-assets.ts`:

```ts
export const CUSTOM_ICONS: Record<string, string> = {
  // ... iconos existentes
  '<icon-id>': '/sport-icons/<icon-id>.svg',  // ← AÑADIR
};

export const ACTIVITY_TO_CUSTOM_ICON: Record<string, string> = {
  // ... mappings existentes
  '<activity-id>': '<icon-id>',  // ← AÑADIR (clave: el id de la actividad en activities-catalog.ts)
};
```

> ⚠️ **NUNCA usar `mapsTo` para el dispatch.** Varias actividades comparten `mapsTo` (ej. `sp-mtb` y `sp-cycling` ambas mapean a `cycling`) pero cada una tiene icono distinto. El dispatch DEBE ser por `activity.id`, no por sport family.

---

## 3. Arquitectura del sistema

```
┌─────────────────────────────────────────────────────────────────┐
│  REGISTRIES (lib/sport-icons/custom-icon-assets.ts)              │
├─────────────────────────────────────────────────────────────────┤
│  CUSTOM_ICONS:           icon-id → /sport-icons/<id>.svg       │
│  ACTIVITY_TO_CUSTOM_ICON: activity.id → icon-id                 │
│  SPORT_CUSTOM_ICONS:      alias tipado para SportSlug only      │
└─────────────────────────────────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┬────────────────────┐
        ▼                ▼                ▼                    ▼
┌──────────────┐  ┌──────────────┐  ┌─────────────┐   ┌────────────────┐
│  SportIcon   │  │ ActivityIcon │  │   Calendar  │   │   Onboarding   │
│ (chip onbo)  │  │  (catalog +  │  │  ActivityMeta│  │   (sport-chip) │
│ SportSlug-   │  │  calendar)   │  │ customSport-│   │                │
│ typed        │  │ string-typed │  │ Icon: Sport │   │                │
└──────────────┘  └──────────────┘  │     Slug    │   └────────────────┘
                                    └─────────────┘
```

### Componentes

| Component | Path | Acepta | Uso |
|---|---|---|---|
| `<SportIcon>` | `components/ui/sport-icon.tsx` | `sport: SportSlug` | Chip de onboarding (slot fijo cuadrado) |
| `<ActivityIcon>` | `components/ui/sport-icon.tsx` | `customSportIcon?: string` (cualquier icon-id) + `icon: LucideIcon` (fallback) | Activity catalog + 6 sites del calendario |

### Props clave

```tsx
<ActivityIcon
  icon={meta.icon}                    // Lucide fallback (siempre presente)
  customSportIcon={meta.customSportIcon}  // override custom; si no hay, renderiza lucide
  size={16}                            // px (default 16)
  fill={false}                         // si true: w-full max-h-9 object-contain (slot fijo)
  strokeWidth={2}                      // solo lucide
  className=""
  style={{}}
/>
```

---

## 4. Registry de actividades (snapshot 2026-05-02)

| Activity ID | Label | Icon ID | Asset |
|---|---|---|---|
| `sp-running` | Carrera | `running` | `/sport-icons/running.svg` |
| `sp-trail` | Trail running | `trail` | `/sport-icons/trail.svg` |
| `sp-cycling` | Ciclismo ruta | `cycling` | `/sport-icons/cycling.svg` |
| `sp-mtb` | MTB | `mtb` | `/sport-icons/mtb.svg` |
| `sp-swim-pool` | Natación piscina | `swim-pool` | `/sport-icons/swim-pool.svg` |
| `sp-kayak` | Kayak / Piragüismo | `kayak` | `/sport-icons/kayak.svg` |
| `sp-triathlon` | Triatlón | `triathlon` | `/sport-icons/triathlon.svg` |
| `hf-strength` | Fuerza / Gym | `strength` | `/sport-icons/strength.svg` |
| `nu-session` | Suplementación | `supplementation` | `/sport-icons/supplementation.svg` |
| `nu-plan` | Alimentación | `alimentacion` | `/sport-icons/alimentacion.svg` |

Para regenerar este snapshot: `node -e "console.log(require('./frontend/lib/sport-icons/custom-icon-assets').ACTIVITY_TO_CUSTOM_ICON)"`.

---

## 5. Sincronización con el calendario (ActivityType)

El calendar opera sobre `ActivityType` (enum más reducido que `SportSlug`/activity.id). Para que un icono custom aparezca en sesiones del calendario hay que:

1. **Si la sesión tiene un `ActivityType` propio** (ej. `'trail'`, `'cycling-road'`):
   - Añadir entrada en `META` de `lib/data/calendar-utils.ts`:
     ```ts
     'trail': {
       type: 'trail',
       label: 'Trail running',
       short: 'Trail',
       icon: Footprints,                  // lucide fallback
       customSportIcon: 'trail',          // ← override custom asset
       color: sportColor(sport), // colorHex del catálogo
       surface: '...',
       bullet: '...',
     },
     ```
   - Añadir el ActivityType al union en `lib/data/calendar-types.ts`
   - Añadir el ActivityType al array `ALL_ACTIVITY_TYPES`
   - Añadir el ActivityType al switch `getLane` en `views.tsx`
   - Añadir el ActivityType al switch `laneOfType` en `new-session-modal.tsx`

2. **Si la sesión usa un ActivityType genérico** (ej. todas las cycling = `'cycling'`):
   - NO añadir `customSportIcon` a META para evitar contagio (el icono se aplicaría a TODAS las sesiones del tipo, incluidas modalidades distintas).
   - El icono solo se mostrará en el activity catalog vía `ACTIVITY_TO_CUSTOM_ICON`.

> **Patrón aplicado:** `cycling-road` y `trail` son subtipos del calendario (pattern "subtype of generic"). `swim-pool` y `mtb` por ahora SOLO viven en el activity catalog porque sus tipos calendar (`swimming` y `cycling`) son genéricos y dispararían contagio.

---

## 6. Consumidores actuales

Lugares de la app donde se renderiza un sport-icon custom:

| Site | Componente | Vía | Ruta |
|---|---|---|---|
| Onboarding chip deportes | `<SportChip>` | `<SportIcon sport={slug} fill />` | `/onboarding/deportes` |
| Onboarding step nivel | `<StepNivel>` (manual mode) | `<SportIcon sport={slug} style={{color: cssVar}} />` | `/onboarding/nivel` |
| Activity catalog | `<ActivityCard>` | `<ActivityIcon customSportIcon={getActivityCustomIcon(id)} fill />` | `/planning/actividades` |
| Session editor sport-profile-bar | `<SportIcon>` (local) → `<ActivityIcon>` | `<ActivityIcon icon={fallback} customSportIcon={id} />` | session editor (R012) |
| Calendar session card | `<SessionCard>` | `<ActivityIcon icon={meta.icon} customSportIcon={meta.customSportIcon} fill />` | `/planning/calendario` |
| Calendar session detail panel | `<SessionDetailPanel>` | `<ActivityIcon ...>` | drawer modal |
| Calendar new-session modal (form step) | `NewSessionModal` | `<ActivityIcon ...>` | modal |
| Calendar list view | `<ListView>` | `<ActivityIcon ...>` | vista lista |
| Calendar toolbar filters | `<CalendarToolbar>` | `<ActivityIcon ...>` (×2: popover + chips activos) | header |
| Calendar metrics panel (progress) | `<MetricsPanel>` | `<ActivityIcon ...>` | bottom panel |

> **Auditoría rápida:** `grep -rn "ActivityIcon" frontend/components/` debería devolver el listado completo. Si añades un nuevo site, documéntalo aquí.

---

## 7. Cómo añadir un nuevo icono · checklist

```
[ ] 1. Generar PNG con prompt-master de §2.1
[ ] 2. Vectorizar en Vectorizer.io con max 4-5 colores y fondo transparente
[ ] 3. Aplicar script flatten Python (§2.3) hasta tener ≤5 colores planos
[ ] 4. Verificar:  grep -oh '#[0-9A-Fa-f]\{6\}' file.svg | sort -u
[ ] 5. Drop en frontend/public/sport-icons/<icon-id>.svg
[ ] 6. Añadir entrada en CUSTOM_ICONS (custom-icon-assets.ts)
[ ] 7. Añadir entrada en ACTIVITY_TO_CUSTOM_ICON (custom-icon-assets.ts)
[ ] 8. (Si aplica) Añadir customSportIcon a META en calendar-utils.ts
[ ] 9. (Si aplica) Añadir ActivityType nuevo + cases en switches (calendar-types, getLane, laneOfType)
[ ] 10. Actualizar tabla snapshot de §4 de este documento
[ ] 11. Verificar en navegador: /planning/actividades + /planning/calendario + /onboarding/deportes
```

---

## 8. Cómo reemplazar un icono existente

Caso simple: cambiar `trail.svg` por una versión nueva.

```
[ ] 1. Sustituir el archivo en frontend/public/sport-icons/<icon-id>.svg
[ ] 2. (Opcional) Re-flatten si llega con más de 5 colores
[ ] 3. Hard reload del navegador (Cmd+Shift+R) para evitar cache del SVG
[ ] 4. Verificar render en los 7+ consumidores listados en §6
```

> **No hace falta tocar registry ni meta** — el archivo se sirve por el dev server y todos los `<img src="/sport-icons/<id>.svg">` lo recogen automáticamente.

---

## 9. Calidad mínima esperable de un icono

| Criterio | Target | Métrica |
|---|---|---|
| Peso | ≤ 50 KB | `du -h <file>` |
| Colores únicos | ≤ 5 | `grep -oh '#[0-9A-Fa-f]\{6\}' \| sort -u \| wc -l` |
| Aspect ratio | preferiblemente 1:1 a 2:1 | viewBox |
| Fondo | transparente | inspeccionar manualmente |
| Estilo | flat-sticker (sin gradientes, sin sombras blur) | inspección visual |
| Legibilidad | reconocible a 16px y a 256px | render en `icon-<id>.html` (visor) |

---

## 10. Por qué este sistema y no otra alternativa

| Alternativa descartada | Por qué |
|---|---|
| Iconos monocromos `currentColor` (lucide style) | Pierde la identidad ilustradora · todos los deportes se ven iguales en silhouette |
| Iconos teñidos por sport-color del usuario | El usuario podría poner naranja a "swimming" y se rompería el lenguaje visual |
| Tipografía con icon-font | Glyphs no soportan multicolor cross-browser |
| Componentes React inline (`<TrailIcon>`) | Necesita 1 archivo TSX por icono · refresh requiere recompilación |
| **`<img src="/sport-icons/<id>.svg">` con registry centralizado** ← **elegido** | 1 archivo SVG por icono · hot-reload sin compilación · cacheable por CDN · paleta editable abriendo el SVG |

---

## 11. Troubleshooting

| Problema | Causa probable | Fix |
|---|---|---|
| Icono no aparece, se ve el lucide fallback | Falta entrada en `CUSTOM_ICONS` o `ACTIVITY_TO_CUSTOM_ICON` | Añadir según §2.5 |
| Icono pesa 300+ KB | Es un PNG embebido en SVG (raster con wrapper) | Re-vectorizar en Vectorizer.io con modo Logo |
| Icono pixela al subir tamaño | Misma causa anterior | Igual |
| El mismo icono aparece en actividades distintas | Dispatch incorrecto vía `mapsTo` o `META[type]` que contagia subtipos | Cambiar a dispatch por `activity.id` (§2.5) o crear ActivityType nuevo (§5) |
| Aspect ratio extraño en chip cuadrado | Prop `fill` no aplicado en consumer | Añadir `fill` al `<ActivityIcon>` o `<SportIcon>` |
| Halo blanco en fondo navy/dark | Fondo blanco horneado en SVG | Re-generar con `transparent background` en prompt + `Process white as transparent` ON en Vectorizer |

---

## 12. Referencias cruzadas

- [`lib/sport-icons/custom-icon-assets.ts`](../lib/sport-icons/custom-icon-assets.ts) — registries
- [`components/ui/sport-icon.tsx`](../components/ui/sport-icon.tsx) — componentes `<SportIcon>` + `<ActivityIcon>`
- [`lib/data/calendar-utils.ts`](../lib/data/calendar-utils.ts) — `ActivityMeta.customSportIcon` + META
- [`lib/data/calendar-types.ts`](../lib/data/calendar-types.ts) — `ActivityType` enum
- [`lib/data/activities-catalog.ts`](../lib/data/activities-catalog.ts) — catálogo `CatalogActivity[]` con `id`/`mapsTo`
- [`frontend/public/sport-icons/`](../public/sport-icons/) — assets SVG
- `shared/sports-catalog` — `sportColor()` / `NEUTRAL_SPORT_COLOR` (NO afectan al icono custom)
