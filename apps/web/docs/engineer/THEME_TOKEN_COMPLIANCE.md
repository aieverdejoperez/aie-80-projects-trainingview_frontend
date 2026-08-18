# TrainingView — Theme Token Compliance

**Status:** vinculante. Aplica a CADA componente, página, layout, modal, panel, formulario, card y micro-elemento que se desarrolle, modifique o refactorice.

**Origen:** durante la integración de las 19 variantes del `BRAND_SYSTEM.md`, varios componentes con `bg-white`, `border-white`, gradients indigo hardcoded y sombras hex literales **ignoraron el cambio de tema**. El sidebar, los dropdowns y los inputs seguían blancos cuando el usuario activaba `athletic-condensed` (dark) o `nature-trail` (cream).

Este doc define el **proceso obligatorio** en dos fases: **antes** (durante el diseño/desarrollo) y **después** (en la revisión).

---

## 1. Tokens canónicos disponibles

`applyTheme()` en [`lib/theme/themes.ts`](../lib/theme/themes.ts) inyecta estas CSS vars en `:root` cada vez que el usuario cambia variante. Los 19 themes (signature + 18 alternativas) sobrescriben los valores; los componentes **deben** consumir las vars, NUNCA literales.

### 1.1 Paleta brand
| Token | Uso |
|---|---|
| `--color-primary` | CTA primary, navy / brand de la variante activa |
| `--color-primary-deep` | Hover de CTAs, gradient end |
| `--color-primary-light` | Variante clara para hover suave |
| `--color-primary-soft` | Background CTA-soft (≈ `EEF2FF` en signature) |
| `--color-accent` | Secondary brand (teal en signature, varía por tema) |
| `--color-accent-soft` | Halo / soft del accent |

### 1.2 Surfaces & borders
| Token | Uso |
|---|---|
| `--color-bg` | Page background global |
| `--color-surface` | Cards, modals, dropdowns, sidebar, header |
| `--color-surface-muted` | Inputs idle, hover de items, separadores soft |
| `--color-surface-inset` | Estados nested / pulsado |
| `--color-border` | Borders por defecto |
| `--color-border-soft` | Dividers internos |

### 1.3 Text
| Token | Uso |
|---|---|
| `--color-text-strong` | Headings, números importantes |
| `--color-text` | Body por defecto |
| `--color-text-muted` | Labels, hints, copy secundario |
| `--color-text-faint` | Eyebrows, metadatos, disabled-no-disabled |

### 1.4 Tipografía
| Token | Uso |
|---|---|
| `--font-display` | `font-[family-name:var(--font-display)]` para h1, hero text, wordmark |
| `--font-body` | Default body (heredado del `<body>`) |
| `--font-mono` | IDs, datos numéricos, kbd |
| `--display-weight` / `--display-track` / `--display-transform` | Weight + tracking + uppercase del display (varía por tema) |
| `--body-weight` / `--body-track` | Body |
| `--scale` | Multiplicador opcional para temas que respiran más (Zen 1.02, Eclipse 1.05) |

### 1.5 Spatial
| Token | Uso |
|---|---|
| `--radius-sm` / `--radius-md` / `--radius-lg` / `--radius-xl` | Editorial 0px, Track 6px, Signature 12px, Organic 24px |
| `--shadow-sm` / `--shadow-md` / `--shadow-lg` | Sombras multi-capa por tema |
| `--shadow-cta` | Sombra para botones primary / hover |

### 1.6 Invariantes (NO usar tokens, son fijos cross-tema)
- `--color-danger` `#DC2626` · `--color-warn` `#F59E0B` · `--color-success` `#16A34A` · `--color-info` `#0EA5E9`
- ~~Sport colors~~ — retirados en 2026-07: el color de un deporte lo sirve el catálogo en `colorHex`, no hay token de tema
- Domain accents (`--color-training`, `--color-bussines`)

---

## 2. Proceso obligatorio — FASE DESARROLLO

> Aplica al diseñar / generar / refactorizar **cualquier** elemento UI antes de hacer commit.

### 2.1 Checklist pre-implementación (antes de escribir el JSX)

- [ ] **Surface decision:** ¿es card / modal / panel / input → `bg-[color:var(--color-surface)]`. ¿Hover surface → `--color-surface-muted`. ¿Estado pulsado nested → `--color-surface-inset`. **Nunca `bg-white`**.
- [ ] **Text decision:** elegir entre los 4 niveles (`text-strong`, `text`, `text-muted`, `text-faint`). **Nunca `text-black` ni `text-[#xxx]`**.
- [ ] **Brand decision:** primary CTA → `bg-[color:var(--color-primary)]` + hover `--color-primary-deep`. Accent decoration → `--color-accent`. **Nunca `bg-[#1e3575]` ni gradients literales `from-[rgb(79,99,245)]`**.
- [ ] **Border decision:** `border-[color:var(--color-border)]` por defecto. Dividers internos `--color-border-soft`. **Nunca `border-white`**.
- [ ] **Radius:** `rounded-[var(--radius-md)]` o `rounded-[var(--radius-lg)]` según jerarquía. Las clases utilitarias `rounded-md`/`rounded-lg` tomarán los tokens vía `@theme`. **Evitar `rounded-[12px]` literal** (no respeta Editorial 0px ni Track 6px).
- [ ] **Shadow:** `shadow-[var(--shadow-md)]` / `shadow-[var(--shadow-cta)]`. **Nunca sombra hex literal**.
- [ ] **Display text:** `font-[family-name:var(--font-display)]` + `style={{ textTransform: 'var(--display-transform)' as 'none' }}`. Pasar weight via `font-bold`/`font-extrabold` o leer `--display-weight`.
- [ ] **Mono text:** `font-mono` (ya bound a `--font-mono`). Para tabular: añadir `tabular-nums`.
- [ ] **Gradients:** usar `style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))' }}` en vez de Tailwind hardcoded.
- [ ] **Ring / outline:** `ring-[color:var(--color-surface)]` para halos sobre fondos blancos (sirve dark + light). `outline-[color:var(--color-primary)]` para focus.
- [ ] **Estado active / selected:** `bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]` (no `rgba(30,53,117,0.08)`).
- [ ] **Tema dark:** si el tema activo tiene `isDark`, `--color-surface` y `--color-bg` ya son oscuros. NO necesitas duplicar lógica — los tokens funcionan. Pero verifica: ¿algún chip blanco aún hardcoded? ¿Ring blanco que se pierde? Refactorizar.

### 2.2 Anti-patrones — bandera roja

```tsx
// ❌ MAL — ignora el tema
<div className="bg-white border-white text-black shadow-[0_4px_12px_rgba(30,53,117,0.25)]">
<div className="bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)]">
<div className="rounded-[12px] border-[#E8EAF0] text-[#171A2E]">

// ✅ BIEN
<div className="bg-[color:var(--color-surface)] border-[color:var(--color-border)] text-[color:var(--color-text-strong)] shadow-[var(--shadow-cta)]">
<div style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))' }}>
<div className="rounded-[var(--radius-lg)] border-[color:var(--color-border)] text-[color:var(--color-text-strong)]">
```

### 2.3 Excepciones permitidas (NO romper)

- **Semantic invariants:** `--color-danger`/`--color-warn`/`--color-success`/`--color-info` y sport colors → mantener como `bg-[color:var(--color-danger)]`. No varían por tema.
- **Brand-fixed decoration:** logo gradient TV (definido como `linear-gradient(var(--color-primary), var(--color-primary-deep))`) — los temas dark heredan colores apropiados.
- **Sub-tokens semánticos en notif unread:** `bg-[color:var(--color-primary-soft)]` está bien.
- **Ghost-slot affordance (revealed-on-hover):** patrón aceptado para botones "+" / acciones de creación en grids densos donde la affordance permanente sería visualmente ruidosa. Se colapsa en idle (`h-0 opacity-0`) y se revela en hover sobre el contenedor padre (`group-hover/<scope>:h-7 opacity-100`) + `transition` para suavizar. Compatible con tokens — usa `var(--color-border)` / `var(--color-primary-soft)` para el slot revelado. Ejemplo (DayLaneCell en R011.C001):

  ```tsx
  // ✅ BIEN — ghost-slot revealed-on-hover dentro del lane group
  <button
    className="h-0 opacity-0 group-hover/lane:h-7 group-hover/lane:opacity-100 transition-all
               border border-[color:var(--color-border)]
               bg-[color:var(--color-primary-soft)]"
  />
  ```

  Reglas: (1) el contenedor padre debe tener `group/<scope>` para nombrar el grupo; (2) la transición debe respetar `prefers-reduced-motion` (decay automático vía `globals.css`); (3) el slot debe ser focusable (Tab) aunque esté colapsado — si no, romper accesibilidad ⇒ no usar este patrón.

---

## 3. Proceso obligatorio — FASE EVALUACIÓN

> Antes de cerrar una task / hacer commit / subir PR.

### 3.1 Auditoría automática (gate)

```bash
npm run tokens:audit
```

El script [`scripts/audit-theme-tokens.mjs`](../scripts/audit-theme-tokens.mjs) escanea `app/`, `components/` y reporta:

- `bg-white`, `text-white` (excepto cuando aparece sobre `bg-[color:var(--color-primary)]` / gradients ya tokenizados)
- `border-white`, `ring-white`
- `from-[rgb(79,99,245)]` y similares hex literales en `from-[`/`to-[`/`via-[`
- Hex hardcoded en `bg-[#…]`, `text-[#…]`, `border-[#…]` (warnings)
- `rgba(…)` con valores idénticos a navy hardcoded `(30,53,117,…)` o `(15,30,77,…)` — usar `color-mix(in srgb, var(--color-primary) NN%, transparent)`

**Salida:** lista archivo:línea con la violación + sugerencia. Exit code `1` si encuentra violaciones nivel ERROR.

### 3.2 Verificación visual cross-tema

Probar el componente en al menos **3 temas representativos**:

| Tema | Por qué |
|---|---|
| `signature` | Default, navy + teal sobre `#FAFAFC` |
| `athletic-condensed` | Dark mode `#0A0A0A` con accent `#39FF14` |
| `nature-trail` | Cream `#F8F6EE` con primary verde `#228B22` y serif Fraunces |

Pasos:
1. `npm run dev` → `localhost:3100`
2. Abrir el componente trabajado.
3. Theme picker → activar `signature` → screenshot mental: ¿se lee bien, los focos se ven, los bordes existen, las sombras son visibles?
4. Theme picker → activar `athletic-condensed` → mismo check (los textos blancos sobre dark, los iconos no se invierten al revés).
5. Theme picker → activar `nature-trail` → mismo check (la serif respeta el display, el cream no enmascara los inputs).
6. Si fallaste cualquiera → volver a §2 y refactorizar.

### 3.3 Checklist post-implementación

- [ ] `npm run tokens:audit` retorna 0 violaciones ERROR.
- [ ] Verificación cross-tema en `signature` + `athletic-condensed` + `nature-trail` pasa.
- [ ] Si el componente es interactivo: focus-visible respeta `--color-primary`, hover/active usan tokens.
- [ ] Reduced-motion respetado (las animations decay a 1ms vía la regla `globals.css`).
- [ ] Cambios registrados en `08_CHANGELOG` del Excel `TrainingView_Frontend_Registry.xlsx` si añadiste/modificaste un componente registrado.

---

## 4. Skills aplicadas (CLAUDE.md §10 imperativo)

Este proceso se nutre de:
- `/ui-ux-pro-max` — design system tokenizado y consistente
- `/brand-guidelines` — semántica color tokens (Material color system) + tipografía sistema
- `/brand-review` — consistencia primary/accent/surface cross-superficie
- `/product-design` — variantes específicas por módulo (athletic R016, data R029, nature R025)
- `/ui-review` — eliminación de hardcoded; verificación pre-delivery
- `/impeccable` — sombras tokenizadas multi-capa, OKLCH-friendly, `prefers-reduced-motion`
- `/ux-designer` — jerarquía consistente cross-tema, contraste WCAG AA en cada variante
- `/typography-scale` — escalas relativas que respetan `--scale`
- `/color-system` — tokens semánticos vs invariantes

---

## 5. Vinculación al hook pre-commit

`scripts/audit-theme-tokens.mjs` se ejecuta junto con Semgrep en `npm run lint` (a integrar). En lint-staged el husky pre-commit lo dispara para los archivos `.tsx` modificados.

Si `npm run tokens:audit` falla en pre-commit:
1. Lee el reporte (archivo:línea + token sugerido).
2. Aplica las sustituciones.
3. Re-stage + re-commit. NO uses `--no-verify`.

---

## 6. Referencias

- Sistema de temas: [`lib/theme/themes.ts`](../lib/theme/themes.ts)
- Picker UI: [`components/nav/theme-picker.tsx`](../components/nav/theme-picker.tsx)
- Catálogo brand: [`docs/BRAND_SYSTEM.md`](BRAND_SYSTEM.md)
- Auditor: [`scripts/audit-theme-tokens.mjs`](../scripts/audit-theme-tokens.mjs)
- CLAUDE.md §10 — bullets del imperativo de diseño y proceso theme-token
