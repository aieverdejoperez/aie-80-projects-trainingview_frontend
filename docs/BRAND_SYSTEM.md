# TrainingView — Brand System & Style Variants

**Status:** living document. Generado por `/ui-ux-pro-max`, pulido por `/impeccable`.
**Versión:** 1.1.0 — 19 variantes (signature default · 18 alternativas) · 2026-04-24
**Selección activa:** ✅ `signature` (variante 19, extraída de Figma + refinada).

> **Principio rector:** este archivo es el contexto canónico de marca. Cualquier trabajo visual lo aplica automáticamente — no se reexplica, no se reinventa. Cuando el user elige una variante (o combina elementos), queda fijada en §3 y se aplica en todo el frontend.

---

## 1. Identidad visual base

**Inputs heredados de CLAUDE.md §5 — invariantes que TODA variante respeta:**

- Brand navy `#1e3575` (CTA primary) · accent teal `#0D9488` (wordmark "View") · brand deep `#0F1E4D` · brand light `#2B4A9F`.
- Sport tags: swimming `#0ea5e9` · running `#ef4444` · cycling `#f59e0b` · strength `#8b5cf6` · trail `#7c3aed` · yoga `#ec4899` · triatlón `#06b6d4` · escalada `#14b8a6`.
- **Activity catalog color distribution (R011.C002):** las 70 actividades del catálogo `/planning/actividades` reciben un color único vía `ACTIVITY_COLOR_BY_ID` (Map module-level en OKLCH) usando golden-ratio hue distribution (137.508°) + rotación L/C. Garantiza distinción visual cross-tema para densidad informacional sin colisiones; los 8 sport tags listados arriba se mantienen como invariantes para los deportes core, el resto de actividades (salud / pro / recovery / nutrición) se autoasignan en el rango golden-ratio.
- Tipografía core: Inter (display + body fallback) + JetBrains Mono (monospace para datos/IDs).
- Grid 4px · WCAG 2.1 AA (4.5:1 texto, 3:1 UI, 44px táctil).
- Logo `CMP-LOGO-TRAININGVIEW` (Mark/Horizontal/Stacked) · iconos `CMP-ICON` SVG inline.

**Recomendación base del catálogo `/ui-ux-pro-max` (sports SaaS dashboard):**
- Style category: *Vibrant & Block-based* (energético) ó *Data-Dense Dashboard* (analítico) según el módulo.
- Typography pairing recomendado: **Barlow Condensed + Barlow** (mood: sports, fitness, athletic, energetic, action, condensed).
- Effects: gaps generosos 48px+ · animaciones 200-300ms · large type 32px+ · scroll-snap.

---

## 2. 18 variantes de estilo a escoger

Cada variante = paleta + tipografía + densidad + radius + personalidad + ejemplo CTA. Diseñadas específicamente para TrainingView combinando recomendaciones del catálogo `/ui-ux-pro-max` con la identidad core.

> **Cómo leer:** el HEX primario sustituye o convive con `#1e3575` según la variante. La accent sustituye al teal `#0D9488` excepto en variantes "Heritage" que respetan el navy/teal originales.

---

### 🏃 ATHLETIC (4 variantes)

#### `athletic-track` — Pista
- **Paleta:** Navy `#1e3575` · Red Track `#DC2626` · Accent gold `#F59E0B` · Surface `#FAFAFA`
- **Tipografía:** Barlow Condensed (display 800, uppercase, tracking -0.04em) + Barlow (body 500)
- **Densidad / radius:** alta · 6px · sombras duras
- **Personalidad:** intensidad, umbral, velocidad. Headlines en mayúsculas, números grandes en JetBrains Mono.
- **Hero CTA:** `Empezar entrenamiento` (rojo block, hover-darken)
- **Best for:** R012 Sesiones · R016 Performance · R020 Test/Training.

#### `athletic-stadium` — Estadio
- **Paleta:** Navy `#1e3575` · Stadium green `#10B981` · Cyan `#06B6D4` · Surface `#F5F5F5`
- **Tipografía:** Inter Tight (display 700) + Inter (body 500)
- **Densidad / radius:** media · 8px · sombras medias
- **Personalidad:** energía deportiva controlada, equipo, competición.
- **Hero CTA:** `Únete al club` (gradient navy→green)
- **Best for:** R009 Feed Social · R023 Grupos · R026 Eventos.

#### `athletic-vibrant` — Vibrante
- **Paleta:** Multi-deporte rotativa (running red / cycling orange / swim cyan) sobre navy base
- **Tipografía:** Barlow Condensed (display) + Barlow (body)
- **Densidad / radius:** alta · 8px · gaps 48px+ · scroll-snap obligatorio
- **Personalidad:** block-based, energético, multideporte simultáneo.
- **Hero CTA:** `Tu deporte, tu nivel` (color cambia según deporte activo)
- **Best for:** R001 Landing · R024 Retos · R028 Perfil Social.

#### `athletic-condensed` — Condensado
- **Paleta:** Black `#0A0A0A` · Navy `#1e3575` · Accent neon green `#39FF14`
- **Tipografía:** Barlow Condensed (todo el display, peso 900) + Inter (body 400)
- **Densidad / radius:** muy alta · 4px · contraste extremo
- **Personalidad:** elite training, performance crudo, números frente a todo.
- **Hero CTA:** `ENTRENAR AHORA` (block negro, ASCII underline)
- **Best for:** R016 Performance pro · R020 Test laboratorio.

---

### 📊 DATA-CENTRIC (4 variantes)

#### `data-executive` — Ejecutivo
- **Paleta:** Navy `#1e3575` · Slate `#475569` · Trust blue `#003366` · Surface `#FFFFFF`
- **Tipografía:** Inter (display 600) + Inter (body 400) + JetBrains Mono (números)
- **Densidad / radius:** media · 8px · sombras suaves · KPI animations count-up
- **Personalidad:** decisión, autoridad, summary view, trend indicators.
- **Hero CTA:** `Ver mi resumen` (navy plano, sin gradient)
- **Best for:** R007 Dashboard · R029 Negocio · R034 Reportes.

#### `data-dense` — Dense Dashboard
- **Paleta:** Navy `#1e3575` · Neutral `#F5F5F5` · Data colors (azul/verde/rojo) · Text `#171717`
- **Densidad / radius:** muy alta · 4px · padding mínimo · grid layout máxima visibilidad
- **Tipografía:** Inter (todo) + JetBrains Mono (data)
- **Personalidad:** maximum data visibility, hover tooltips, filter chips.
- **Hero CTA:** `Filtrar` (compact, secondary)
- **Best for:** R030 Clientes table · R032 Facturación · R039 Pagos.

#### `data-realtime` — Real-Time
- **Paleta:** Navy + alert system (red `#FF0000` / orange `#FFA500` / green `#22C55E` / blue updating)
- **Tipografía:** Inter Tight + JetBrains Mono · animations pulse/blink
- **Densidad / radius:** media · 8px · streaming charts · status dots
- **Personalidad:** live monitoring, status indicators, smooth data stream.
- **Hero CTA:** `En vivo` con dot pulsante
- **Best for:** R022 Streaming · R053 NotifCenter · monitoring dashboards.

#### `data-heatmap` — Heat Map
- **Paleta:** Cool→hot gradient (`#0080FF` → white → `#FF0000`) sobre navy base
- **Tipografía:** Inter + JetBrains Mono
- **Densidad / radius:** media · 6px · color-coded grid · gradient transitions
- **Personalidad:** intensity matrices, correlation analysis, behavior heatmaps.
- **Hero CTA:** `Ver mapa de calor` (gradient button)
- **Best for:** R016 Performance ACWR · adherencia mensual · trail elevation.

---

### 🌿 NATURE / WELLNESS (3 variantes)

#### `nature-trail` — Sendero
- **Paleta:** Forest `#228B22` · Earth `#8B4513` · Sky `#87CEEB` · Beige `#F5F5DC`
- **Tipografía:** Fraunces (display 500) + Nunito Sans (body 400)
- **Densidad / radius:** baja · 18px · organic curves · flowing SVG shapes
- **Personalidad:** outdoor, trail, naturaleza, sustainability.
- **Hero CTA:** `Sal a la ruta` (button con curva orgánica)
- **Best for:** R025 Rutas · trail-running · cycling outdoor.

#### `nature-zen` — Zen
- **Paleta:** Soft pastels (Soft Blue `#C8E0F4` · Soft Pink `#F5E0E8` · Soft Grey `#E8E8E8`) + navy text
- **Tipografía:** DM Serif Display + DM Sans
- **Densidad / radius:** baja · 16px · neumorphism soft (multi-shadow)
- **Personalidad:** wellness, meditación, recovery, low-stress.
- **Hero CTA:** `Descansa hoy` (soft press button)
- **Best for:** R062 Recovery · health pro · yoga · sleep tracking.

#### `nature-organic` — Orgánico Biophilic
- **Paleta:** Forest green `#15803D` · Earth `#92400E` · cream `#FEF3C7`
- **Tipografía:** Fraunces (display) + Manrope (body) — variable fonts
- **Densidad / radius:** baja · 24px · breathing animations · cellular shapes
- **Personalidad:** nature-inspired, biomimetic, life-like, generative.
- **Hero CTA:** `Florece tu hábito` (button con micro-blob animation)
- **Best for:** Onboarding atleta · habit tracking · gamificación.

---

### 💎 PREMIUM / EDITORIAL (3 variantes)

#### `premium-eclipse` — Eclipse
- **Paleta:** Black `#0A0A0A` · Gold `#EAB308` · Champagne `#FDE68A` · Pearl `#FAFAF9`
- **Tipografía:** Cormorant Garamond (display) + Inter (body) — high contrast
- **Densidad / radius:** baja · 8px · gold accents discretos
- **Personalidad:** logro, medallas, premium, achievement.
- **Hero CTA:** `Reclama tu medalla` (negro con borde gold)
- **Best for:** R024 Retos completados · gamificación gold tier · Pro plans.

#### `premium-editorial` — Editorial
- **Paleta:** Black `#000` · White `#FFF` · Single navy accent `#1e3575`
- **Tipografía:** Playfair Display (display 700) + Inter (body 400)
- **Densidad / radius:** muy baja · 0-4px · oversized typography · massive whitespace
- **Personalidad:** exaggerated minimalism, editorial fashion, statement.
- **Hero CTA:** `→ Empieza` (link-style sin botón, line under)
- **Best for:** R001 Landing premium · R028 Perfil pro showcase.

#### `premium-trust` — Trust & Authority
- **Paleta:** Navy deep `#0F1E4D` · Trust blue `#003366` · Gold `#A16207` · Silver `#9CA3AF`
- **Tipografía:** IBM Plex Sans (display + body) + IBM Plex Mono
- **Densidad / radius:** media · 8px · badges, certificados, métricas con pulse
- **Personalidad:** healthcare, financial trust, certificación, KYC.
- **Hero CTA:** `Verifica tu cuenta` (badge gold + lock icon)
- **Best for:** R005 Coach KYC · R006 KYB org · R001.C002 Pricing enterprise.

---

### 🌙 NOCTURNAL / TECH (2 variantes)

#### `nocturnal-oled` — OLED Dark
- **Paleta:** Deep Black `#000` · Dark Grey `#121212` · Midnight Blue `#0A0E27` · Accent navy `#2B4A9F`
- **Tipografía:** Inter (display + body) + JetBrains Mono
- **Densidad / radius:** media · 12px · minimal glow text-shadow · low white emission
- **Personalidad:** night-mode, low-light, OLED-friendly, eye-strain prevention.
- **Hero CTA:** `Continúa donde lo dejaste` (subtle navy glow)
- **Best for:** Modo nocturno transversal · running nocturno · sleep tracking.

#### `nocturnal-cyberpunk` — Cyberpunk Tech
- **Paleta:** Dark `#0D0D0D` · Cyan `#00FFFF` · Magenta `#FF00FF` · Matrix Green `#00FF00`
- **Tipografía:** JetBrains Mono (display, terminal-style) + Inter (body)
- **Densidad / radius:** alta · 4px · neon glow · scanlines · glitch animations
- **Personalidad:** sci-fi, terminal HUD, tech noir, gaming.
- **Hero CTA:** `[ INICIAR ]` (terminal-style con glitch hover)
- **Best for:** SIKU AI playground · esports · gaming integrations · advanced analytics.

---

### ⭐ SIGNATURE (variante 19 — extraída del Figma actual y refinada · DEFAULT)

#### `signature` — TrainingView Signature
- **Origen:** extraída de `R002.C001 Login-Default-Empty` (Figma node `8263:2`) y `R001.C001 Home/Default` (`8454:6`). Refinada con reglas `/ui-ux-pro-max` + auditada con `/impeccable`.
- **Paleta (canónica + OKLCH refinada):**
  - Primary: `#1e3575` ≈ `oklch(31% 0.12 265)` (navy deep, CTA)
  - Primary deep: `#0F1E4D` ≈ `oklch(20% 0.10 265)` (hero gradient end)
  - Primary light: `#2B4A9F` ≈ `oklch(40% 0.13 265)` (hover)
  - Primary soft: `oklch(96% 0.02 265)` (≈ `#EEF2FF` background CTA-soft)
  - Accent teal: `#0D9488` ≈ `oklch(56% 0.12 185)` (wordmark "View", success badges, halo hero)
  - Surface: `oklch(99% 0.005 265)` ≈ `#FAFAFC` (tinted blanco hacia navy, NO `#FFF` puro)
  - Surface muted: `oklch(97% 0.008 265)` ≈ `#F5F6FA`
  - Border: `oklch(92% 0.005 265)` ≈ `#E8EAF0`
  - Text strong: `oklch(15% 0.02 265)` ≈ `#171A2E` (NO `#000` puro)
  - Text body: `oklch(35% 0.015 265)` ≈ `#52566B`
  - Text muted: `oklch(55% 0.010 265)` ≈ `#82869A`
  - Sport tints (invariante): swimming `#0ea5e9` · running `#ef4444` · cycling `#f59e0b` · strength `#8b5cf6`
- **Tipografía:**
  - Display: **Inter Tight** (weight 700 Bold, tracking `-0.02em`) — NO serif. Headline "Entrena. Analiza. Conecta." está en Inter Bold/Tight, no Instrument Serif.
  - Body: **Inter** (weight 400, tracking 0)
  - Eyebrow / labels: **Inter** (weight 600, uppercase, tracking `0.14em`, size 11px)
  - Mono: **JetBrains Mono** (datos numéricos, IDs, codes)
- **Densidad / radius / sombras:**
  - Radius: `12px` (lg) / `8px` (md) / `6px` (sm) / `999px` (full)
  - Density media-alta: padding cards 24px · gap content 32px · gap sections 80-96px
  - Shadows multi-layer suaves: `0 1px 2px oklch(20% 0.05 265 / 0.04)` + `0 4px 12px oklch(20% 0.05 265 / 0.06)`
- **Personalidad:** profesional sereno, claridad navy + acento teal puntual, autoridad sin frío. Display Inter Bold transmite *modern athletic SaaS* sin caer en sports-cliché ni en serif editorial.
- **Color strategy:** **Restrained** (default product). Surface neutral + accent teal ≤10%. En hero auth/landing: **Committed** brand (navy 30-60% del hero left).
- **Theme rationale:** atleta o coach abriendo TrainingView de lunes a viernes en monitor a luz natural-tarde, contexto profesional sostenido. → **Light mode default**. Dark variant (`signature-night`) reservada para R022 Streaming + nocturnal.
- **Hero CTA:** `Iniciar sesión` button navy plano `bg-#1e3575 text-white radius-12 px-5 py-3 hover:bg-#0F1E4D` con shadow `0 4px 12px oklch(31% 0.12 265 / 0.25)`.
- **Best for:** Default global. Aplica a Landing R001.C001, Auth R002.C001-C103, Dashboard R007, todos los módulos protegidos por defecto. Otras variantes solo se activan en módulos puntuales (ver multi-variante §5).

**Mejoras `/impeccable` aplicadas:**
- Migración Hex → OKLCH (Tailwind 4 nativo).
- Removidos `#000`/`#FFF` puros (tintados navy `#171A2E` / `#FAFAFC`).
- Hierarchy ratio display→body verificado ≥1.25 (44px / 17px = 2.59 ✅).
- Cero side-stripes, cero gradient-text, cero hero-metric template.
- Card patterns variados (no grids idénticos en Landing — ya implementado en hero+features+sports+audiences+testimonials).
- Em-dashes ausentes.

---

### ⚡ MINIMAL / GLASS (2 variantes)

#### `minimal-summit` — Summit (default actual)
- **Paleta:** Navy `#1e3575` · Teal `#0D9488` · Surface `#F5F5F5` · Text `#171717`
- **Tipografía:** Instrument Serif (display 400) + Inter (body 400)
- **Densidad / radius:** media · 12px · sombras suaves · ample whitespace
- **Personalidad:** alpine cumbre, autoridad serena, default profesional.
- **Hero CTA:** `Empezar` (navy plano)
- **Best for:** Cualquier vista. Variante actual del frontend.

#### `liquid-glass` — Liquid Glass Premium
- **Paleta:** Iridescent gradient (rainbow translucent) + navy base + frosted glass overlays
- **Tipografía:** Manrope (display + body) — variable
- **Densidad / radius:** baja · 16px · backdrop-blur 24px · morphing 400-600ms
- **Personalidad:** flowing, fluid, chromatic aberration, premium SaaS.
- **Hero CTA:** `Empezar prueba gratis` (glass button con halo)
- **Best for:** R001 Landing premium · R001.C002 Pricing · brand experiences.

---

## 3. Selección activa

```
Variant elegida:    signature (variante 19)
Aplicada el:        2026-04-24
Justificación:      Extraída fielmente de los frames Figma reales
                    (R001.C001 Home + R002.C001 Login) y refinada con
                    /ui-ux-pro-max + /impeccable. Respeta invariantes
                    canónicos (#1e3575 + #0D9488) y migra a OKLCH.
Variantes secundarias permitidas por módulo:
  - Streaming en vivo (R022):   nocturnal-oled
  - SIKU AI playground:         nocturnal-cyberpunk (rare)
  - Pricing premium R001.C002:  liquid-glass (brand-only, hero)
  - Recovery / Yoga:            nature-zen
  - Trail / Outdoor:            nature-trail
  - Performance pro (R016):     athletic-condensed (módulo elite)
  - El resto del producto:      signature (default global)
```

`signature` reemplaza al `summit` legacy como theme principal en `lib/theme/themes.ts`. `summit` queda como variante alternativa.

---

## 4. Motion principles (auditado con `/impeccable` rules)

**Reglas duras (imperativas, todas las variantes):**
1. **NUNCA** animar propiedades de layout (`width`, `height`, `top`, `left`, `margin`, `padding`). Solo `transform` y `opacity`.
2. Easing **ease-out exponencial** por defecto (`ease-out-quart` / `quint` / `expo`). **NO bounce, NO elastic, NO spring** salvo justificación explícita.
3. `prefers-reduced-motion: reduce` reduce duraciones a `1ms` (efectivo: instant) y desactiva parallax + scroll-driven.

### 4.1 Easing curves canónicas

| Token | Cubic-bezier | Uso |
|---|---|---|
| `ease-out-quart` | `cubic-bezier(0.25, 1, 0.5, 1)` | Default micro-interactions (hover, focus). |
| `ease-out-quint` | `cubic-bezier(0.22, 1, 0.36, 1)` | Enter (modals, drawers, dropdowns). |
| `ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Macro / page transitions, hero entrance. |
| `ease-in-out-cubic` | `cubic-bezier(0.65, 0, 0.35, 1)` | Bidirectional toggles (theme switch, accordion). |

### 4.2 Durations por tipo

| Categoría | Duración | Ejemplos |
|---|---|---|
| Instant (state) | 0–80ms | hover bg color, focus ring. |
| Micro | 150–250ms | button press, checkbox tick, input border. |
| Enter / Exit | 250–400ms | dropdown open, toast slide-in, drawer. |
| Macro | 400–600ms | page transition, modal fade, hero entrance. |
| Long (rare) | 600–900ms | onboarding reveal, success celebration. |

### 4.3 Signature patterns (5 firmas reutilizables)

1. **`hero-entrance`** — translateY(16px) + opacity 0→1 con stagger 60ms · 500ms `ease-out-expo` · una sola vez al cargar.
2. **`card-hover`** — translateY(-2px) + shadow scale-up con 200ms `ease-out-quart`. NO scale transform (rompe layout en grid).
3. **`page-transition`** — opacity fade-out 200ms ease-out-quart → fade-in 300ms ease-out-quint. NO slide horizontal por defecto (mareante).
4. **`success-feedback`** — checkmark draw-in (stroke-dashoffset) 400ms ease-out-expo + subtle scale 1→1.05→1 sobre 200ms.
5. **`loading-skeleton`** — gradient sweep `translateX(-100% → 100%)` 1500ms ease-in-out-cubic loop. Reservar el espacio (CLS 0).

### 4.4 Reduced-motion fallback

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    scroll-behavior: auto !important;
  }
}
```

Patrones que se desactivan completamente: hero parallax, scroll-driven, loading skeleton sweep (sustituir por opacity pulse 0.6 ↔ 1).

### 4.5 Application por variante (tunings)

| Variante | Easing primary | Personalidad motion |
|---|---|---|
| `athletic-track`, `athletic-condensed` | `ease-out-expo` rápido (200-300ms) | Inmediato, sin floritura. |
| `athletic-vibrant`, `athletic-stadium` | `ease-out-quint` 300-400ms | Energético controlado. |
| `data-*` (executive/dense/realtime/heatmap) | `ease-out-quart` 150-200ms | Funcional, casi imperceptible. |
| `nature-*` | `ease-out-expo` 400-500ms | Respiración orgánica, generosa. |
| `premium-*` | `ease-out-quint` 350-450ms con stagger | Cinematográfico. |
| `nocturnal-oled` | `ease-out-quart` 250ms | Suave, sin glow excesivo. |
| `nocturnal-cyberpunk` | `steps()` + `ease-out-quart` | Glitch en hovers (rare, no en cada hover). |
| `minimal-summit` | `ease-out-quart` 200-300ms | Default profesional. |
| `liquid-glass` | `ease-out-expo` 500-600ms | Morphing fluido (excepción permitida). |

---

## 5. Aplicación al frontend

Cuando se elige variante (§3), automáticamente:

1. `frontend/lib/theme/themes.ts` — la variante elegida pasa a ser theme principal (reemplaza o complementa `summit`).
2. `frontend/app/globals.css` — CSS vars + tokens actualizados (color-primary, font-display, radius-lg).
3. `frontend/components/ui/*` — variantes cva alineadas (Button, Card, Input).
4. `frontend/docs/registry.json` — campo `_meta.brand_variant` apunta a la variante.
5. Commit `style(brand): apply variant <name>`.

**Multi-variante por módulo permitido:** ej. `data-executive` para `/inicio`, `athletic-vibrant` para `/social-training`, `liquid-glass` para `/` (Landing). Cada módulo declara su variante en `_meta.brand_variant.modules.<R>`.

---

## 6. Auditoría `/impeccable`

> Tras cada cambio visual significativo, ejecutar `/impeccable` y registrar resultado abajo.

| Fecha | Componente / página | Score pre | Score post | Cambios aplicados |
|---|---|---|---|---|
| — | — | — | — | — |

---

## 7. Impeccable compliance check

Reglas **imperativas** de `/impeccable` aplicadas a TODA variante. Auditoría obligatoria pre-merge:

**Color:**
- [ ] OKLCH preferred (Tailwind 4 lo soporta nativo). Hex aceptable como fallback.
- [ ] Reducir chroma cerca de 0/100 lightness — neutros casi-blanco/casi-negro tintados hacia navy `#1e3575` (chroma 0.005-0.01).
- [ ] **NUNCA** `#000` ni `#FFF` puros — usar `#0A0A0A` y `#FAFAFA` (tinte navy).
- [ ] Color strategy declarada por variante (ver tabla §7.1).

**Theme:**
- [ ] Decisión light vs dark justificada con escena física, no por defecto. Ejemplo válido: *"atleta consultando plan a las 6:30 a.m., habitación con luz tenue, antes del entreno"* → favor dark/oled. *"coach revisando 5 atletas en oficina iluminada"* → light.

**Typography:**
- [ ] `max-width` body ≤ 75ch.
- [ ] Hierarchy con ratio ≥ 1.25 entre steps de display scale.

**Layout:**
- [ ] Spacing varía para crear ritmo (NO mismo padding everywhere).
- [ ] Cards solo cuando son la mejor affordance. Cards anidadas = SIEMPRE incorrecto.

**Motion:**
- [ ] Cero animaciones a `width/height/top/left/margin`. Solo `transform` + `opacity`.
- [ ] Easing ease-out exponencial (no bounce/elastic salvo `success-feedback` excepción).

**Bans absolutos (rechazar componente si los lleva):**
- ❌ Side-stripe borders (`border-left/right > 1px` colored como acento). Si lo necesitas, usar full border o background tint.
- ❌ Gradient text (`background-clip: text` con gradient). Single solid color, énfasis con peso/tamaño.
- ❌ Glassmorphism como default (solo en `liquid-glass` por excepción justificada).
- ❌ Hero metric template (big number + small label + supporting stats + gradient accent). SaaS cliché.
- ❌ Identical card grids (mismo tamaño + icon + heading + text repetido).
- ❌ Modal como first thought — agotar inline / progressive antes.

**Copy:**
- [ ] Cada palabra justifica su sitio. No restate de headings.
- [ ] **NUNCA** em-dashes `—` ni `--`. Usar comas, dos puntos, paréntesis.

### 7.1 Color strategy por variante

| Variante | Strategy | Justificación |
|---|---|---|
| `athletic-track`, `athletic-condensed` | **Committed** | Rojo / verde-neon carga 30-60% del surface en hero/CTA. |
| `athletic-vibrant` | **Full palette** | 4 sport colors usados deliberadamente por contexto. |
| `athletic-stadium` | **Restrained** | Navy + green accent ≤10%. |
| `data-executive`, `data-dense`, `minimal-summit` | **Restrained** | Default product. Tintados navy + teal accent ≤10%. |
| `data-realtime`, `data-heatmap` | **Full palette** | Status/intensity colors deliberados. |
| `nature-trail`, `nature-organic` | **Committed** | Verde forest 30-60% (identidad outdoor). |
| `nature-zen` | **Restrained** | Soft pastels accent. |
| `premium-eclipse`, `premium-trust` | **Committed** | Gold / trust-blue identidad-driven. |
| `premium-editorial` | **Restrained** | Black/white + navy accent único. |
| `nocturnal-oled` | **Restrained** | Tinted dark neutrals + navy accent. |
| `nocturnal-cyberpunk` | **Drenched** | El surface ES el color (matrix cyan/magenta). |
| `liquid-glass` | **Drenched** | Hero gradient iridescent es el surface (excepción brand-only, no en product UI). |

### 7.2 Theme rationale (escena física)

| Variante | Escena | Theme |
|---|---|---|
| `athletic-track`, `athletic-condensed` | Atleta pre-sesión 6 a.m., habitación con luz tenue, alta intensidad mental. | Dark + accent neon. |
| `data-executive`, `data-dense`, `minimal-summit` | Coach revisa 12 atletas en oficina iluminada, monitor 27" 11 a.m. | Light. |
| `data-realtime` | SRE-style: monitor de live tracking en pantalla grande, sala oscura. | Dark. |
| `nature-trail` | Atleta planea ruta domingo 9 a.m., café en mano, luz natural. | Light + warm tints. |
| `nature-zen` | Recovery a las 22:00, móvil en mesilla, luz cálida lámpara. | Light pastel o dark soft. |
| `premium-eclipse` | Showcase logros en perfil público, scroll lento. | Dark + gold accents. |
| `premium-editorial` | Landing page consumida en MacBook a luz de tarde. | Light extremo. |
| `nocturnal-oled` | Running 21:30 en parque, móvil en mano, batería preocupa. | Dark OLED puro. |
| `nocturnal-cyberpunk` | SIKU AI playground / esports view, escritorio dev de noche. | Dark neon. |
| `liquid-glass` | Hero del Landing premium, captar atención en feed Instagram. | Light translúcido. |

---

## 8. Refs

- `CLAUDE.md` §5 (Convenciones · Design tokens canónicos)
- `CLAUDE.md` §10 (Imperativo diseño gráfico — `/ui-ux-pro-max` + `/impeccable`)
- `frontend/lib/theme/themes.ts` (8 themes existentes: Summit/Ocean/Track/Carbon/Midnight/Forest/Dawn/Eclipse)
- Skill catalog: `/ui-ux-pro-max` → `~\.agents\skills\ui-ux-pro-max` (50+ styles, 97 palettes, 57 font pairings)
- Skill catalog: `/impeccable` → `~\.agents\skills\impeccable` (audit + polish + motion)
