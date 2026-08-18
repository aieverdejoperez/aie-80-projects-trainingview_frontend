# TrainingView · Design System Contract

This file is the universal contract for the visual layer. Every component, page, and tracking event implemented in `frontend/` MUST conform to what is declared here. The file is coordinated with three implementation surfaces:

1. **CSS variables** declared in [`app/globals.css`](../../app/globals.css) under the Tailwind v4 `@theme` block (the runtime source).
2. **TypeScript tokens** under [`shared/design/tokens/`](./tokens/) (the build-time source for any code that needs token values in TS).
3. **Theme definitions** under [`lib/theme/themes.ts`](../../lib/theme/themes.ts) — 19 brand themes that override the canonical token values via `applyTheme()`.

When any of the three drift, this document is wrong; fix it before merging.

## Doctrine

- **Tokens are non-negotiable.** No file outside `shared/design/` ever declares a literal hex color, raw shadow, hardcoded radius, or arbitrary spacing number. Every visual value flows through a token.
- **Theme switching is free.** A theme override only touches color variables; spacing, radii, motion, and typography are universal across themes. Changing the brand should never break a layout.
- **Components are stateful contracts.** Each primitive has a fixed prop surface, a documented variant matrix, accessibility requirements, motion behavior, and an analytics expectation (see §10). Variants do not multiply at the call site.
- **Reduced motion is a first-class state.** Every animation honors `prefers-reduced-motion: reduce`.
- **Accessibility is a budget, not a wish.** Lighthouse a11y ≥ 95 per route, axe-core clean on primitives, contrast ≥ AA on all token combinations.

---

## 1. Token taxonomy

| Category | CSS variable prefix | TS module | Notes |
|---|---|---|---|
| Color · surfaces | `--color-bg`, `--color-surface*` | n/a (CSS only) | OKLCH; tinted near-white toward navy |
| Color · borders | `--color-border*` | n/a | |
| Color · text | `--color-text*` | n/a | 4 tiers: strong, base, muted, faint |
| Color · brand | `--color-primary*`, `--color-accent*` | n/a | The only category that themes override |
| Color · domain | `--color-training*`, `--color-bussines*` | n/a | Invariant across themes |
| Color · semantic | `--color-danger`, `--color-warn`, `--color-success`, `--color-info` | n/a | Invariant |
| Color · sport | — (dato del backend) | n/a | `colorHex` del catálogo vía `sportColor()`; sin color → `NEUTRAL_SPORT_COLOR` |
| Typography · families | `--font-display`, `--font-body`, `--font-mono` | `tokens/typography.ts` `fontFamily` | |
| Typography · scale | n/a (Tailwind native) | `tokens/typography.ts` `fontSize` | 8 steps from `xs` to `4xl` |
| Typography · weights | `--display-weight`, `--body-weight` | `tokens/typography.ts` `fontWeight` | |
| Typography · tracking | `--display-track`, `--body-track` | `tokens/typography.ts` `letterSpacing` | |
| Spacing | n/a (Tailwind native) | `tokens/spacing.ts` `spacing` | 4px base, 15 steps |
| Radii | `--radius-sm/md/lg/xl` | `tokens/radii.ts` `radii` | px-based for crispness |
| Shadows | `--shadow-sm/md/lg/cta` | n/a | OKLCH-based; tinted toward brand |
| Motion · durations | `--motion-fast/base/slow/expressive` | `tokens/motion.ts` `motionDuration` | 150ms / 250ms / 400ms / 600ms |
| Motion · easings | `--ease-standard/emphasize/decelerate/accelerate` | `tokens/motion.ts` `motionEasing` | |
| Z-index | `--z-base/sticky/dropdown/modal/toast/tooltip/devtools` | `tokens/z-index.ts` `zIndex` | New stacking contexts pick from this list, never invent |
| Breakpoints | n/a (Tailwind native) | `tokens/breakpoints.ts` `breakpoints` | 5 steps, mobile-first |

Adding a new token: declare it in (a) `globals.css` `@theme`, (b) the matching TS file under `tokens/`, (c) update the row above. CI checks all three exist.

---

## 2. Component specs

Each primitive lives in `shared/ui/primitives/`. The composite layer (`shared/ui/composites/`) is a documented composition of primitives. The pattern layer (`shared/ui/patterns/`) is opinionated layouts. Feature components compose primitives and composites; they never reach for raw HTML.

### 2.1 Button

**Source:** `shared/ui/primitives/button.tsx` (to be created in PR #4)

**Props:**

| Prop | Type | Required | Default |
|---|---|---|---|
| `variant` | `'primary' \| 'secondary' \| 'ghost' \| 'danger' \| 'link'` | no | `'primary'` |
| `size` | `'sm' \| 'md' \| 'lg'` | no | `'md'` |
| `iconLeft` | `ReactNode` | no | — |
| `iconRight` | `ReactNode` | no | — |
| `loading` | `boolean` | no | `false` |
| `disabled` | `boolean` | no | `false` |
| `fullWidth` | `boolean` | no | `false` |
| `eventId` | `EventId` | **yes** | — |
| `eventProps` | `Record<string, unknown>` | no | — |
| `asChild` | `boolean` | no | `false` |

**Variants matrix (tokens used):**

| Variant | Background | Foreground | Hover | Active |
|---|---|---|---|---|
| `primary` | `--color-primary` | `--color-bg` (white-tinted) | `--color-primary-deep` | shadow `--shadow-cta` removed |
| `secondary` | `--color-surface` | `--color-text` | `--color-surface-muted` | border `--color-border` |
| `ghost` | transparent | `--color-text` | `--color-surface-muted` | — |
| `danger` | `--color-danger` | white | `--color-danger` 90% | — |
| `link` | transparent | `--color-primary` | underline | — |

**Sizes:**

| Size | Height | Padding-x | Font |
|---|---|---|---|
| `sm` | `2rem` (32px) | `spacing.3` (12px) | `xs` |
| `md` | `2.5rem` (40px) | `spacing.4` (16px) | `sm` |
| `lg` | `3rem` (48px) | `spacing.6` (24px) | `base` |

**Accessibility:**

- Renders `<button>` by default; `asChild` switches to Radix Slot for `<a>` polymorphism.
- `aria-busy` when `loading=true`.
- `aria-disabled` when `disabled=true` — button remains focusable so screen readers can announce it.
- `focus-visible` shows a `2px` ring in `--color-primary` with `2px` offset.
- Keyboard: Enter and Space activate.
- Min touch target on mobile breakpoints: 44 × 44 px.

**Motion:**

- Background color transition: `--motion-fast --ease-standard`.
- Press: `transform: scale(0.98)` for `--motion-fast`; suppressed by `prefers-reduced-motion: reduce`.
- Loading: spinner replaces label; pointer-events disabled.

**Analytics:**

- `eventId` is required at the TS type level; cannot compile without it.
- On click, emits the event with default context plus `{ variant, size, ...eventProps }`. See §10.

**Anti-patterns:**

- Do not declare a `<button>` HTML element anywhere outside `shared/ui/primitives/button.tsx`. ESLint blocks it.
- Do not set `style={{ background: '#fff' }}` to override the variant. Add a variant if needed.
- Do not pass `onClick` without `eventId` thinking analytics will be added later.

### 2.2 Input

**Source:** `shared/ui/primitives/input.tsx`

**Props:**

| Prop | Type | Default |
|---|---|---|
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` |
| `state` | `'default' \| 'error' \| 'success'` | `'default'` |
| `invalid` | `boolean` (shorthand for `state="error"`) | `false` |
| `iconLeft` | `ReactNode` | — |
| `iconRight` | `ReactNode` | — |
| All native `HTMLInputElement` props | — | — |

**Tokens used:**

| Property | Token |
|---|---|
| background | `--color-surface` |
| border (default) | `--color-border` |
| border (error) | `--color-danger` |
| border (success) | `--color-success` |
| text | `--color-text` |
| placeholder | `--color-text-faint` |
| ring on focus | `--color-primary-soft` |
| radius | `--radius-md` |
| transition | `--motion-fast --ease-standard` |

**Sizes:**

| Size | Height | Padding-x (no icon) | Padding-x (with icon) | Font |
|---|---|---|---|---|
| `sm` | 32px | 12px | 36px | `xs` |
| `md` | 40px | 14px | 40px | `sm` |
| `lg` | 48px | 16px | 48px | `base` |

**Accessibility:**

- `aria-invalid` set automatically when `state="error"` or `invalid` is true.
- Read-only state has visually distinct background.
- Disabled state reduces opacity and blocks pointer events.

**Analytics:**

- Input itself does NOT emit events. The submission event is owned by the surrounding Form (via `useTypedForm`). Adding inline tracking on every keystroke is forbidden — too noisy.

### 2.3 Card

**Source:** `shared/ui/primitives/card.tsx`

**Props:**

| Prop | Type | Default |
|---|---|---|
| `padding` | `'none' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` |
| `elevation` | `'none' \| 'sm' \| 'md' \| 'lg'` | `'sm'` |
| `radius` | `'md' \| 'lg' \| 'xl'` | `'lg'` |
| `interactive` | `boolean` (adds hover state + focus ring + cursor) | `false` |

**Subcomponents** (use for consistent inner layout):

- `<CardHeader>` — flex column, gap 4px.
- `<CardTitle>` — `text-base font-semibold`.
- `<CardDescription>` — `text-sm` muted.
- `<CardBody>` — flex column, gap 12px.
- `<CardFooter>` — flex row, justify end, top border + margin.

**Anti-patterns:**

- Do not place a Card inside a Card with the same elevation — visual hierarchy collapses.
- Do not animate Card width/height for state changes; cross-fade content instead.

### 2.4 Text

**Source:** `shared/ui/primitives/text.tsx`

**Props:**

| Prop | Type | Default |
|---|---|---|
| `as` | `'p' \| 'span' \| 'div' \| 'label' \| 'h1'…'h6' \| 'small' \| 'strong' \| 'em'` | `'p'` |
| `size` | `'xs' \| 'sm' \| 'base' \| 'lg' \| 'xl' \| '2xl' \| '3xl' \| '4xl'` | `'base'` |
| `weight` | `'regular' \| 'medium' \| 'semibold' \| 'bold'` | `'regular'` |
| `tone` | `'strong' \| 'base' \| 'muted' \| 'faint' \| 'primary' \| 'danger' \| 'success' \| 'warn' \| 'inverse'` | `'base'` |
| `family` | `'body' \| 'display' \| 'mono'` | `'body'` |
| `align` | `'left' \| 'center' \| 'right'` | `'left'` |
| `truncate` | `boolean` | `false` |

Plus `<Heading level={1..6}>` convenience wrapper that picks size + family + weight + tone automatically.

**Rule:** raw `<h1>`/`<p>`/`<span>` for textual content is discouraged — use `<Text>` or `<Heading>` so the scale stays the contract. ESLint warning (PR #6) flags raw heading elements outside `shared/`.

### 2.5 Label

**Source:** `shared/ui/primitives/label.tsx`

Pairs with Input via FormField. Renders a real `<label>` so click-to-focus works. `required` prop adds a visual asterisk in `--color-danger`.

### 2.6 FormField (composite)

**Source:** `shared/ui/composites/form-field.tsx`

Composite of Label + Input + ErrorText + HintText. Single ergonomic API for every form row.

**Props:**

| Prop | Type | Notes |
|---|---|---|
| `name` | `string` | Unique field id, used for `htmlFor` + `aria-describedby` |
| `label` | `string` | Visible label |
| `required` | `boolean` | Adds asterisk + `aria-required` |
| `hint` | `string` | Helper text, hidden when `error` is present |
| `error` | `string` | Switches field to error state + `role="alert"` |
| Plus all `<Input>` props | — | Size, state, icons forwarded |

**Integration with react-hook-form:** wrap the field with the controller from `useTypedForm(schema)` (see §11). `error` comes from `formState.errors[name]?.message`.

### 2.7 Dialog · Toast · Popover · Tooltip

Pending. Wrap Radix primitives with z-index + motion + analytics enforcement.

### 2.5 Dialog · Toast · Popover · Tooltip

Radix primitives, wrapped to enforce z-index tokens and motion presets. To be specified in PR #4.

---

## 3. Spacing rhythm

All spacing comes from `tokens/spacing.ts`. The Tailwind preset maps these directly so `p-4`, `m-6`, `gap-3` resolve to token values.

| Token | Pixels | Use |
|---|---|---|
| `0` | 0 | Reset |
| `0.5` | 2 | Hairline separators |
| `1` | 4 | Icon-to-text |
| `2` | 8 | Tight inline groups |
| `3` | 12 | Default button padding-x sm |
| `4` | 16 | Card padding default, baseline rhythm |
| `5` | 20 | Form field vertical gap |
| `6` | 24 | Section gap |
| `8` | 32 | Page section padding |
| `10` | 40 | Card padding large |
| `12` | 48 | Container y-padding |
| `16` | 64 | Hero section padding |
| `20` | 80 | — |
| `24` | 96 | — |
| `32` | 128 | Top-of-hero margins |

Forbidden: arbitrary values via `p-[7px]`, `mt-[13px]`. Lint blocks.

---

## 4. Type scale

8 sizes total. Body copy is `sm` or `base`. Display copy is `xl`+.

| Token | Size | Line-height | Typical use |
|---|---|---|---|
| `xs` | 12px | 16px | Captions, tags, micro-labels |
| `sm` | 14px | 20px | Body, dense tables |
| `base` | 16px | 24px | Body default |
| `lg` | 18px | 28px | Card titles |
| `xl` | 20px | 28px | Section titles |
| `2xl` | 24px | 32px | Page titles |
| `3xl` | 30px | 36px | Hero subtitle |
| `4xl` | 36px | 40px | Hero title |

Weights: 400 (regular), 500 (medium), 600 (semibold), 700 (bold). No 300, no 800.

---

## 5. Theme contract

Theme = an override of the color variables in `:root` triggered by `applyTheme(themeId)` (see `lib/theme/themes.ts`). 19 themes defined.

**A theme MUST:**

- Override only `--color-*` variables (plus `--shadow-*` if the theme demands a distinct shadow language).
- Keep spacing, radii, motion, and z-index untouched.
- Pass contrast ≥ AA between `--color-bg` and `--color-text`, and between `--color-primary` and `--color-bg`.
- Be declared in `lib/theme/themes.ts` with category metadata (`signature`, `athletic`, `data`, `nature`, `premium`, `nocturnal`, `minimal`).

**A theme MUST NOT:**

- Change the font scale.
- Change the spacing scale.
- Change z-index layers.
- Introduce new CSS variables not declared in `@theme`.

Theme switch is instant — no JS re-render needed. The HTML element receives `[data-theme="<id>"]` and `[data-theme-dark="<bool>"]`. CSS variables resolve via cascade.

---

## 6. Motion language

Animation principles:

- **Animate `opacity` and `transform` only.** Layout-shifting properties (width, height, top) cause repaints; banned for transitions.
- **Use the right duration token.**
  - `--motion-fast` (150ms): hovers, focus rings, tooltips.
  - `--motion-base` (250ms): popovers, dropdowns, state toggles.
  - `--motion-slow` (400ms): modal enter/exit, page transitions.
  - `--motion-expressive` (600ms): hero reveals, onboarding moments. Use sparingly.
- **Use the right easing.**
  - `--ease-standard`: default for most UI.
  - `--ease-emphasize`: hero, page entry.
  - `--ease-decelerate`: entering the viewport.
  - `--ease-accelerate`: leaving the viewport.
- **Respect reduced motion.** All keyframe animations and CSS transitions collapse to ≈ 0ms under `prefers-reduced-motion: reduce` (handled globally in `globals.css`).

Canonical animation classes: `.tv-hero-entrance`, `.tv-fade-up`, `.tv-row-in`, `.tv-bar-grow`, `.tv-pop-in`, `.tv-today-pulse`, `.tv-card-stagger`. See `globals.css`.

---

## 7. Z-index map

Stacking contexts MUST pick from this list. Inventing a value is a code smell; if you genuinely need a new layer, extend `tokens/z-index.ts` and document it here.

| Token | Value | Use |
|---|---|---|
| `--z-base` | 0 | Page content |
| `--z-sticky` | 20 | Sticky headers, scroll-pinned subnavs |
| `--z-dropdown` | 30 | Dropdowns, popovers, command-palette suggestions |
| `--z-modal` | 50 | Modal overlays + dialog backdrops |
| `--z-toast` | 60 | Toasts / snackbars |
| `--z-tooltip` | 70 | Tooltips (above toasts so they stay readable) |
| `--z-devtools` | 9999 | React Query devtools, debug overlays |

---

## 8. Breakpoints

Mobile-first. The Tailwind variants `sm:`, `md:`, `lg:`, `xl:`, `2xl:` map 1-to-1 to `tokens/breakpoints.ts`.

| Token | Min-width | Devices |
|---|---|---|
| `sm` | 640 | Phones landscape, large phones |
| `md` | 768 | Tablets portrait |
| `lg` | 1024 | Tablets landscape, small laptops — main desktop break |
| `xl` | 1280 | Desktop |
| `2xl` | 1536 | Large desktop |

Layouts must work at 320px (smallest supported). The 19 themes include zoom-density scaling via `--scale`.

---

## 9. Accessibility budget

- **Contrast:** `--color-text` ↔ `--color-bg` ≥ 4.5:1. `--color-primary` ↔ `--color-bg` ≥ 3:1. Verified per theme by `npm run tokens:audit`.
- **Focus:** every interactive element shows `:focus-visible` ring (declared globally in `globals.css`).
- **Keyboard:** every component documents its tab order and key bindings in its own spec section.
- **Screen reader:** primitives expose ARIA where applicable; axe-core test on every primitive.
- **Motion:** `prefers-reduced-motion: reduce` collapses animations to ≤ 1ms.
- **Touch targets:** min 44×44 px on `sm` and below.

CI: Lighthouse a11y ≥ 95 per route, axe-core green on `shared/ui/`.

---

## 10. Event-id naming convention

Every interactive primitive that receives focus or fires `onClick`/`onSubmit` declares an `eventId`. The TS type union lives in [`shared/analytics/events.ts`](../analytics/events.ts) (to be created in PR #5). Marketing analytics layer at [`shared/analytics/`](../analytics/) consumes the event with default context: `{ user_id, session_id, route, theme, viewport, locale }`.

**Format:** `<domain>.<feature>.<action>` (lowercase, dot-separated).

Examples:

| EventId | Fired by |
|---|---|
| `auth.login.submit` | LoginForm → Button (primary) |
| `auth.login.error` | LoginForm contract failure handler |
| `landing.cta.primary.click` | Landing hero Button |
| `pricing.plan.select` | Pricing card Button with `eventProps: { plan: 'athlete_premium' }` |
| `settings.profile.save` | Profile form Button |
| `planning.session.create` | Sessions editor "Save" button |

**Rules:**

- New event = new entry in `events.ts` typed const. No string literals at call sites.
- TS compiler enforces `eventId` exists.
- Consent is checked per category (`necessary`, `analytics`, `marketing`) before dispatch.
- See [`shared/analytics/ANALYTICS.md`](../analytics/ANALYTICS.md) for the full taxonomy when PR #5 lands.

---

## 11. Forms

All forms go through `useTypedForm(schema)` from `shared/forms/` (PR #4). The hook returns a typed `register`, `handleSubmit`, `formState` driven by `react-hook-form` + `zodResolver`. Submit emits the form's declared `eventId` automatically.

Direct `useForm` from `react-hook-form` is banned outside `shared/forms/`. ESLint rule blocks.

---

## 12. Audit & enforcement

| Check | Where | Blocks |
|---|---|---|
| No hex literals, no `bg-white`, no arbitrary spacing | `scripts/audit-theme-tokens.mjs` | pre-commit + CI |
| No raw `<button>` outside primitives | ESLint `no-restricted-syntax` | CI |
| `eventId` required on Button | TS type | compile |
| Token TS ↔ CSS var sync | `scripts/audit-tokens-sync.mjs` (PR #2) | CI |
| Theme contrast ≥ AA | `scripts/audit-theme-contrast.mjs` (PR #2) | CI |
| Bundle budget | `@next/bundle-analyzer` + `scripts/check-bundle-size.mjs` | CI |
| a11y score | Lighthouse CI | CI |
| Component primitives a11y clean | Vitest + axe-core | CI |

Run all locally:

```bash
npm run tokens:audit
npm run typecheck
npm run lint
npm run test
```

---

## 13. Section composition patterns (marketing/landing)

> La "gramática" recurrente con la que se maquetan las secciones de marketing. Reutilizar
> SIEMPRE — así toda superficie nueva sale **casi idéntica** sin re-decidir. Derivado de la
> landing (`components/landing/*`). Candidatas a extraer a `shared/ui` como `SectionShell` /
> `Eyebrow` / `SectionHeading` (hoy documentadas; la extracción las vuelve *enforced*).

**Section shell** — todas las secciones:
```tsx
<section className="flex flex-col items-center gap-10 px-6 md:px-12 lg:px-20 py-20">
  <div className="mx-auto flex w-full max-w-[1280px] flex-col ...">…</div>
</section>
```
Padding horizontal SIEMPRE `px-6 md:px-12 lg:px-20`; ancho `w-full max-w-[1280px] mx-auto` (nunca fijo); `py-20` (80px) de ritmo vertical.

**Header de sección** — eyebrow + título + subhead:
- **Eyebrow** = TEXTO PLANO (no pastilla): `text-sm font-semibold uppercase tracking-[2px] text-[var(--color-text-faint)]`.
- **H2 display**: `font-[family-name:var(--font-display)] text-[38px] font-extrabold tracking-[-0.76px] text-[color:var(--color-text-strong)]`.
- **Subhead**: `text-lg leading-[1.55] text-[var(--color-text-muted)]`.

**Card**: `rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-7`. Destacada (PRO): borde `--color-primary` + `--shadow-lg`.

**Grids**: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6` (cards), `md:grid-cols-2` (pares), `md:grid-cols-4` (footer). Tarjetas `w-full` (el grid manda el ancho).

**Uso de los verdes de marca** (clave para no perder branding):
| Token | Uso | NUNCA |
|---|---|---|
| `--color-primary` (#ccff00 lima) | fondos, dots, día activo, fills de acento | como TEXTO sobre claro (ilegible) |
| `--color-primary-deep` (#b2e000) | verde legible como TEXTO: eyebrows de fila, links, estrellas, énfasis numérico | — |
| `--color-primary-soft` (#f4ffcc) | tintes de FONDO: icon-boxes, pills, gradientes de stage | — |
| **icono SOBRE `--color-primary-soft`** | **SIEMPRE `--color-text-strong` (onyx/NEGRO)** — los iconos en cajas lima-soft van en negro, no en verde (exemplar: el badge "SIKU AI" del Hero lleva icono + texto en onyx) | **`--color-primary-deep` (verde) encima de soft** |
| `--color-on-primary` (#1a1c1d) | texto/icono SOBRE fondo lima | — |
| `font-display` (Montserrat) | titulares + números | body largo |
| `font-body` (Inter) | body | titulares |

## 14. Figma (AI-generado) → token: mapa de normalización

> El Figma de TrainingView está **generado por AI** y trae *drift* (colores off-brand, hex
> sueltos). Al importar (`get_design_context`): se clava **layout/spacing/copy**, pero
> color/tipo/radio **SIEMPRE** se normalizan a este mapa. Nunca pegar hex crudo, nunca crear
> token. Si todos normalizamos igual → branding coherente. (Mecánica: `docs/DESIGN_IMPORT_GUIDE.md` §5.1.)

| Hex del Figma (drift) | Token de marca |
|---|---|
| `#1a1c1d` | `--color-text-strong` (titulares, números, botón sólido, avatares carbón) |
| `#5b5d62` `#52555a` `#383d42` `#666b73` | `--color-text` / `--color-text-muted` |
| `#8a8e94` `#6b6f76` | `--color-text-faint` / `--color-text-muted` |
| `#ccff00` `#cf0` | `--color-primary` (fills/acentos, NUNCA texto sobre claro) |
| **`#7d9f00` `#5c7300` `#526600` (OLIVA = drift)** | **`--color-primary-deep`** (verde de marca legible — NO usar el oliva) |
| `#b2e000` | `--color-primary-deep` |
| `#f8ffd6` `#f4ffcc` `#f3f7e1` `#f7ffd5` | `--color-primary-soft` |
| `rgba(204,255,0,.18–.2)` | `color-mix(in oklch, var(--color-primary) N%, transparent)` |
| `#ffffff` | `--color-surface` |
| `#f9f9fb` `#fbfbfc` | `--color-bg` |
| `#f5f3f3` `#f5f5f3` `#f6f6f7` `#fafaf9` | `--color-surface-muted` |
| `#efeff1` | `--color-surface-inset` |
| `#e0e0e5` `#ececea` `#e6e5e3` `#e8e8ea` `#e2e8d9` | `--color-border` |
| sombras `rgba(...)` | `--shadow-md` / `--shadow-lg` |
| radios `8/12/16` | `--radius-md/lg/xl` · `pill` → `--radius-pill` |
| radios `10/18/20/24/28` (sin token) | el token de radio MÁS CERCANO (no crear token) |

---

## 15. References

- [`app/globals.css`](../../app/globals.css) — runtime CSS variables (`@theme` block).
- [`lib/theme/themes.ts`](../../lib/theme/themes.ts) — 19 brand themes.
- [`shared/design/tokens/`](./tokens/) — TS source of truth for tokens.
- [`shared/analytics/`](../analytics/) — event registry (pending PR #5).
- [`shared/ui/`](../ui/) — primitive components (pending PR #4).
- [`docs/BRAND_SYSTEM.md`](../../docs/BRAND_SYSTEM.md) — brand design rationale.
- [`docs/THEME_TOKEN_COMPLIANCE.md`](../../docs/THEME_TOKEN_COMPLIANCE.md) — what the audit script enforces.

---

## 16. Changelog

| Date | PR | Change |
|---|---|---|
| 2026-05-20 | #1 | Initial DESIGN.md scaffold. Added motion + z-index CSS variables to `globals.css`. Created TS token barrel under `shared/design/tokens/`. |
