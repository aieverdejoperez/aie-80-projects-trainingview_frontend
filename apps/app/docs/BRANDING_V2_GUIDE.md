# BRANDING V2 — Spec completo y plan de migración

| Campo | Valor |
|---|---|
| **Estado** | DRAFT v0.1 |
| **Fecha** | 2026-05-31 |
| **Autor** | CS (Carles Siles) |
| **Origen** | Figma file `YYxnM1ZL3VM9VXW3c0NPYj` — 32 nodos analizados (14 consolidados en este spec) |
| **Tipo doc** | SDD spec + migration plan |
| **Supersede** | Complementa `shared/design/DESIGN.md`. No reemplaza tokens v1 hasta el corte final (§9). |

---

## 1. Resumen ejecutivo

El branding v2 reemplaza el sistema cool/blue actual (primary `oklch` azul, accent teal, Inter) por un sistema **plano de alto contraste** con:

- **Primary lima neón `#ccff00`** sobre **onyx `#1a1c1d`** — máximo contraste, declaración visual agresiva.
- **Tipografía dual**: `Montserrat ExtraBold Italic` para display/wordmark/labels + `Hanken Grotesk` para body/buttons/inputs. Deprecación total de Inter/Inter Tight.
- **Radius pill universal `9999px`** en inputs, botones y socials. Excepción: checkbox `4px`.
- **Sistema plano**: shadows = `[]` en los 14 nodos analizados. Doctrina explícita en spec de Button v2.
- **Superficies neutras casi puras**: `#ffffff` / `#f9f9fb` / `#f5f3f3`. Desaparece el matiz azulado oklch hue 265.
- **Layout split-hero 50/50** recurrente (HeroLeft `px-72 py-60` + HeroRight `p-64`, columna fija `420px`) usado en login, registro y todos los flows OAuth.
- **Primitivas nuevas** no mapeadas hoy: `PasswordMeter`, `AccentLine`, `Pill`, `BrandBadge 96px`, `ProgressHint`, `OAuthRow`, `Divider`, `SplitAuthLayout`.
- **Paleta semántica reducida**: solo `danger` (3 tokens) y `warning-bg`. No aparecen `success` ni `info` en los nodos analizados — pendiente de Laurent.

Riesgo principal: el cambio de primary navy→lima invierte el contraste sobre primary (texto pasa de `white` a `#1a1c1d`). Cualquier `bg-primary` existente rompe visualmente.

---

## 2. Colors

Prefix de transición: `--brand-v2-color-*`. Tras el corte final (§9) se renombran a `--color-*`.

| Token | Value | Role | Ejemplo de uso |
|---|---|---|---|
| `--brand-v2-color-surface-page` | `#ffffff` | surface | Fondo de página, HeroRight |
| `--brand-v2-color-surface-hero-bg` | `#f9f9fb` | surface | Fondo HeroLeft, BrandBadge background neutro |
| `--brand-v2-color-surface-muted` | `#f5f3f3` | surface | Input bg, SocialButton bg, Button secondary bg, Meter track |
| `--brand-v2-color-primary` | `#ccff00` | primary | Button primary bg, Pill bg, AccentLine, PasswordMeter active |
| `--brand-v2-color-text-primary` | `#1a1c1d` | text | Texto general, label sobre primary, titles |
| `--brand-v2-color-text-secondary` | `#454934` | text | Body secundario |
| `--brand-v2-color-text-caption` | `#454934` | text | Captions (mismo valor que secondary — ver §7 Breaking) |
| `--brand-v2-color-border-divider` | `#f5f3f3` | border | Divider horizontal con caption centrada |
| `--brand-v2-color-border-checkbox` | `#c6c9ae` | border | Borde 1.5px del checkbox |
| `--brand-v2-color-danger` | `#e23c3e` | danger | Borde input en error, icono alert |
| `--brand-v2-color-danger-bg` | `#fdeaea` | danger | Alert banner background |
| `--brand-v2-color-danger-text` | `#c7292e` | danger | Helper text en error, alert text |
| `--brand-v2-color-warning-bg` | `#fffbeb` | warn | Background opcional para BrandBadge en OAuth conflict |

---

## 3. Typography

Dos familias: **Montserrat** (display/captions/labels) + **Hanken Grotesk** (body/inputs/buttons).

| Token | Family | Size | Weight | Role | Notas |
|---|---|---|---|---|---|
| `--brand-v2-font-family-display` | Montserrat | 16–64 | 800 | display | letter-spacing `-0.8` a `-2` |
| `--brand-v2-font-family-body` | Hanken Grotesk | 13–16 | 400–700 | body | — |
| `--brand-v2-text-wordmark` | Montserrat | 16 | 800 | display | Wordmark TrainingView, letter-spacing `-0.8` |
| `--brand-v2-text-display-hero` | Montserrat | 64 | 800 | display | line-height `56`, letter-spacing `-2`, italic |
| `--brand-v2-text-title-h1` | Montserrat | 26 | 700 | heading | line-height `32` |
| `--brand-v2-text-title-status` | Montserrat | 28 | 800 | heading | StatusColumn (OAuth flows) |
| `--brand-v2-text-body` | Hanken Grotesk | 15 | 400 | body | line-height `22` |
| `--brand-v2-text-body-hint` | Hanken Grotesk | 13 | 400 | body | ProgressHint, hints inline |
| `--brand-v2-text-input-value` | Hanken Grotesk | 14 | 400 | body | Valor dentro del input |
| `--brand-v2-text-checkbox-label` | Hanken Grotesk | 14 | 500 | body | Label de checkbox |
| `--brand-v2-text-button-label` | Hanken Grotesk | 16 | 700 | body | Label uppercase del Button |
| `--brand-v2-text-input-label` | Montserrat | 13 | 400 | caption | Label uppercase sobre input |
| `--brand-v2-text-caption-tight` | Montserrat | 11 | 400 | caption | line-height `17.6`, letter-spacing `1.98` (Pill) |
| `--brand-v2-text-caption-wide` | Montserrat | 10 | 400 | caption | line-height `16`, letter-spacing `0.6` (Divider caption) |
| `--brand-v2-text-meter-helper` | Hanken Grotesk | 11.5 | 600 | caption | Helper del PasswordMeter |
| `--brand-v2-text-input-helper-error` | Hanken Grotesk | 12 | 400 | caption | Texto error bajo input |

---

## 4. Spacing, radii, shadows

### Radii

| Token | Value | Uso |
|---|---|---|
| `--brand-v2-radius-pill` | `9999px` | Inputs, botones, social buttons (universal) |
| `--brand-v2-radius-checkbox` | `4px` | Checkbox (excepción al pill global) |
| `--brand-v2-radius-badge` | `48px` | BrandBadge 96px (96 / 2) |

### Shadows

**Ninguna.** Sistema plano declarado: `shadows = []` en los 14 nodos analizados. Doctrina explícita en spec de Button v2. Se neutralizan `--shadow-sm/md/lg/cta` en cualquier componente migrado a v2.

### Spacing y sizing

| Token | Value | Uso |
|---|---|---|
| `--brand-v2-space-hero-x` | `72px` | Padding horizontal HeroLeft |
| `--brand-v2-space-hero-y` | `60px` | Padding vertical HeroLeft |
| `--brand-v2-space-hero-right` | `64px` | Padding HeroRight (todos los lados) |
| `--brand-v2-space-form-column-width` | `420px` | Ancho fijo columna de formulario |
| `--brand-v2-space-form-stack` | `24px` | Gap vertical entre bloques del formulario |
| `--brand-v2-space-title-gap` | `12px` | Gap entre título y subtítulo |
| `--brand-v2-space-input-stack` | `6px` | Gap label↔input↔helper |
| `--brand-v2-space-checkbox-row` | `8px` | Gap checkbox↔label |
| `--brand-v2-space-divider-gap` | `12px` | Gap línea↔caption en Divider |
| `--brand-v2-space-oauth-row` | `16px` | Gap entre SocialButtons |
| `--brand-v2-space-hero-stack` | `16px` | Gap vertical bloques en HeroLeft |
| `--brand-v2-space-progress-hint` | `8px` | Gap icon↔texto en ProgressHint |
| `--brand-v2-space-meter-bars` | `6px` | Gap entre barras del PasswordMeter |
| `--brand-v2-space-meter-group` | `8px` | Gap barras↔helper |
| `--brand-v2-space-input-px` | `12px` | Padding horizontal input |
| `--brand-v2-space-input-py` | `10px` | Padding vertical input |
| `--brand-v2-space-button-px` | `20px` | Padding horizontal button |
| `--brand-v2-space-button-py` | `14px` | Padding vertical button |
| `--brand-v2-space-pill-px` | `12px` | Padding horizontal Pill |
| `--brand-v2-space-pill-py` | `4px` | Padding vertical Pill |
| `--brand-v2-size-input-height` | `40px` | Altura fija input |
| `--brand-v2-size-social` | `48px` | SocialButton circular 48×48 |
| `--brand-v2-size-brand-badge` | `96px` | BrandBadge circular 96×96 |
| `--brand-v2-size-brand-badge-icon` | `54px` | Logo OAuth dentro del BrandBadge |
| `--brand-v2-size-icon-sm` | `16px` | Spinner, iconos compactos |
| `--brand-v2-size-icon-md` | `20px` | Icon eye en password, iconos OAuth |
| `--brand-v2-size-accent-line` | `96×4px` | AccentLine decorativa |
| `--brand-v2-size-meter-bar-h` | `5px` | Altura barras del PasswordMeter |
| `--brand-v2-opacity-button-loading` | `0.85` | Opacidad button en loading |

---

## 6. Catálogo de componentes

Mapeo a primitivas actuales de `shared/ui/`. `NEW` = primitiva inexistente, hay que crearla.

| Componente | Primitiva destino | Notas de variante |
|---|---|---|
| Button (Primary lima) | `shared/ui/primitives/button.tsx` | Variante `primary`: bg `#ccff00`, texto `#1a1c1d` uppercase Hanken Bold 16. Loading: opacity `0.85` + label dinámico (ENTRANDO… / CREANDO CUENTA). Sin sombra. |
| Button (Secondary CANCELAR) | `shared/ui/primitives/button.tsx` | Variante `secondary`: bg `#f5f3f3`, texto `#1a1c1d`. Mismo `px-20 py-14` + pill. |
| Input (Text/Email/Password) | `shared/ui/primitives/input.tsx` | Estados default/filled/danger. Height `40px`, bg `#f5f3f3`, radius pill (no md). Label uppercase Montserrat 13. Value Hanken 14. Error: borde + helper `#e23c3e`. |
| PasswordField | `shared/ui/composites/password-field.tsx` | Input + icon eye 20px. Debe aceptar `PasswordMeter` como slot. |
| Checkbox | `shared/ui/primitives/checkbox.tsx` | Borde `1.5px` `#c6c9ae`, radius `4px` (excepción al pill). Label Hanken Medium 14. |
| Label uppercase | `shared/ui/primitives/label.tsx` | Variante `uppercase` Montserrat 13 weight 400. |
| FormField | `shared/ui/composites/form-field.tsx` | Stack `gap-6` (label+input+helper). Helper error 12px Hanken. |
| Alert (danger inline) | `shared/ui/primitives/alert.tsx` | Nuevos tokens `danger-bg #fdeaea` + `danger-text #c7292e`. Reusable para banner "Usuario o contraseña incorrectos". |
| Spinner | `shared/ui/primitives/spinner.tsx` | Icon `16px` en `ProgressHint` (Validando credenciales / Redirigiendo). Reutilizar primitiva existente. |
| SocialButton (OAuth 48px) | `shared/ui/primitives/social-button.tsx` | Círculo `48px` bg `#f5f3f3` pill + icon `20px` color (google/apple/microsoft/facebook). Ya existe. |
| Text (display/title/caption) | `shared/ui/primitives/text.tsx` | Añadir variantes: `display-hero` (Montserrat 64/56 -2 italic), `title-status` (Montserrat ExtraBold 28), `caption-tight`, `caption-wide`. |
| Card (StatusColumn / LoginColumn) | `shared/ui/primitives/card.tsx` | Wrapper sin sombra, sin radius, sin bg. Stack vertical `width:420 gap:24`. Posiblemente nueva primitiva `Stack`/`Column`. |
| Pill (PERFORMANCE badge) | **NEW** | `px-12 py-4` bg `#ccff00` texto uppercase tight 11. |
| AccentLine | **NEW** | Línea horizontal lima `#ccff00` `96×4px`. Decorativa. |
| PasswordMeter | **NEW** | 3 barras `5px`, active `#ccff00`, track `#f5f3f3`, gap `6px`, helper Hanken SemiBold 11.5. |
| BrandBadge | **NEW** | Círculo `96px` radius `48px` bg `#f9f9fb` (o `warning-bg #fffbeb` en conflict) con logo OAuth `54px`. |
| ProgressHint | **NEW** | Row `gap-8`: icon `16px` + body-hint 13. Patrón repetido en OAuth loading. |
| OAuthRow | **NEW** | Row `gap-16` de 4 SocialButton. Composite sobre `social-button.tsx`. |
| Divider (con caption) | **NEW** | Línea horizontal `#f5f3f3` con caption uppercase-wide centrada. No hay primitiva divider hoy. |
| HeroLeft / SplitAuthLayout | **NEW** | Layout split 50/50: HeroLeft `px-72 py-60` bg `#f9f9fb` + HeroRight `p-64` bg `#ffffff`. Aparece en 14/14 nodos analizados. |
| BoltIcon | **NEW** | Icono bolt `18×20` en CaptionRow. Añadir al map `CMP-ICON`. |

---

## 7. Breaking changes detectados

1. **PRIMARY COLOR**: actual `--color-primary` es azul oscuro `oklch(31% 0.12 265)` (~navy). v2 es lima neón `#ccff00`. Cualquier componente con `bg-primary` cambia radicalmente de contraste (texto sobre primary pasa de `white` a `#1a1c1d`).
2. **FONT FAMILY**: actual `--font-display='Inter Tight'` + `--font-body='Inter'`. v2 exige Montserrat + Hanken Grotesk. Cargar dos familias nuevas y deprecar Inter.
3. **RADIUS**: actual escala `6/8/12/16px` (sm/md/lg/xl). v2 introduce pill `9999px` universal en inputs+botones+socials. Los componentes con `radius-md` (`button.tsx`, `input.tsx`) cambian a pill — rompe esquinas en cards/modals/badges que asumían radius medio.
4. **SHADOWS**: actual define `--shadow-sm/md/lg/cta`. v2 es plano (`shadows=[]` en los 14 nodos, doctrina explícita en spec Button v2). Neutralizar `shadow-cta` en botones primary y `shadow-md` en cards de la app.
5. **SURFACES**: actual usa `oklch` azulado (bg/surface/surface-muted/inset en hue 265). v2 usa neutros casi puros `#ffffff/#f9f9fb/#f5f3f3`. Romperá la sensación visual cool actual.
6. **TEXT TOKENS**: actual escala strong/text/muted/faint en `oklch` hue 265 (azul desaturado). v2 colapsa a primary `#1a1c1d` + secondary/caption `#454934` (mismo valor para secondary y caption en los nodos — **posible inconsistencia a aclarar con Laurent**).
7. **ACCENT/TEAL**: `--color-accent` teal `oklch(56% 0.12 185)` desaparece. No hay equivalente en v2 (el acento ahora es la propia primary lima). Componentes que usaban `accent-soft` pierden token.
8. **DANGER**: actual `--color-danger` `oklch(58% 0.245 27)` (~`#dc2626`). v2 usa `#e23c3e` + `danger-bg #fdeaea` + `danger-text #c7292e`. Tres tokens donde antes había uno: refactor de `Alert` y campos en error.
9. **WARN/SUCCESS/INFO**: v2 solo aporta `warning-bg #fffbeb`. No aparecen success ni info en los 14 nodos. Mantener los actuales hasta que Laurent entregue estados positivos/informativos.
10. **SPORT/BUSINESS/TRAINING COLORS**: tokens de dominio (`sport-swimming`, `training`, `bussines`, etc.) no aparecen en v2. Quedan huérfanos hasta confirmar si el rebrand los reemplaza o convive.

---

## 8. Plan de migración página-a-página

### 8.1 Cómo migrar 1 página (procedimiento canónico)

Cada página se migra como una unidad atómica. No se mezclan tokens v1 y v2 dentro del mismo componente visible.

1. **Marcar la página como v2**: añadir clase `data-brand="v2"` al root de la página (o wrapper layout).
2. **Swap de tokens**: dentro del scope de la página, sustituir consumos:
   - `var(--color-primary)` → `var(--brand-v2-color-primary)`
   - `var(--color-surface)` → `var(--brand-v2-color-surface-page)`
   - `var(--color-text)` → `var(--brand-v2-color-text-primary)`
   - `var(--radius-md)` → `var(--brand-v2-radius-pill)` (en inputs/buttons)
   - Eliminar `var(--shadow-*)` (sistema plano)
   - Reemplazar familias Inter por `var(--brand-v2-font-family-display)` / `var(--brand-v2-font-family-body)`
3. **Variantes de primitivas**: si un componente todavía no tiene variante v2, añadirla en la primitiva antes de tocar la página (no inline-CSS en la página).
4. **Primitivas NEW**: si la página necesita `PasswordMeter`, `Pill`, `AccentLine`, etc., crearlas en `shared/ui/primitives/` primero (con sus tests + stories), luego consumirlas.
5. **Validación visual**: comparar contra el nodo Figma origen (file `YYxnM1ZL3VM9VXW3c0NPYj`). Tolerancia: ±2px en spacing, contraste 1:1.
6. **Auditoría obligatoria**: `npm run audit:all` debe pasar (incluye `tokens:audit` + `boundaries:audit` + typecheck + lint). El audit prohíbe hex literales fuera de `shared/design/tokens/` — solo `var(--brand-v2-*)` y `var(--color-*)`.
7. **Marcar página como migrada**: añadir entrada en `frontend/docs/BRANDING_V2_MIGRATION_LOG.md` con la ruta, fecha y commit (este log se crea en el primer merge de v2).
8. **Commit y PR**: branch `task/TV-NNN_brand_v2_<page>`. Body en español. Referenciar nodo Figma origen.

### 8.2 Orden recomendado de migración

Tres olas por riesgo creciente. No saltar olas hasta cerrar la anterior al 100%.

**Ola 1 — Pages stub (riesgo bajo, sin tráfico ni state crítico)**

- `/legal/*` (privacidad, términos, cookies) — solo tipografía + colores texto.
- `/coming-soon`, `/404`, `/500` — pages estáticas.
- Páginas de marketing R001 que no entran al funnel principal.

Objetivo: validar el procedimiento §8.1, detectar tokens faltantes, ajustar primitivas Button/Input/Text antes de exponer a usuarios reales.

**Ola 2 — Features ya migradas a `features/<x>/` (riesgo medio)**

- `features/account/*`
- `features/planning/*`
- Feature por feature: empezar por las pages no críticas dentro de cada bounded context, terminar por las dashboards.

Objetivo: validar que las primitivas v2 cubren el catálogo real de componentes en producción.

**Ola 3 — Auth (alto tráfico, alta visibilidad)**

- `features/auth/login`
- `features/auth/register`
- Todos los flows OAuth (Google / Apple / Microsoft / Facebook)
- `/logout` y pantallas de recuperación

Objetivo: las pantallas con más exposición se migran al final, con el sistema ya estabilizado por las olas 1 y 2. Auth es además el caso donde el spec v2 está más completo (14/14 nodos analizados).

### 8.3 Audit script para detectar páginas migradas vs viejas

Script propuesto (a añadir en `package.json` cuando se cree el primer page v2):

```bash
npm run audit:brand-v2
```

Implementación esperada (`scripts/audit-brand-v2.mjs`):

- Escanea `app/**/page.tsx` + `features/**/pages/*.tsx`.
- Para cada page detecta:
  - **Migrada v2** → contiene `data-brand="v2"` en el root.
  - **Legacy v1** → no contiene el attr, sigue consumiendo `var(--color-*)` directo.
  - **Mixta (PROHIBIDA)** → consume tanto `var(--color-*)` como `var(--brand-v2-color-*)`. Falla el audit con exit 1.
- Output: tabla por ola (1/2/3) con `pendientes / migradas / total`. CI publica el burndown en el PR comment.

Comando complementario `audit:tokens` ya existente debe extenderse para aceptar el prefix `--brand-v2-*` durante el período de transición.

---

## 9. Cuándo se considera "branding migrado al 100%"

### Criterio

Las tres condiciones deben cumplirse:

1. `npm run audit:brand-v2` reporta **0 pages legacy** y **0 pages mixtas** en las tres olas.
2. No queda ningún consumo de `var(--color-*)` v1 fuera de `shared/design/tokens/` (verificado por `tokens:audit` extendido).
3. Laurent ha entregado los estados faltantes (`success`, `info`) y se han añadido al spec v2 sin breakers nuevos.

### Acción final (corte)

Una vez cumplidos los tres criterios, en un PR único llamado `chore: branding v2 cutover`:

1. **Renombrar tokens**: en `shared/design/tokens/`, sustituir el prefix `--brand-v2-*` por `--color-*` (replace global). Los antiguos `--color-*` v1 ya no existen en código a estas alturas.
2. **Eliminar el archivo de transición** `app/branding-v2-tokens.css` (sus tokens viven ya en el sistema canónico de `shared/design/tokens/`).
3. **Eliminar el wrapper** `data-brand="v2"` de todas las pages (deja de tener sentido cuando todo es v2).
4. **Eliminar el audit `audit:brand-v2`** del pipeline (su trabajo terminó).
5. **Actualizar `shared/design/DESIGN.md`** con los valores definitivos y archivar este `BRANDING_V2_GUIDE.md` moviéndolo a `frontend/docs/_archive/`.
6. **Bump de versión doctrinal** en `DESIGN.md` (v2 pasa a ser el sistema de marca canónico, sin sufijo).

A partir de aquí el branding v2 es simplemente "el branding".

---

## 10. Cross-refs

| Documento | Rol |
|---|---|
| [`frontend/shared/design/DESIGN.md`](../shared/design/DESIGN.md) | Contrato canónico del design system (v1 hoy, v2 tras el corte §9). Este guide lo complementa durante la transición. |
| [`frontend/docs/DESIGN_IMPORT_GUIDE.md`](./DESIGN_IMPORT_GUIDE.md) | Workflow para traer diseños desde Figma. Aplica a la captura de nodos v2 adicionales que Laurent entregue. |
| [`frontend/app/branding-v2-tokens.css`](../app/branding-v2-tokens.css) | Archivo CSS de transición con todas las custom properties `--brand-v2-*`. Se importa global y vive hasta el cutover (§9). |
| [`frontend/shared/design/BRAND_SYSTEM.md`](./BRAND_SYSTEM.md) | (Si existe en `docs/`) histórico del sistema v1 para diff con v2. |

---

**Notas para revisores (Laurent / Carles):**

- §2 marca `text-secondary` y `text-caption` con el mismo valor `#454934` por fidelidad a los nodos Figma. **Confirmar con Laurent** si es intencional o falta un token de caption más claro. → resuelto §11.
- §7.9 deja `success` e `info` sin definir. **Decisión necesaria de Laurent** antes de cerrar Ola 3. → deferred §11.
- §7.10 deja huérfanos los tokens de dominio (`sport-*`, `training`, `bussines`). **Decisión de Carles**: ¿se replantean en v2 o conviven con la paleta neutra? → deferred §11.

---

## 11. Decisiones cerradas (2026-06-01)

Decisiones de Carles tras revisión del primer piloto `/login` migrado. Resuelven 2 de las 4 dudas abiertas; las otras 2 quedan **deferred** porque dependen de mockups que Laurent aún no ha entregado:

| # | Tema | Decisión | Estado |
| --- | --- | --- | --- |
| 1 | **Fonts Montserrat + Hanken** | Se cargan ambas vía `next/font/google` en `app/layout.tsx` (Montserrat 400/700/800 normal+italic, Hanken Grotesk 400/500/600/700). Inter legacy se deprecia paulatinamente página-a-página. | ✅ Implementado |
| 2 | **text-secondary == text-caption (`#454934`)** | Mismo valor hoy = mismo color querido. **Tokens separados** se mantienen porque la semántica (caption tipográfica vs body secundario) puede divergir en futuras iteraciones del branding sin obligar a touchear todos los consumidores. | ✅ Implementado |
| 3 | **success / info v2** | **Deferred**: branding aún no ha entregado estos estados. Páginas que los necesiten siguen consumiendo `--color-success` / `--color-info` legacy hasta que Laurent entregue equivalentes v2. Migración pantalla-a-pantalla resuelve gradualmente. | ⏳ Pendiente Laurent |
| 4 | **Sport colors (sport-*, training, bussines)** | **Deferred**: branding aún no ha replanteado la paleta de dominio. Páginas que los necesiten siguen consumiendo los tokens v1 invariantes. Decisión final cuando Laurent entregue mockups de Planning/Calendario/Sesiones (donde el color-código por deporte es crítico). | ⏳ Pendiente Laurent |

### TODO futuro (post-MVP)

Buscar alternativas más ligeras a Montserrat + Hanken Grotesk si el bundle inicial crece demasiado:

- Evaluar fuentes variable equivalentes (1 archivo woff2 por familia en lugar de 6+).
- Evaluar consolidación a una sola familia (e.g. Inter o Geist) si la dualidad display/body deja de aportar valor visible.
- Si Laurent encuentra una alternativa similar en Google Fonts con mejor peso → actualizar en bloque `montserrat` / `hankenGrotesk` de `app/layout.tsx` + tokens de `branding-v2-tokens.css`.

### Filosofía: branding incompleto + migración página-a-página

El branding v2 **no está cerrado todavía**. Esto es intencional: la migración pantalla-a-pantalla absorbe nuevos tokens conforme Laurent los entrega. Mientras tanto:

- Pages migradas a v2 usan `--brand-v2-*` para los tokens que existen + fallback a `--color-*` legacy para los que no.
- Cuando aparezca un nuevo grupo de mockups Figma con tokens nuevos, se anexa al `branding-v2-tokens.css` + se actualiza §2 de este guide + se sigue migrando.
- El cutover formal (§9) solo se ejecuta cuando los 4 estados de §11 estén en ✅.

---

## 12. Estado de migración pages auth (2026-06-02)

**🎉 CIERRE COMPLETO — 12/12 pages auth en branding v2.**

| # | Page | URL | App | Layout | Notas |
| --- | --- | --- | --- | --- | --- |
| 1 | Login | `/login` | frontend :3100 | split-hero responsive | Piloto inicial |
| 2 | Sign-up (step 1) | `/register` | frontend :3100 | split-hero responsive | Intent tabs + PromoToggle v1 inside |
| 3 | Sign-up verify (step 2) | `/register/verify` | frontend :3100 | split-hero responsive | OTP centrado + icon plate Mail |
| 4 | Sign-up welcome (step 3) | `/register/welcome` | frontend :3100 | split-hero responsive | 3 PersonaCards + RN-A-000 note |
| 5 | Sign-up SSO callback | `/register/sso` | frontend :3100 | multi-phase (verifying / completing / error) | useTypedForm + provider chip + intent tabs |
| 6 | Recovery request | `/recovery` | frontend :3100 | split-hero responsive | |
| 7 | Recovery confirm | `/recovery/confirm` | frontend :3100 | split-hero responsive | 4 inputs (email + temp + new + confirm) |
| 8 | 2FA TOTP | `/login/2fa` | frontend :3100 | split-hero responsive | OTP 6 dígitos |
| 9 | 2FA recovery code | `/login/2fa/recovery` | frontend :3100 | split-hero responsive | Input alfanumérico uppercase |
| 10 | Magic link | `/login/magic-link` | frontend :3100 | split-hero responsive | 2 estados: form + sent |
| 11 | Login SSO callback | `/login/sso` | frontend :3100 | centered card (transient) | 3 fases: verifying / no_account / error |
| 12 | Admin login | `/admin/login` | **backoffice :3200** | split-hero responsive | Pill "Acceso restringido" + copy admin-tone + dev helper credenciales |

### Notas operativas del cierre

- **Sub-componentes legacy v1 todavía visibles dentro de forms v2** (sin impacto funcional, solo visual): `PasswordStrengthMeter`, `PromoToggle`. Migración separada cuando Laurent entregue mockups específicos.
- **`apps/backoffice` recibió su propia copia de `branding-v2-tokens.css`** + setup de `next/font/google` (Montserrat + Hanken Grotesk) en su `layout.tsx`. Las dos apps deben mantener sus copias de tokens sincronizadas hasta extraer a un shared package (TODO post-MVP).
- **Pages admin sub-auth** (`/admin/login/2fa`, `/admin/login/locked`, `/admin/login/recovery`) **siguen v1** — no migradas en esta tanda. Su uso es residual (solo tras login admin OK).

### Pendiente: success / info tokens v2

Como documenta §11, los estados `success` y `info` quedan **deferred** porque Laurent no ha entregado equivalentes v2 en Figma. Pages que los necesiten (e.g. magic-link `Alert tone="success"`) siguen usando `--color-success` / `--color-info` legacy hasta que aparezcan los tokens v2.
