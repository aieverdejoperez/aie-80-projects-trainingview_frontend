# R001 Lote 1.A — Pricing Mini-Dossier (TrainingView)

**Versión:** 1.0 · **Fecha:** 2026-04-25 · **Owner:** Frontend (Next.js 15 App Router) · **Fase:** 2.A
**Fuentes consultadas:**
- Figma fileKey `YYxnM1ZL3VM9VXW3c0NPYj`, página `R001 A R007` (id `8214:7298`).
- `frontend/docs/R001_DOSSIER_DOCS.md` (sección 3 R001.C002 + R001.C011/C012/C013/C014 — Q&A old D-15-058 ya volcada).
- `TrainingView_Config.xlsx` hoja **`Plan_Features`** (187 filas × 15 cols, 12 SKUs canónicos columnas D-O).
- `CLAUDE.md` §6 — RN 12 SKUs canónicos · `Preguntas_Skills_old.docx` D-15-058 (referenciada vía dossier).
- `TrainingView_SQL.sql` **NO encontrado en disco** (el archivo no está en project root; sólo existe la referencia en el dossier de documentación). Precios canónicos tomados del dossier (Q&A old).

> **AVISO MAYOR — DIVERGENCIA FIGMA vs. SSoT.** El Figma actual de los 5 frames Lote 1.A **NO respeta la canonical de 12 SKUs ni los precios** que dictan Q&A old + CLAUDE.md §6. Los frames muestran modelo `Free / Pro / Elite` simplificado por segmento con precios distintos. Hay que decidir formalmente con `/ui-ux-pro-max` si se rediseña el Figma para alinearlo con los 12 SKUs o si se actualiza la canonical. **Por defecto el frontend implementa la canonical (12 SKUs)** según jerarquía CLAUDE.md §3 (Q&A old > Figma) — los precios y nombres del Figma son referencia visual del layout, NO la fuente de precios. Bloqueante: **OQ-LOTE1A-001**.

---

## 1. Resumen ejecutivo

### 1.1 12 SKUs canónicos (CLAUDE.md §6 + Q&A old D-15-058)

| # | code | tab segmento | mensual € | anual € (≈ −17 %) | features count | Recomendado |
|---|---|---|---:|---:|---:|---|
| 1 | `free` | Deportistas | 0 | 0 | base 6 | — |
| 2 | `athlete_basic` | Deportistas | 9,95 | 99 | 7 | — |
| 3 | `athlete_premium` | Deportistas | 19,95 | 199 | 7+ | ✅ Más popular |
| 4 | `coach_basic` | Entrenadores | 29,95 | 299 | 5 | — |
| 5 | `coach_pro` | Entrenadores | 49,95 | 499 | 8 | ✅ Mejor valor |
| 6 | `coach_elite` | Entrenadores | 79,95 | 799 | 8+ | — |
| 7 | `health_pro` | Salud | 29,95 | 299 | 12 | ✅ Plan único MVP |
| 8 | `club_basic` | Clubs/Centros | 49,95 | 499 | 6 | — |
| 9 | `club_premium` | Clubs/Centros | 99,95 | 999 | 10 | ✅ Recomendado |
| 10 | `club_elite` | Clubs/Centros | 199,95 | 1999 | 10+ | — |
| 11 | `center_basic` | Clubs/Centros | 49,95 | 499 | 6 | — |
| 12 | `center_premium` | Clubs/Centros | 99,95 | 999 | 10+ | ✅ Recomendado |

**`center_elite` NO existe.** Total: Deportistas 3 · Entrenadores 3 · Salud 1 · Clubs/Centros 5 = **12 SKUs**.

### 1.2 Tabs `PricingTabsBar` (literal Figma C012/C013/C014)

| Index | Slug | Label literal | SKUs |
|---|---|---|---:|
| 0 | `athlete` | **Deportistas** | 3 |
| 1 | `coach` | **Entrenadores** | 3 |
| 2 | `org` | **Clubs y Centros** | 5 |
| 3 | `health` | **Profesionales Salud** | 1 |

Default tab = `athlete`. Tabs renderizan dentro del Hero `PHero` debajo del subtítulo, no flotantes (frame Tabs `880×48` con 4 botones `215×36` gap 0).

### 1.3 Toggle billing `PricingMonthlyAnnualToggle`

- Container `360×52` radius 26 · padding 6.
- Botón `Mensual` 160×40 · botón `Anual` 180×40 con badge `−17%` (37×18 pill).
- **Badge label literal en C002 Hero:** «`-17%`» (en C002 Hero del Figma) y subtexto FAQ literal: «*Pagas 12 meses por anticipado y obtienes 17% de descuento (≈ 2 meses gratis). IVA incluido.*»
- Estado default = `Mensual` activo. Al activar `Anual` → badge visible + recálculo precios `/mes (anual)`.

### 1.4 Plan destacado (badge `MÁS POPULAR` 105×28)

- Atleta: `athlete_premium` («Pro» en Figma C002 — ⚠️ rename canonical).
- Entrenadores: `coach_pro` (frame C012 confirma badge en card central).
- Salud: `health_pro` (badge `PLAN ÚNICO MVP` 121×28).
- Clubs/Centros: `club_premium` (frame C014 muestra badge en `Pl-Business`, central).

---

## 2. Spec por frame

### 2.1 R001.C002 — Pricing/Default (Atleta)

| Campo | Valor |
|---|---|
| Figma node ID canonical | `8454:10` |
| Legacy node ID | `6238:14` (mapeo previo) |
| Dimensiones | **1440×4400** (página completa scroll, NO 1732 que cita el dossier viejo) |
| URL | `/{locale}/pricing` SSG + ISR 1h |
| Page ID | `PAGE-R001.C002-pricing-default` |

**Estructura top-level (Y absoluto dentro del frame):**

| Y | Sección | Frame ID | Tamaño | Componente |
|---:|---|---|---|---|
| 0 | LandingHeader | `8458:272` | 1440×72 | `CMP-NAV-LandingHeader` |
| 72 | PHero (kicker + H1 + sub + Toggle) | `8458:288` | 1440×360 | `CMP-R001.C002-PHero` |
| 432 | PCards (3 columnas) | `8458:299` | 1440×900 | `CMP-R001.C002-PricingCardsGrid` |
| 1332 | Addons (5 cards) | `8458:409` | 1440×680 | `CMP-R001.C002-AddonsGrid` |
| 2012 | CmpTease (CTA «Ver tabla comparativa ↓») | `8458:465` | 1440×180 | `CMP-R001.C002-ComparatorTease` |
| 2192 | FAQ (5 items inline) | `8458:469` | 1440×680 | `CMP-R001.C002-PricingFAQ` |
| 2872 | LandingFooter | `8458:497` | 1440×460 | `CMP-NAV-LandingFooter` |

> ⚠️ **AUSENCIA en Figma C002:** NO hay `PricingTabsBar` visible en el frame Default. Las 4 tabs aparecen sólo en C012/C013/C014. Bug de diseño o convención Figma "una tab = un frame separado". **Decisión canonical:** la tab bar SÍ se renderiza en el frame Default (CLAUDE.md §6 lo dicta: «R001.C002 Pricing = 4 tabs»). Implementar bar `PricingTabsBar` reusando el componente extraído de C012/C013/C014. → **OQ-LOTE1A-002**.

**Copy literal Hero (`PHero`):**
- Kicker: «**Precios simples · sin sorpresas**» (`text-[11px]` tracking-wide upper) — frame `8458:289`.
- H1: «**3 planes universales. Paga solo lo que necesitas.**» (`text-[44px] leading-[1.45]` Inter Bold) — frame `8458:290`.
  - ⚠️ **CONFLICTO:** «3 planes universales» implica modelo Free/Pro/Elite cross-segmento, NO los 12 SKUs canónicos. Canonical Q&A old → reemplazar por «**Encuentra el plan que se adapta a ti.**» (genérico) o variante per-tab.
- Subtítulo: «*Empieza gratis. Escala con add-ons modulares cuando los necesites. IVA incluido. Cancela cuando quieras.*» — `text-[14px] text-muted` line-height 26.
  - ⚠️ Add-ons modulares **diferidos post-MVP** (CLAUDE.md §6). El Figma muestra módulo Addons (`8458:409`) pero canonical lo descarta. Decisión: **ocultar Addons en MVP**. → **OQ-LOTE1A-003**.
- Toggle: «**Mensual**» / «**Anual**» + badge «**-17%**».

**Copy literal cards (3 PricingCards en grid 3×1, gap 24px, card 410×720):**

| Card | code canonical | Nombre Figma | Subtítulo | Precio Figma | Precio canonical | CTA Figma | CTA canonical | Features Figma (literal ✓) |
|---|---|---|---|---:|---:|---|---|---|
| `Pl-Free` (`8458:301`) | `free` | **Free** | «Para empezar a entrenar y conectar.» | €0 «siempre» | €0 | «Crea tu cuenta →» | «Empezar gratis» → `/register?plan=free` | 1 deporte activo · Calendario y registro de actividades · Conexión con Garmin/Strava · Red social básica · Hasta 100 actividades/año · Soporte por email |
| `Pl-Pro` (`8458:334`) [`MÁS POPULAR`] | `athlete_basic` ⚠️ | **Pro** | «Para deportistas que entrenan en serio.» | €9,95/mes (anual) | 9,95 m / 99 a | «Empieza Pro →» | «Empezar Athlete Basic» → `/register?plan=athlete_basic` | Todos los deportes · SIKU AI · 100 generaciones/mes · Performance Analytics completo · Sin límite de actividades · Train-Link Marketplace · Exportación FIT/CSV · Soporte prioritario |
| `Pl-Elite` (`8458:373`) | `athlete_premium` ⚠️ | **Elite** | «Para profesionales y atletas avanzados.» | €19,95/mes (anual) | 19,95 m / 199 a | «Empieza Elite →» | «Empezar Athlete Premium» → `/register?plan=athlete_premium` | Todo lo de Pro + · SIKU AI ilimitado · Análisis predictivo de carga · Integración Zwift + Apple Health · Multi-perfil sin límite · API personal + Webhooks · Onboarding personalizado |

⚠️ **Renombrado canonical (mapping front).** Pro → `athlete_basic`. Elite → `athlete_premium`. Mantener `display_name` Pro/Elite si negocio lo prefiere, pero `code` interno = canonical (para casar con `Plan_Features` xlsx).

**Addons module (DIFERIDO post-MVP — flag `NEXT_PUBLIC_PRICING_ADDONS=false`):**
- Header H2: «**Suma capacidades cuando las necesites**» / kicker «**Add-ons modulares**» / sub «*Activa packs específicos sobre tu plan base. Cancelables en cualquier momento.*»
- 5 cards 244×316 gap 20:
  1. 🎯 **Coach Pack** «Gestión de cartera de atletas + Train-Link Pro + facturación.» **+€19/mes**
  2. 🏛️ **Club Pack** «Gestión de equipos + cuotas + reporting agregado multi-equipo.» **+€29/mes**
  3. 🩺 **Health Pack** «KYC verificado + RGPD Art. 9 + AES-256 + facturación profesional.» **+€15/mes**
  4. 🤖 **SIKU Extra** «+500 generaciones IA/mes adicionales sobre tu cuota base.» **+€9/mes**
  5. 🛒 **Train-Link Pro** «Comisión reducida 3% + perfil destacado + analytics ventas.» **+€12/mes**

**Comparator tease:** H2 «**¿Necesitas comparar planes en detalle?**» + Btn `CB` 280×48 «Ver tabla comparativa ↓» → scroll-anchor a `#comparator` (cargar lazy `PricingComparator` desde `Plan_Features` xlsx, 187 rows × 15 cols).

**FAQ inline (5 items 880×72 acordeón, gap 12 entre items):**

| ID | Pregunta literal | Respuesta literal |
|---|---|---|
| `FAQ-PR-001` | «¿Necesito tarjeta para empezar?» | «No. El plan Free no requiere tarjeta. Para Pro/Elite hay 14 días de prueba sin cargo.» |
| `FAQ-PR-002` | «¿Cómo funciona el descuento anual?» | «Pagas 12 meses por anticipado y obtienes 17% de descuento (≈ 2 meses gratis). IVA incluido.» |
| `FAQ-PR-003` | «¿Puedo cambiar de plan?» | «Sí. Upgrade inmediato con prorrateo. Downgrade al final del periodo facturado.» |
| `FAQ-PR-004` | «¿Qué pasa si cancelo?» | «Tus datos se conservan 90 días. Puedes reactivar sin perder histórico. Después se anonimizan según RGPD.» |
| `FAQ-PR-005` | «¿Hay descuentos para clubs/educación?» | «Sí. Contacta para volúmenes >50 cuentas o instituciones educativas/federativas.» |

> Dossier viejo cita 6 preguntas; Figma C002 muestra **5**. Falta «¿Los precios incluyen IVA?» — está fundida en FAQ-PR-002. → **OQ-LOTE1A-004**.

**Tokens visuales (extraídos de medidas Figma + tokens canónicos CLAUDE.md §5):**

```css
/* PricingCard */
--pricing-card-w: 410px;
--pricing-card-h: 720px;
--pricing-card-gap: 24px;          /* 1280 = 410*3 + 24*2 + 10? → real: gap 12 (PCards.PG width 1280, 3 cards 410 = 1230, /2 = 50 between... revisar implementación) */
--pricing-card-padding: 32px;
--pricing-card-radius: var(--radius-xl);   /* 16px */
--pricing-card-bg: var(--color-surface);
--pricing-card-border: 1px solid var(--color-border);

/* Featured card */
--pricing-card-featured-border: 2px solid var(--color-primary);   /* navy #1e3575 */
--pricing-card-featured-shadow: var(--shadow-lg);
--pricing-card-featured-scale: 1.02;

/* Badge MÁS POPULAR */
--pricing-badge-popular-bg: var(--color-primary);
--pricing-badge-popular-color: #fff;
--pricing-badge-popular-h: 28px;
--pricing-badge-popular-radius: 14px;
--pricing-badge-popular-text: 11px / 1 / Inter SemiBold uppercase tracking-[0.08em];

/* Tipografía dentro de la card */
--pricing-name: 22px / 29px / Inter SemiBold;      /* "Free" "Pro" "Elite" */
--pricing-tagline: 14px / 16px / Inter Regular text-muted;
--pricing-price-amount: 44px / 68px / Inter Bold;  /* "9,95" "0" "19,95" */
--pricing-price-currency: 22px / 29px;             /* "€" prefix */
--pricing-price-suffix: 13px / 16px text-muted;    /* "/mes (anual)" "siempre" */
--pricing-cta-h: 48px;
--pricing-feature-row: 28px line + 5.5px check offset + 23px gap → row 28px;
--pricing-check-color: var(--color-accent);        /* teal #0D9488 */
--pricing-divider: 1px var(--color-border-muted);
```

**Flujos:**
- `FLW-R001.C002-tab-athlete` (default mount) → `GET /api/v1/public/plans?segment=athlete`.
- `FLW-R001.C002-tab-coach` → switching tab → `R001.C012` route.
- `FLW-R001.C002-tab-health` → `R001.C013`.
- `FLW-R001.C002-tab-org` → `R001.C014`.
- `FLW-R001.C002-toggle-billing` → recompute precios + persist `interval` en sessionStorage.
- `FLW-R001.C002-cta-free` → `/register?plan=free&interval=monthly`.
- `FLW-R001.C002-cta-pro` → `/register?plan=athlete_basic&interval={mo|annual}`.
- `FLW-R001.C002-cta-elite` → `/register?plan=athlete_premium&interval={mo|annual}`.
- `FLW-R001.C002-card-hover` (desktop pointer:fine, delay 180ms) → tooltip popup → ver R001.C011.

---

### 2.2 R001.C011 — Pricing/CardTooltipState

| Campo | Valor |
|---|---|
| Figma node ID canonical | `8454:46` (✅ extracción confirmada) |
| Legacy node ID | `6238:17` (mapeo previo) |
| Dimensiones | **1440×900** (NO 1244 como decía el enunciado del Lote — el frame es overlay aislado a 900px) |
| Trigger | desktop only `pointer:fine`, hover delay 180ms tras mouseenter, fade-out 200ms al mouseout |
| Keyboard equivalent | `focus-visible` en card → tooltip aparece, ESC cierra (WCAG 2.1.1) |

**Estructura:**

| Y | Sección | Frame ID | Notas |
|---:|---|---|---|
| 0 | miniHeader | `8465:171` | 1440×56 — variante reducida del header (logo 28px, ES dropdown, Login + Empieza gratis 110+130 W) |
| 56 | Hm (Hero mini) | `8465:181` | 1440×200 — kicker + H1 |
| 256 | CS (3 cards placeholder) | `8465:184` | 1440×564 — 3 cards 410×500 vacías (Feature 1..6 lorem) — son **placeholders sólo para mostrar el contexto del tooltip** |
| 900 | Tooltip overlay | `8465:272` | **320×180** — el tooltip real |
| 1091 | ar (arrow tail) | `8465:278` | 22.6×22.6 — flechita rotada 45° apuntando a la card |

> Este frame es un **mock de estado**, no una página implementable. Sólo el `Tooltip` (`8465:272` 320×180) es el componente nuevo a extraer.

**Componente `PricingPlanTooltip`:**

```
container: 320×180 · radius 12 · bg surface elevated · shadow-lg · padding 16-20
arrow tail: 22.6×22.6 rotated 45° · same bg · positioned bottom-center
```

**Copy literal del tooltip ejemplo (estado SIKU AI):**
- Tag pill (53×20, radius 10): «**SIKU AI**» (`text-[10px]` SemiBold uppercase, bg navy 10% alpha, color navy)
- Title (`text-[15px]` SemiBold): «**100 generaciones / mes**»
- Body (`text-[12px]` line-20 muted): «*Ej: 25 planes semanales de triatlón completos, 50 sesiones sueltas, o un macro de 12 semanas. Reseteo el 1 de cada mes.*»
- Link (`text-[12px]` accent teal): «**Aprende más sobre SIKU →**»

**Props sugeridas:**

```ts
interface PricingPlanTooltipProps {
  category: 'siku-ai' | 'train-link' | 'integrations' | 'support' | 'analytics';
  categoryLabel: string;        // "SIKU AI"
  title: string;                // "100 generaciones / mes"
  body: string;                 // ejemplo de uso
  learnMoreHref?: string;       // /soporte/siku-ai
  position?: 'top'|'right'|'bottom'|'left';
  delayMs?: number;             // 180 default
}
```

**Flujo:** `FLW-R001.C002-card-hover` → activa tooltip contextual sobre cada feature row de cada card. Estado se documenta en `R001.C011`, NO es página. ⚠️ Este frame es **referencia de estado, NO ruta**. No tiene URL propia.

---

### 2.3 R001.C012 — Pricing/TabEntrenadores

| Campo | Valor |
|---|---|
| Figma node ID canonical | `8454:50` |
| Legacy node ID | `7164:2` |
| Dimensiones | **1440×2152** |
| URL | `/{locale}/pricing?segment=coach` (mismo route que C002 con segment-state) |

**Estructura top-level (Y absoluto):**

| Y | Sección | Frame ID | Tamaño | Notas |
|---:|---|---|---|---|
| 0 | LandingHeader | `8464:181` | 1440×72 | igual que C002 |
| 72 | PHero (kicker + H1 + sub + Tabs) | `8464:197` | 1440×360 | tabs visibles aquí |
| 432 | PCards (3 cards 410×720) | `8464:210` | 1440×880 | grid 3 cols, badge en central |
| 1312 | FN (footnote info comisión) | `8464:323` | 1440×140 | banda info |
| 1452 | CTA «Solicita demo» | `8464:327` | 1440×240 | sección final pre-footer |
| 1692 | LandingFooter | `8464:332` | 1440×460 | reducido (sin redes sociales en este frame) |

**Copy literal Hero:**
- Kicker: «**PARA ENTRENADORES**» (uppercase tracking-wide).
- H1: «**Planes para entrenadores profesionales**» (`text-[44px]` line-128 width 1100).
- Subtítulo: «*Gestiona tu cartera de atletas, monetiza con Train-Link y aprovecha SIKU AI Pro para acelerar tus programas.*»
- **Tabs bar** `880×48` radius 24 padding 6 dentro del Hero, 4 tabs `215×36` cada una:
  - `T-0` Deportistas (inactiva)
  - `T-1` **Entrenadores** (activa)
  - `T-2` Clubs y Centros (inactiva)
  - `T-3` Profesionales Salud (inactiva)

**Copy literal cards (3 cards 410×720, gap 24, dentro de PG 1280×720):**

| Card | code canonical | Nombre Figma | Subtítulo | Precio Figma | Precio canonical | CTA Figma | CTA canonical | Features Figma |
|---|---|---|---|---:|---:|---|---|---|
| `Pl-Coach Free` (`8464:212`) | `free` (rol coach) ⚠️ | **Coach Free** | «Empieza con tus primeros atletas.» | €0 «siempre» | €0 | «Empezar gratis →» | «Empezar gratis» → `/register?plan=free&intent=coach` | Hasta 3 atletas activos · Calendario compartido · Editor básico de sesiones · SIKU AI · 30/mes · Comisión Train-Link 8% |
| `Pl-Coach Pro` [`MÁS POPULAR`] (`8464:242`) | `coach_basic` ó `coach_pro` ⚠️ | **Coach Pro** | «Escala tu negocio sin techo.» | €29,95/mes (anual) | 29,95 (=`coach_basic`) ó 49,95 (=`coach_pro`) | «Empezar Coach Pro →» | «Empezar Coach Pro» → `/register?plan=coach_pro&interval=…` | Atletas ilimitados · Train-Link Marketplace activo · SIKU AI Pro · 500/mes · Editor avanzado + plantillas · Stripe Connect (KYB) · Performance dashboard · Facturación automatizada · Comisión Train-Link 5% |
| `Pl-Coach Elite` (`8464:284`) | `coach_elite` | **Coach Elite** | «Para entrenadores high-end y equipos.» | €79,95/mes (anual) | 79,95 m / 799 a | «Empezar Coach Elite →» | «Empezar Coach Elite» → `/register?plan=coach_elite` | Todo Pro + · Multi-coach (sub-cuentas) · SIKU AI ilimitado · API personal + Webhooks · Analytics avanzados ventas · Onboarding 1:1 · Comisión Train-Link 3% · Soporte priority +canal |

⚠️ **CONFLICTO MAYOR — 3 SKUs en Coach pero Figma muestra el 1º como `Coach Free` €0.**
- Q&A old D-15-058 + dossier líneas 142-147 + `Plan_Features` xlsx columnas G-H-I = **`coach_basic 29,95` + `coach_pro 49,95` + `coach_elite 79,95`** (3 SKUs DE PAGO, NO Free).
- Figma muestra `Coach Free €0` + `Coach Pro €29,95` + `Coach Elite €79,95` → falta `coach_pro` €49,95 y aparece un `Coach Free` que NO existe en SQL/xlsx canonical.
- **Resolución provisional canonical (CLAUDE.md §3 jerarquía):** mostrar 3 SKUs `coach_basic 29,95` + `coach_pro 49,95` [Mejor valor] + `coach_elite 79,95`. La card "Coach Free" del Figma se descarta. → **OQ-LOTE1A-005** (decisión negocio).

**Footnote info (`FN`):**
- Texto literal: «*Comisión TrainingView 5% (3% en Elite) + Stripe 1,5% + 0,25€ por transacción Train-Link. IVA no incluido para B2B.*»

**CTA final:**
- H2: «**¿Quieres ver una demo personalizada?**»
- Sub: «*Te explicamos cómo TrainingView se adapta a tu modelo de negocio.*»
- Btn primary 220×52 «**Solicita una demo**» → `/contact?reason=demo&source=pricing_coach`.

**Flujos:**
- `FLW-R001.C012-cta-coach-pro` → `/register?plan=coach_pro&intent=coach`.
- `FLW-R001.C012-cta-coach-elite` → `/register?plan=coach_elite&intent=coach`.
- `FLW-R001.C012-cta-demo` → `/contact?reason=demo&source=pricing_coach`.
- Tab switch a otro segmento → reusa el mismo route con segment param.

---

### 2.4 R001.C013 — Pricing/TabSalud

| Campo | Valor |
|---|---|
| Figma node ID canonical | `8454:54` |
| Legacy node ID | `7165:2` |
| Dimensiones | **1440×2152** |
| URL | `/{locale}/pricing?segment=health` |

**Estructura top-level:** idéntica a C012 (Header → PHero+Tabs → PCards → FN → CTA → Footer) excepto:
- PCards **muestra 1 sola card centrada `600×720`** en lugar de grid 3-col → usa frame `PG` 600×720 con `Pl-Health Pro` 600×720.

**Copy literal Hero:**
- Kicker: «**PARA PROFESIONALES DE SALUD**».
- H1: «**Health Pro · KYC verificado · RGPD Art. 9**».
- Subtítulo: «*Plan único especializado para fisios, nutricionistas, psicólogos, médicos del deporte y podólogos. Cumplimiento RGPD Art. 9 garantizado.*»
- Tabs bar idéntica a C012 con `T-3` Profesionales Salud activa.

**Copy literal card única `Pl-Health Pro` (600×720, badge `PLAN ÚNICO MVP` 121×28):**

| Campo | Valor |
|---|---|
| Badge | «**PLAN ÚNICO MVP**» |
| Nombre | «**Health Pro**» |
| Subtítulo | «Plan especializado salud deportiva.» |
| Precio Figma | **€49,95/mes (anual)** |
| Precio canonical | **€29,95/mes · €299/año** (Q&A old D-15-058 + dossier línea 144) |
| CTA Figma | «**Empezar Health Pro →**» (536×48) |
| CTA canonical | «Empezar Health Pro» → `/register?plan=health_pro&intent=health_professional` (KYC obligatorio post-onboarding) |

⚠️ **CONFLICTO PRECIO MAYOR:** Figma €49,95 vs Q&A old €29,95. Diferencia +20 € (+67 %). Decisión bloqueante para implementar. → **OQ-LOTE1A-006**.

**Features (12 ✓ literal):**
1. Pacientes-deportistas ilimitados
2. Acceso a datos atléticos compartidos
3. Notas clínicas cifradas AES-256
4. Cumplimiento RGPD Art. 9
5. KYC + verificación titulación
6. Train-Link Health (perfil destacado)
7. Facturación profesional
8. Calendario citas integrado
9. Recetas/planes nutricionales
10. Cumplimiento AEPD
11. Backup diario cifrado
12. Soporte priority

**Footnote info:** «*KYC obligatorio: titulación oficial + ID + registro profesional. Activación 24-72h. Onboarding 1:1 incluido.*»

**Flujos:**
- `FLW-R001.C013-cta-health-pro` → `/register?plan=health_pro&intent=health_professional` → KYC banner post-onboarding.
- `FLW-R001.C013-cta-demo` → `/contact?reason=demo&source=pricing_health`.

---

### 2.5 R001.C014 — Pricing/TabClubsCentros

| Campo | Valor |
|---|---|
| Figma node ID canonical | `8454:58` (⚠️ legacy referenciado en enunciado original `7165:177` apunta a node distinto; ID canonical correcto = `8454:58`) |
| Legacy node ID | `7165:177` (NO verificable; el enunciado proporcionó este pero el canonical actual es `8454:58`) |
| Dimensiones | **1440×2152** (NO 2272 como decía el enunciado — el frame se simplificó al modelo de 3 cards) |
| URL | `/{locale}/pricing?segment=org` |

**Estructura top-level:** idéntica a C012/C013 (Header → PHero+Tabs → PCards 3-col → FN → CTA → Footer).

**Copy literal Hero:**
- Kicker: «**PARA CLUBS Y CENTROS**».
- H1: «**Planes para clubs deportivos y centros**».
- Subtítulo: «*Gestiona equipos, temporadas, cuotas y reporting agregado. ROI claro: <2h/mes de gestión por equipo.*»
- Tabs bar con `T-2` Clubs y Centros activa.

**Copy literal cards (3 cards 410×720 — ⚠️ Figma muestra **3**, no 5 como dicta CLAUDE.md §6):**

| Card | code canonical | Nombre Figma | Subtítulo | Precio Figma | Precio canonical | CTA Figma | Features Figma (literal ✓) |
|---|---|---|---|---:|---:|---|---|
| `Pl-Starter` (`8464:527`) | `club_basic`/`center_basic` ⚠️ | **Starter** | «Para clubs pequeños y centros locales.» | €99/mes (anual) | 49,95 m / 499 a | «Empezar Starter →» | Hasta 50 socios activos · 1 sede / 1 equipo · Cuotas y pagos automatizados · Reporting básico · Soporte email · Comisión TV 5% |
| `Pl-Business` (`8464:560`) [`MÁS POPULAR`] | `club_premium`/`center_premium` ⚠️ | **Business** | «Para clubs medianos y multi-equipo.» | €249/mes (anual) | 99,95 m / 999 a (club_premium) | «Empezar Business →» | Hasta 500 socios activos · Multi-sede + multi-equipo · Cuotas escalables + descuentos familia · Reporting avanzado por equipo · Comunicación masiva (email + push) · Booking instalaciones · SIKU AI compartido · Stripe Connect (KYB completo) · Soporte prioritario · Comisión TV 4% |
| `Pl-Enterprise` (`8464:608`) | `club_elite` | **Enterprise** | «Federaciones y grandes centros.» | **€A medida** | 199,95 m / 1999 a | «Hablemos →» → `/contact?reason=enterprise&source=pricing_clubs` | Socios ilimitados · Multi-tenant (federación) · SLA 99,95% uptime · API personal + Webhooks · Onboarding dedicado 4 semanas · Account Manager asignado · Personalización white-label · Integración SSO/SAML · Comisión TV 3% (negociable) · Auditoría seguridad anual |

⚠️ **CONFLICTO ESTRUCTURAL MAYOR — 3 cards Figma vs 5 SKUs canonical:**
- Q&A old + CLAUDE.md §6: **5 SKUs Clubs/Centros**: `club_basic 49,95` · `club_premium 99,95` · `club_elite 199,95` · `center_basic 49,95` · `center_premium 99,95`.
- Figma muestra **3 SKUs simplificados**: `Starter 99` · `Business 249` · `Enterprise A medida`. Los 5 SKUs canonical están colapsados arbitrariamente en 3 con precios distintos. Ningún precio del Figma coincide con canonical.
- Tampoco distingue `club_*` de `center_*`. Falta una sub-tab «Club | Center» o similar para mostrar 3+2 separadamente.
- **Resolución provisional canonical:** implementar **5 cards** según Q&A old, o introducir sub-tabs «Clubs» (3 SKUs) / «Centros» (2 SKUs). Bloqueante. → **OQ-LOTE1A-007**.

**Footnote info:** «*Comisión TrainingView 4% (3% Enterprise) sobre transacciones de cuotas y servicios. ROI calculator disponible bajo demanda.*»

**CTA final:** idéntica a C012/C013 — «**¿Quieres ver una demo personalizada?**» / «*Te explicamos cómo TrainingView se adapta a tu modelo de negocio.*» / Btn «Solicita una demo» → `/contact?reason=demo&source=pricing_org`.

**Flujos:**
- `FLW-R001.C014-cta-starter` → `/register?plan=club_basic&intent=business_owner`.
- `FLW-R001.C014-cta-business` → `/register?plan=club_premium&intent=business_owner`.
- `FLW-R001.C014-cta-enterprise` → `/contact?reason=enterprise&source=pricing_clubs`.
- `FLW-R001.C014-cta-demo` → `/contact?reason=demo&source=pricing_org`.

---

## 3. Tabla maestra — 12 SKUs canónicos para implementación

> Esta tabla es **fuente de verdad para el front** (Q&A old + CLAUDE.md §6 + `Plan_Features` xlsx). El Figma referencia layout, NO precios.

| code | display_name | tab | price_monthly_eur | price_annual_eur | featured | CTA label | CTA href | features (top 5 literal) |
|---|---|---|---:|---:|:-:|---|---|---|
| `free` | Free | `athlete` | 0 | 0 | — | Empezar gratis | `/register?plan=free` | 1 deporte activo · Calendario y registro · Garmin/Strava · Red social básica · Hasta 100 actividades/año |
| `athlete_basic` | Athlete Basic (Pro) | `athlete` | 9,95 | 99 | — | Empezar Athlete Basic | `/register?plan=athlete_basic` | Todos los deportes · SIKU AI 100/mes · Performance Analytics · Sin límite actividades · Train-Link Marketplace |
| `athlete_premium` | Athlete Premium (Elite) | `athlete` | 19,95 | 199 | ✅ Más popular | Empezar Athlete Premium | `/register?plan=athlete_premium` | Todo Basic + · SIKU AI ilimitado · Análisis predictivo carga · Zwift + Apple Health · API personal + Webhooks |
| `coach_basic` | Coach Basic | `coach` | 29,95 | 299 | — | Empezar Coach Basic | `/register?plan=coach_basic&intent=coach` | Hasta 10 atletas · Editor básico · SIKU AI Coach 100/mes · Calendario compartido · Comisión Train-Link 8% |
| `coach_pro` | Coach Pro | `coach` | 49,95 | 499 | ✅ Mejor valor | Empezar Coach Pro | `/register?plan=coach_pro&intent=coach` | Atletas ilimitados · SIKU AI Pro 500/mes · Editor avanzado · Stripe Connect · Performance dashboard · Comisión 5% |
| `coach_elite` | Coach Elite | `coach` | 79,95 | 799 | — | Empezar Coach Elite | `/register?plan=coach_elite&intent=coach` | Todo Pro + · Multi-coach · SIKU AI ilimitado · API + Webhooks · Onboarding 1:1 · Comisión 3% |
| `health_pro` | Health Pro | `health` | 29,95 | 299 | ✅ Plan único MVP | Empezar Health Pro | `/register?plan=health_pro&intent=health_professional` | Pacientes ilimitados · AES-256 clínico · RGPD Art. 9 · KYC titulación · Train-Link Health |
| `club_basic` | Club Basic | `org` | 49,95 | 499 | — | Empezar Club Basic | `/register?plan=club_basic&intent=business_owner` | Hasta 50 socios · 1 sede · Cuotas automatizadas · Reporting básico · Comisión TV 5% |
| `club_premium` | Club Premium | `org` | 99,95 | 999 | ✅ Recomendado | Empezar Club Premium | `/register?plan=club_premium&intent=business_owner` | Hasta 500 socios · Multi-sede · Booking instalaciones · SIKU compartido · Stripe Connect · Comisión 4% |
| `club_elite` | Club Elite | `org` | 199,95 | 1999 | — | Hablemos | `/contact?reason=enterprise&source=pricing_clubs` | Socios ilimitados · Multi-tenant · SLA 99,95% · API + SSO/SAML · Account Manager · Comisión 3% |
| `center_basic` | Center Basic | `org` | 49,95 | 499 | — | Empezar Center Basic | `/register?plan=center_basic&intent=business_owner` | Hasta 100 socios · Booking básico · 1 profesional · Cuotas · Reporting básico |
| `center_premium` | Center Premium | `org` | 99,95 | 999 | ✅ Recomendado | Empezar Center Premium | `/register?plan=center_premium&intent=business_owner` | Booking completo · Socios + profesionales ilimitados · Aforo · Dashboard multi-equipo · Comisión TV 4% |

---

## 4. Componentes a implementar (prop signatures)

```ts
// frontend/components/marketing/pricing/PricingTabsBar.tsx
export interface PricingTabsBarProps {
  active: 'athlete' | 'coach' | 'org' | 'health';
  onChange: (tab: 'athlete' | 'coach' | 'org' | 'health') => void;
  className?: string;
}
// Layout: 880×48 radius 24 padding 6 · 4 tabs 215×36 each · gap 0
// Active tab: bg primary navy, color white. Inactive: bg transparent, color muted.

// frontend/components/marketing/pricing/PricingMonthlyAnnualToggle.tsx
export interface PricingMonthlyAnnualToggleProps {
  interval: 'monthly' | 'annual';
  onChange: (interval: 'monthly' | 'annual') => void;
  discountPercent?: number;     // default 17
  badgeLabel?: string;          // default "-17%"
}
// Layout: 360×52 radius 26 padding 6 · btn Mensual 160×40 · btn Anual 180×40 with badge

// frontend/components/marketing/pricing/PricingCard.tsx
export interface PricingCardProps {
  plan: PlanCanonical;          // import from lib/types/pricing
  interval: 'monthly' | 'annual';
  featured?: boolean;
  badgeLabel?: string;          // "MÁS POPULAR" | "RECOMENDADO" | "PLAN ÚNICO MVP" | "MEJOR VALOR"
  onCtaClick?: (plan: PlanCanonical) => void;
}
// Layout: 410×720 (single card 600×720) · radius xl · padding 32
// Featured: border 2px primary, scale 1.02, shadow-lg
// Internal: name (22px) · tagline (14px) · price (44px) · CTA (48px) · divider · features rows (28px each)

// frontend/components/marketing/pricing/PricingPlanTooltip.tsx
export interface PricingPlanTooltipProps {
  category: 'siku-ai' | 'train-link' | 'integrations' | 'support' | 'analytics' | 'compliance';
  categoryLabel: string;
  title: string;
  body: string;
  learnMoreHref?: string;
  position?: 'top' | 'right' | 'bottom' | 'left';
  delayMs?: number;             // default 180
}
// Layout: 320×180 radius 12 shadow-lg · arrow tail 22.6×22.6 rotated 45°
// Activation: pointer:fine + hover delay 180ms · keyboard focus-visible · ESC closes

// frontend/components/marketing/pricing/PricingFAQ.tsx
export interface PricingFAQItem {
  id: string;
  question: string;
  answer: string;
}
export interface PricingFAQProps {
  items: PricingFAQItem[];
  singleOpen?: boolean;  // default true
}
// Layout: 880 max-w · accordion item 880×72 · gap 12 entre items
// ARIA: aria-expanded, aria-controls, role="region"

// frontend/components/marketing/pricing/PricingComparator.tsx (DEFERIDO post-MVP, lazy)
export interface PricingComparatorProps {
  segment: 'athlete' | 'coach' | 'org' | 'health';
  features: PlanFeatureRow[];   // 187 rows × 12 plans desde Plan_Features xlsx
}

// frontend/lib/types/pricing.ts
export type PlanCode =
  | 'free' | 'athlete_basic' | 'athlete_premium'
  | 'coach_basic' | 'coach_pro' | 'coach_elite'
  | 'health_pro'
  | 'club_basic' | 'club_premium' | 'club_elite'
  | 'center_basic' | 'center_premium';

export type PlanSegment = 'athlete' | 'coach' | 'org' | 'health';

export interface PlanCanonical {
  code: PlanCode;
  displayName: string;
  segment: PlanSegment;
  priceMonthlyEur: number;      // 0 for free
  priceAnnualEur: number;       // ≈ price_monthly * 12 * (1 - 0.17)
  featured: boolean;
  badgeLabel?: string;
  ctaLabel: string;
  ctaHref: string;
  tagline: string;
  features: string[];           // top 6-12 strings literal
}

// frontend/lib/api/contracts/r001.contract.ts (extend)
import { z } from 'zod';
export const PublicPlansResponseSchema = z.object({
  plans: z.array(z.object({
    code: z.enum([...]),
    displayName: z.string(),
    segment: z.enum(['athlete', 'coach', 'org', 'health']),
    priceMonthlyEur: z.number().nonnegative(),
    priceAnnualEur: z.number().nonnegative(),
    featured: z.boolean(),
    badgeLabel: z.string().optional(),
    tagline: z.string(),
    features: z.array(z.string()).min(1),
  })).length(12),
});
// Endpoint: GET /api/v1/public/plans?segment={athlete|coach|org|health}
// Cache: CDN 1h
// Mock fixture: frontend/mocks/fixtures/r001/plans.json
```

**IDs canónicos a registrar en `frontend/docs/registry.json`:**

```
PAGE-R001.C002-pricing-default
CMP-R001.C002-PHero
CMP-R001.C002-PricingCardsGrid
CMP-R001.C002-PricingFAQ
CMP-R001.C002-AddonsGrid                 (deferido post-MVP)
CMP-R001.C002-ComparatorTease
CMP-R001.C002-PricingComparator          (deferido post-MVP)
CMP-MKT-PricingTabsBar                   (compartido C002/C012/C013/C014)
CMP-MKT-PricingMonthlyAnnualToggle       (compartido)
CMP-MKT-PricingCard                      (compartido)
CMP-MKT-PricingPlanTooltip               (R001.C011 estado)
CMP-NAV-LandingHeader
CMP-NAV-LandingFooter
API-GET-public-plans
DTO-PublicPlansResponse
MOCK-plans-athlete-success
MOCK-plans-coach-success
MOCK-plans-org-success
MOCK-plans-health-success
FLW-R001.C002-tab-{athlete|coach|org|health}
FLW-R001.C002-toggle-billing
FLW-R001.C002-cta-{free|athlete_basic|athlete_premium}
FLW-R001.C012-cta-{coach_basic|coach_pro|coach_elite|demo}
FLW-R001.C013-cta-{health_pro|demo}
FLW-R001.C014-cta-{club_basic|club_premium|club_elite|center_basic|center_premium|demo|enterprise}
```

---

## 5. Open Questions detectadas (BLOQUEANTES para implementación)

| ID | Severidad | Pregunta | Contexto | Owner sugerido |
|---|---|---|---|---|
| **OQ-LOTE1A-001** | P0 | ¿Se rediseña Figma para alinearlo con 12 SKUs canónicos o se actualizan Q&A old/CLAUDE.md hacia el modelo simplificado del Figma (Free/Pro/Elite por segmento)? | Divergencia estructural completa entre Figma actual y SSoT canonical | Marti (negocio) + `/ui-ux-pro-max` |
| **OQ-LOTE1A-002** | P1 | ¿`PricingTabsBar` se renderiza en R001.C002 (default Atleta) o sólo aparece en C012-C014? | Figma C002 NO muestra tabs; CLAUDE.md §6 dice «4 tabs» | Marti |
| **OQ-LOTE1A-003** | P1 | ¿Módulo Addons (`Coach Pack`, `Club Pack`, `Health Pack`, `SIKU Extra`, `Train-Link Pro`) se incluye en MVP o es post-MVP? | CLAUDE.md §6 dice «Add-ons modulares diferidos post-MVP», pero Figma C002 muestra módulo completo Y285×680px | Marti |
| **OQ-LOTE1A-004** | P3 | FAQ Pricing: ¿5 preguntas (Figma) o 6 (dossier viejo)? Falta ítem «¿Los precios incluyen IVA?» | Figma C002 muestra 5 items, dossier líneas 134 cita 6 | Marti |
| **OQ-LOTE1A-005** | P0 | Coach segment: ¿se mantiene `Coach Free` €0 (Figma) o se elimina y se usan los 3 SKUs de pago (`coach_basic 29,95` + `coach_pro 49,95` + `coach_elite 79,95`)? | Q&A old D-15-058 dice 3 SKUs de pago; Figma muestra Coach Free + Coach Pro 29,95 + Coach Elite 79,95 (falta coach_pro 49,95) | Marti |
| **OQ-LOTE1A-006** | P0 | Health Pro precio mensual: **€29,95 (Q&A old)** vs **€49,95 (Figma C013)**. ¿Cuál prevalece? Diferencia +67 % | Q&A old D-15-058 + dossier R001 línea 144 vs Figma `8464:408` literal | Marti + CFO |
| **OQ-LOTE1A-007** | P0 | Clubs/Centros: ¿3 cards (Starter/Business/Enterprise — Figma) o 5 SKUs separados (3 club + 2 center) con sub-tabs? | Q&A old D-15-058 + CLAUDE.md §6 dictan 5 SKUs (club_basic, club_premium, club_elite, center_basic, center_premium) con precios canonical 49,95/99,95/199,95/49,95/99,95; Figma muestra 3 cards 99/249/A medida | Marti |
| **OQ-LOTE1A-008** | P2 | Comparator (`PricingComparator` con `Plan_Features` 187 rows × 12 plans): ¿se implementa en MVP o lazy-loaded post-MVP? Figma C002 sólo muestra «tease» (botón ancla) sin tabla expandida | Dossier viejo línea 132 cita comparador como CA-21-008 obligatorio MVP | Marti + Frontend |
| **OQ-LOTE1A-009** | P2 | El frame R001.C011 CardTooltipState es **1440×900** (no 1244 como decía el enunciado del Lote 1.A); ¿se actualiza el dossier R001_DOSSIER_DOCS.md línea 79 que cita 1244? | Discrepancia documental | Frontend (auto-fix dossier) |
| **OQ-LOTE1A-010** | P1 | Ruta de los frames per-tab: ¿usan **misma URL `/pricing` con `?segment=` query param** o cada tab tiene **ruta dedicada `/pricing/coach`, `/pricing/health`, `/pricing/clubs`**? Default tab no usa segment param | UX SEO + analytics tracking + sharing | Marti + SEO |
| **OQ-LOTE1A-011** | P2 | El frame Discarded `R001.C010` (legacy `6238:17`) — el enunciado del Lote 1.A apuntaba a este como CardTooltipState. **El node legacy correcto para CardTooltipState es `8454:46` (NO `8454:42` ni `6238:17`)**. Reportar al user para alinear documentación. | Confusión mapeo legacy ↔ canonical | Marti |

---

## 6. Anexo — Mapeo node IDs Figma (verificado vía `get_metadata`)

| Frame canonical | Node ID canonical | Dimensiones reales | Status |
|---|---|---:|---|
| R001.C001 — Home/Default | `8454:6` | 1440×5800 | ready |
| R001.C002 — Pricing/Default | `8454:10` | 1440×4400 | ready |
| R001.C003 — Features/Default | `8454:14` | 1440×4800 | ready |
| R001.C004 — FAQ/Default | `8454:18` | 1440×3600 | ready |
| R001.C005 — Contact/Default | `8454:22` | 1440×2400 | ready |
| R001.C006 — CookieBanner/Default | `8454:26` | 1440×900 | ready |
| R001.C007 — CookieBanner/Expanded | `8454:30` | 1440×900 | ready |
| R001.C008 — Home/Mobile | `8454:34` | 390×6416 | docs-only |
| R001.C009 — Pricing/Mobile | `8454:38` | 390×5796 | docs-only |
| **R001.C010 — DISCARDED** | `8454:42` | 1440×3000 | **slot vacío post-reset 2026-04-24** |
| **R001.C011 — Pricing/CardTooltipState** | `8454:46` | **1440×900** (no 1244) | ready |
| **R001.C012 — Pricing/TabEntrenadores** | `8454:50` | 1440×2152 | ready |
| **R001.C013 — Pricing/TabSalud** | `8454:54` | 1440×2152 | ready |
| **R001.C014 — Pricing/TabClubsCentros** | `8454:58` | **1440×2152** (no 2272) | ready |
| R001.C015 — Empresa/About | `8454:62` | 1440×4400 | ready |
| R001.C016 — Carreras/List | `8454:66` | 1440×2800 | ready |
| R001.C017 — Carreras/Detail | `8454:70` | 1440×3400 | ready |
| R001.C018 — Soporte/HelpHub | `8455:2` | 1440×3200 | ready |
| R001.C019 — Blog/Hub | `8455:6` | 1440×3400 | ready |

---

## 7. Próximo paso

1. Resolver **OQ-LOTE1A-001/005/006/007** con Marti — son P0 bloqueantes (precios + estructura cards Coach/Health/Org).
2. Resolver **OQ-LOTE1A-002/003/010** — P1 estructurales.
3. Cuando estén resueltas, generar:
   - `frontend/lib/api/contracts/r001.contract.ts` con `PublicPlansResponseSchema` (Zod) + `PlanCanonicalSchema`.
   - `frontend/mocks/fixtures/r001/plans-{segment}.json` (4 fixtures × 12 SKUs).
   - `frontend/components/marketing/pricing/{PricingTabsBar,PricingMonthlyAnnualToggle,PricingCard,PricingPlanTooltip,PricingFAQ}.tsx`.
   - `frontend/app/(public)/pricing/page.tsx` con suspense + `?segment=` param.
   - Actualizar `frontend/docs/registry.json` con todos los IDs §4.
   - Regenerar `TrainingView_Frontend_Registry.xlsx` con `python frontend/scripts/create_registry_xlsx.py`.
4. Cross-aplicar `/ui-ux-pro-max` + `/impeccable` antes de implementación final (CLAUDE.md §10 imperativo diseño).
