# R001 — Lote 1.B Marketing · Mini-dossier de implementación

> **Fuente:** extracción Figma MCP `mcp__3512d5dd...__get_metadata` + `get_design_context` sobre fileKey `YYxnM1ZL3VM9VXW3c0NPYj`, página `R001 A R007` (id `8214:7298`).
> **Cruzado con:** `frontend/docs/R001_DOSSIER_DOCS.md` §3 + `TrainingView_UIUX_Master_Spec.docx` §2.2/§2.4/§2.5/§2.10 + Q&A old §15 + CLAUDE.md §6/§7.
> **Fecha extracción:** 2026-04-25.
> **Alcance:** 5 frames desktop (C003 Features · C004 FAQ · C005 Contact · C006 CookieBanner Default · C007 CookieBanner Expanded). Variantes mobile DEFERRED (CLAUDE.md §1).

---

## 0. Resumen ejecutivo

| Frame | Node ID | Dimensión | Render | Ruta canónica recomendada |
|---|---|---|---|---|
| R001.C003 — Features/Default | `8454:14` | 1440×4800 | SSG | `/{locale}/features` (página dedicada) **+** ancla `/{locale}#producto` (sección landing) |
| R001.C004 — FAQ/Default | `8454:18` | 1440×3600 | SSG + ISR 1h | `/{locale}/faq` página dedicada **+** acordeón inline en `/{locale}/help` (alias) |
| R001.C005 — Contact/Default | `8454:22` | 1440×2400 | SSR | `/{locale}/contact` página dedicada |
| R001.C006 — CookieBanner/Default | `8454:26` | 1440×84 (banner overlay) | overlay global | montado en `app/(landing)/layout.tsx` — NO ruta propia |
| R001.C007 — CookieBanner/Expanded | `8454:30` | 720×620 modal centered | overlay global | mismo layout, expansión por estado del store |

**Hallazgos críticos**:
1. **Copy real en Figma diverge del previo dossier C003.** La spec UIUX hablaba de `Calendario / SIKU AI / Dashboard / Red social / Marketplace / Multi-deporte`. El frame `8454:14` documenta **6 feature blocks** alternados izq/dcha con copy literal extendido (ver §3). Mantenemos el orden Figma.
2. **C004 FAQ tiene 12 items literales** (no 6 como el enunciado del usuario sugiere) agrupados en 6 categorías (Cuenta · Planes · SIKU AI · Integraciones · Train-Link · Privacidad). Filtro de **chips horizontales 7 elementos** ("Todas" + 6 categorías).
3. **C005 Contact** lleva campos `Motivo (select) · Nombre · Apellidos · Email · Empresa (opcional) · Mensaje (textarea) · Checkbox RGPD` + sidebar con 5 tarjetas de contacto directo (soporte/ventas/prensa/DPO/seguridad). NO usa reCAPTCHA visible (anti-spam = honeypot + hCaptcha invisible RN-21-007).
4. **C006 banner** tiene **3 CTAs** ("Aceptar esenciales", "Personalizar", "Más info →") con copy reforzando "**Solo cookies esenciales · Plausible sin cookies**" (compliance posición fuerte). Banner width = **1280px** centrado bottom (NO full-width 1440).
5. **C007 modal** = **4 categorías toggles** (Estrictamente necesarias `siempre activas` · Funcionales `recomendadas ON` · Analítica `opcional ON` · Marketing `opcional OFF`). Modal 720×620, no sobre 1440×900 como anuncia metadata raw — modal es contenedor child del frame parent.

**Tokens compartidos** (no hay variables Figma vinculadas — todo literal):

| Token | Hex | Uso |
|---|---|---|
| `--color-primary` | `#1e3575` | Texto headlines, CTA primary bg, logo, borders 1.5px |
| `--color-primary-deep` | `#142452` | Texto sobre badges teal claro |
| `--color-accent-mint` | `#5eead4` | Badge "SIKU AI · Beta abierta", iconos feature, badge "Siempre activas" |
| `--color-accent-teal` | `#0d9488` | Toggle ON track |
| `--color-surface-default` | `#ffffff` | Header, modal, inputs |
| `--color-surface-warm` | `#fbfbf9` | Page bg landing, card bg, X close button bg |
| `--color-border-default` | `#e5e5e5` | Borders, toggle OFF track |
| `--color-border-frame` | `#cbcbc0` | Outer frame border (mockup only) |
| `--color-text-strong` | `#1e3575` | Titulares, etiquetas |
| `--color-text-default` | `#404040` | Body copy, descripciones |
| `--color-text-muted` | `#737373` | Subtítulos modal, "ES ▾" |
| Fonts | Inter Bold/Semi Bold/Medium/Regular | jerarquía 11/12/13/14/15/17/22/28/44 px |
| Radius | 4 / 6 / 8 / 10 / 12 / 16 / 20 / 999 | jerárquico por scope |
| Shadow banner | `0 8px 32px rgba(0,0,0,0.15)` | Cookie banner elevated |
| Shadow modal | `0 24px 64px rgba(0,0,0,0.20)` | Cookie modal elevated |

**Componentes a implementar** (signatures completas en §6):
`LandingHeader · LandingFooter · FeaturesHero · FeatureBlock · FeaturesCTA · FAQHero · FAQSearchBar · FAQCategoryChips · FAQItem · FAQList · FAQContactCTA · ContactHero · ContactForm · ContactChannelCard · CookieBanner · CookieModal · CookieCategoryRow · CookieToggle`.

---

## 1. R001.C003 — Features/Default

### 1.1 Identificación
- **Node ID Figma:** `8454:14`.
- **Frame canónico:** `Screen/Public/Features/Default`.
- **Dimensión:** 1440×4800.
- **Position en página:** x=3740, y=200.
- **Ruta(s) recomendadas:**
  - `/{locale}/features` — página completa SSG.
  - `/{locale}#producto` — ancla en Landing C001 con sección compacta (4-6 cards). Reusable `FeatureBlock` en modo `compact`.

### 1.2 Estructura completa (top-down)

| # | Nodo | Y | Alto | Componente |
|---|---|---|---|---|
| 1 | `LandingHeader` (`8458:541`) | 0 | 72 | Header sticky transparente→sólido |
| 2 | `FHero` (`8458:557`) | 72 | 360 | Hero copy puro, sin imagen |
| 3 | `F-0` (`8458:561`) — SIKU AI | 432 | 560 | FeatureBlock `text-left / visual-right` |
| 4 | `F-1` (`8458:588`) — Calendario inteligente | 992 | 560 | FeatureBlock `visual-left / text-right` |
| 5 | `F-2` (`8458:615`) — Performance Analytics | 1552 | 560 | FeatureBlock `text-left / visual-right` |
| 6 | `F-3` (`8458:642`) — Train-Link Marketplace | 2112 | 560 | FeatureBlock `visual-left / text-right` |
| 7 | `F-4` (`8458:669`) — Red social deportiva | 2672 | 560 | FeatureBlock `text-left / visual-right` |
| 8 | `F-5` (`8458:696`) — Multi-deporte real | 3232 | 560 | FeatureBlock `visual-left / text-right` |
| 9 | `CTA` (`8458:723`) | 3792 | 280 | Banner CTA final |
| 10 | `LandingFooter` (`8458:729`) | 4072 | 460 | Footer 4 columnas |

### 1.3 Copy literal (texto Figma)

**Header** (mismo en C003/C004/C005):
- Wordmark: `TrainingView` (Inter Bold 18, navy `#1e3575`).
- Nav: `Producto · Pricing · Empresa · Soporte · Blog`.
- Right cluster: `ES ▾` selector + button `Iniciar sesión` (140×48 ghost) + button `Empieza gratis` (160×48 primary).

**Hero (`FHero`)**:
- Eyebrow (Inter Semi Bold 12, navy): `PRODUCTO · 8 deportes · 1 plataforma`
- H1 (Inter Bold 44, navy, line-height 1.15): `Una plataforma única para todo tu flujo deportivo.`
- Subhead (Inter Regular 15, `#404040`, max-width 880): `Planificación con IA, registro multi-fuente, análisis de rendimiento, marketplace profesional y red social. Todo en uno.`

**FeatureBlock template** (Auto Layout horizontal 1280 padded; texto 520×360 + visual 680×360 con padding 80):

| Block | Eyebrow | Title (h2) | Body | Bullets (4) |
|---|---|---|---|---|
| **F-0 SIKU AI** | `SIKU AI` | `IA generativa nativa para entrenamiento` | `Genera sesiones estructuradas a partir de lenguaje natural. SIKU entiende periodización, zonas de intensidad, notación técnica y especificidades de cada deporte. Crea bloques en segundos, ajusta cargas según tu CTL/ATL/TSB y propone progresiones inteligentes.` | • Lenguaje natural ES/EN/CA · • Comprende todas las zonas · • Plantillas por deporte y nivel · • Histórico de prompts reusables |
| **F-1 Calendario** | `Calendario inteligente` | `Planifica, registra y visualiza` | `Vista semanal, mensual y de macrociclo. Drag-and-drop entre días. Sincronización automática con Garmin Connect y Strava. Edición rápida de sesiones, comentarios contextuales y alertas inteligentes de carga.` | • Vista S/M/Macro flexible · • Sync bidireccional Garmin/Strava · • Edición inline rápida · • Alertas de carga ACWR |
| **F-2 Performance** | `Performance Analytics` | `Toda la telemetría que necesitas` | `CTL · ATL · TSB · ACWR · PRs por deporte. Gráficas interactivas. Comparativas semana/mes/año. Detección automática de PR. Análisis de tendencia y alertas de sobrecarga.` | • CTL/ATL/TSB en tiempo real · • PRs automáticos por deporte · • Comparativas multi-periodo · • Alertas de carga peligrosa |
| **F-3 Train-Link** | `Train-Link Marketplace` | `Marketplace profesional integrado` | `Encuentra entrenadores, fisios, nutricionistas, psicólogos, podólogos certificados. Filtra por especialidad, ubicación y precio. Pagos seguros con Stripe Connect. Comisión 5%.` | • Profesionales verificados (KYC) · • Filtros avanzados · • Pagos integrados PSD2/SCA · • Sistema de reviews bidireccional |
| **F-4 Red social** | `Red social deportiva` | `Comunidad sin ruido` | `Comparte rutas, logros y entrenamientos. Sigue a otros atletas, comenta, da kudos. Grupos públicos y privados. Sin algoritmo de engagement adictivo: solo deporte.` | • Feed cronológico (sin algoritmo) · • Grupos públicos y privados · • Compartir rutas con elevación · • Chat contextual por sesión |
| **F-5 Multi-deporte** | `Multi-deporte real` | `8 deportes desde el día 1` | `Modelo de datos unificado. Métricas específicas por deporte (potencia, swolf, vert). Exportación FIT estándar. Integración nativa con Garmin, Strava, Apple Health, Zwift, Elitechip.` | • 8 deportes al lanzamiento · • Métricas específicas por deporte · • Export FIT estándar · • Roadmap 12 deportes en 2027 |

Visual placeholder card (todos los blocks):
- Container 632×288, `bg-white border #e5e5e5 rounded-16 padding-16` con header de 3 dots traffic-light (10×10, gap 8) y texto "X · Vista preview" + sub "Captura representativa de la funcionalidad (...)" + área 584×200 placeholder gris.
- Implementación: `next/image` lazy + posterImage 1.5x density; vídeo `<video muted playsinline loop autoplay>` desktop only (RN-21-001 + UIUX §2.2).

**CTA Final (`8458:723`)**:
- H2 (Inter Bold 44, navy, centered, max-width 880): `Pruébalo. 14 días Pro gratis.`
- Sub (Inter Regular 15, `#404040`): `Sin tarjeta. Cancela cuando quieras.`
- Button primario centrado (200×52, navy bg, radius 8): `Empieza gratis`
- bg color: `#fbfbf9` (warm surface) para contraste con secciones blancas previas.

**Footer (`LandingFooter`, 1440×460)** — 4 columnas (replicado idéntico en C003/C004/C005):
- **C1 Marca** (280px): Logo + wordmark + tagline `Tu entrenamiento deportivo, inteligente y conectado. Planifica, registra, analiza y conecta.` + 4 social icons IG/X/LI/YT (44×44 chips).
- **C-PRODUCTO** (200px): `PRODUCTO` (eyebrow) → `Funcionalidades · Pricing · Para deportistas · Para entrenadores · Para clubs · Integraciones`.
- **C-EMPRESA**: `EMPRESA` → `Sobre nosotros · Equipo · Carreras · Casos de éxito · Press kit · Contacto`.
- **C-LEGAL & SOPORTE**: `LEGAL & SOPORTE` → `Centro de ayuda · Blog · Términos · Privacidad · Cookies · Aviso legal`.
- Divisor 1280×1.
- Bottom row: copyright `© 2026 VERDEJO PEREZ AIE · CIF [TBD] · Todos los derechos reservados` + `🌐 ES · EN · CA`.

### 1.4 Tokens visuales aplicados (FeatureBlock)

```css
.feature-block {
  width: 1440px;
  height: 560px;
  padding: 100px 80px 100px 80px; /* top-bottom 100, sides 80 */
  display: flex; gap: 80px;
  background: var(--color-surface-warm); /* alterna con --color-surface-default */
}
.feature-block__text { width: 520px; height: 360px; gap: 28px; }
.feature-block__eyebrow { font: 600 12px/1 Inter; color: var(--color-primary); letter-spacing: 0.08em; text-transform: uppercase; }
.feature-block__title   { font: 700 36px/1.2 Inter; color: var(--color-primary); }
.feature-block__body    { font: 400 15px/1.55 Inter; color: var(--color-text-default); }
.feature-block__bullet  { font: 400 13px/1.5 Inter; color: var(--color-text-default); }
.feature-block__bullet::before { content: ""; width:6px; height:6px; border-radius:50%; background: var(--color-accent-teal); }
.feature-block__visual  { width: 680px; height: 360px; padding: 24px; border-radius: 16px; background: var(--color-surface-default); border: 1px solid var(--color-border-default); }
```

### 1.5 IDs canónicos
- `PAGE-R001.C003-features-default`
- `CMP-R001.C003-LND-FeaturesHero`
- `CMP-R001.C003-LND-FeatureBlock` (variant `direction: text-left|visual-left`)
- `CMP-R001.C003-LND-FeaturesCTA`
- `CMP-LND-Header`, `CMP-LND-Footer` (compartidos)
- Flujos: `FLW-R001.C003-cta-to-register` · `FLW-R001.C003-feature-to-pricing`.

---

## 2. R001.C004 — FAQ/Default

### 2.1 Identificación
- **Node ID Figma:** `8454:18`.
- **Frame canónico:** `Screen/Public/FAQ/Default`.
- **Dimensión:** 1440×3600.
- **Ruta(s) recomendadas:**
  - `/{locale}/faq` — página dedicada SSG + ISR 1h (recomendada).
  - `/{locale}/help` — alias semántico (PRD §21.2.3 lo nombra así). Implementar como redirect 301 a `/faq` o ruta gemela.
  - Inline opcional en home: `<FAQAccordion variant="compact" limit={6} />` mostrando subset Cuenta+Planes+Privacidad.

### 2.2 Estructura completa (top-down)

| # | Nodo | Y | Alto | Componente |
|---|---|---|---|---|
| 1 | `LandingHeader` (`8464:2`) | 0 | 72 | Header |
| 2 | `SH` (`8464:18`) | 72 | 440 | Hero + SearchBar inline |
| 3 | `FL` (`8464:28`) | 512 | 80 | Strip horizontal de chips de categorías |
| 4 | `LST` (`8464:43`) | 592 | 1840 | Lista de 12 acordeones (FAQItem) |
| 5 | `CTA` (`8464:140`) | 2432 | 200 | Bloque "¿No encuentras tu pregunta?" |
| 6 | `LandingFooter` (`8464:146`) | 2632 | 460 | Footer |

### 2.3 Copy literal

**Hero (`SH`)**:
- Eyebrow (Inter Semi Bold 12, navy): `FAQ`
- H1 (Inter Bold 44, navy, centered, max-width 1100): `Preguntas frecuentes`
- Sub (Inter Regular 15, `#404040`, centered): `Las dudas más comunes sobre TrainingView, SIKU AI, planes, Train-Link y más.`
- **SearchBar (`SB`, 640×56, centered)**:
  - Icon `🔍` (Lucide `search`) 18×18 padding-left 20.
  - Input placeholder: `Busca tu pregunta...`
  - Submit button (140×40, navy primary, radius 8): `Buscar`
  - Comportamiento: filter client-side debounce 300ms; submit forza highlight + scroll a primer match.

**Filter chips (`FL`, 1440×80, centered)** — strip horizontal:
1. `Todas` (active default, navy filled)
2. `Cuenta`
3. `Planes`
4. `SIKU AI`
5. `Integraciones`
6. `Train-Link`
7. `Privacidad`

Estilos chip: 32 alto, padding 14px horizontal, radius 8 (ghost) → variant `active` = navy bg + texto blanco. Inter Semi Bold 12.

**FAQ items (12 literales — todos colapsados por defecto, solo 1 abierto a la vez)**:

| # | Tag | Pregunta | Respuesta literal |
|---|---|---|---|
| 1 | Cuenta | `¿Cómo creo una cuenta?` | `Vas a /register, completas el formulario (email + contraseña), confirmas email. Listo. Onboarding de 3 pasos guiado.` |
| 2 | Cuenta | `¿Puedo cambiar mi rol después del registro?` | `Sí. Todos los usuarios nacen como atleta base. Puedes activar Coach/Health/Org desde Settings → Roles.` |
| 3 | Planes | `¿Qué incluye el plan Free?` | `1 deporte activo, calendario, registro, conexión Garmin/Strava, red social básica, 100 actividades/año, soporte email.` |
| 4 | Planes | `¿Necesito tarjeta para empezar?` | `No para Free. Sí para Pro/Elite (con 14 días sin cargo y cancelación inmediata).` |
| 5 | Planes | `¿Cómo cancelo mi suscripción?` | `Settings → Suscripción → Cancelar. Sigue activa hasta el final del periodo facturado. Sin penalización.` |
| 6 | SIKU AI | `¿Cuántas generaciones puedo hacer al mes?` | `Free: 5/mes. Pro: 100/mes. Elite: ilimitado. Con add-on SIKU Extra +500/mes adicional.` |
| 7 | SIKU AI | `¿Por qué SIKU es mejor que ChatGPT?` | `SIKU es un agente entrenado en periodización, zonas y notación deportiva. ChatGPT no entiende restricciones fisiológicas reales.` |
| 8 | Integraciones | `¿Qué dispositivos soporta?` | `Garmin, Strava, Apple Health (iOS), Zwift, Elitechip. Bidirectional sync. FIT export estándar.` |
| 9 | Integraciones | `¿Cuánto tarda en sincronizar Garmin?` | `Webhook real-time. Actividades aparecen en TrainingView en <30s tras Garmin Connect.` |
| 10 | Train-Link | `¿Cómo se cobran las comisiones?` | `5% sobre transacción procesada (4% Clubs, 3% con Train-Link Pro). Stripe procesa los pagos directamente al pro.` |
| 11 | Train-Link | `¿Los profesionales están verificados?` | `Sí. Proceso KYC obligatorio: titulación, ID, registro profesional. Para Health Pro, Art. 9 RGPD adicional.` |
| 12 | Privacidad | `¿Qué pasa con mis datos si cancelo?` | `Conservamos 90 días por si reactivas. Después anonimizamos. Datos fiscales 5 años (Ley 58/2003).` |

**FAQItem template** (1280×80 cuando colapsado, expandido = +56 px contenido):
- Layout: `[CategoryTag] [Question texto-left] [+ icon right]`. Padding 32px horizontal, padding-top 20.
- CategoryTag: 52×20, radius 4, bg `#5eead4` mint, text `#142452` deep navy 12px Bold.
- Question: Inter Bold 17, navy `#1e3575`.
- Indicator: `+` (collapsed, 15×27 navy 24px) → rota a `×` (expanded). Animación 200ms.
- Body (expandido): Inter Regular 13, `#404040`, line-height 1.5, padding-top 8 padding-bottom 20, divider top `#e5e5e5`.

**CTA bottom (`CTA`, 1440×200)** — banner "no encuentras pregunta":
- Layout 2 cols centered max-width 1280.
- L (780×80): H3 (Inter Bold 22, navy): `¿No encuentras tu pregunta?` + sub (Inter Regular 13, `#404040`): `Contacta con nuestro equipo y te respondemos en <24h laborables.`
- R: button 200×48 navy primary radius 8: `Contactar soporte` → `/contact`.
- bg: `#fbfbf9`.

### 2.4 Comportamiento + accesibilidad
- Acordeón: 1 abierto a la vez (animación expand 200ms ease-out). Tab orden = índice array. Enter/Space toggle. `aria-expanded` + `aria-controls` + `role="region"` panel.
- Search: client-side `filter(q => q.toLowerCase().includes(input))` debounce 300ms. Resultados subrayan match. Cero resultados → mostrar empty state + CTA contacto.
- Chips: filtran lista. Combinables con search (ambos filtros AND). Active state navy + check icon.
- Focus visible 2px navy outline offset 2.

### 2.5 IDs canónicos
- `PAGE-R001.C004-faq-default`
- `CMP-R001.C004-LND-FAQHero`
- `CMP-R001.C004-LND-FAQSearchBar`
- `CMP-R001.C004-LND-FAQCategoryChips`
- `CMP-R001.C004-LND-FAQItem` (variant: `collapsed | expanded`)
- `CMP-R001.C004-LND-FAQList`
- `CMP-R001.C004-LND-FAQContactCTA`
- Flujos: `FLW-R001.C004-search-filter` · `FLW-R001.C004-category-filter` · `FLW-R001.C004-item-toggle` · `FLW-R001.C004-cta-to-contact`.
- API: `GET /api/v1/public/kb/categories` + `GET /api/v1/public/kb/articles?category_id=X&locale=es` (ISR 1h). MVP puede servir 12 items hardcoded i18n.

---

## 3. R001.C005 — Contact/Default

### 3.1 Identificación
- **Node ID Figma:** `8454:22`.
- **Frame canónico:** `Screen/Public/Contact/Default`.
- **Dimensión:** 1440×2400.
- **Render:** SSR (anti-spam dinámico).
- **Ruta:** `/{locale}/contact`.

### 3.2 Estructura completa

| # | Nodo | Y | Alto | Componente |
|---|---|---|---|---|
| 1 | `LandingHeader` (`8460:2`) | 0 | 72 | Header |
| 2 | `Hero` (`8460:18`) | 72 | 300 | Eyebrow + H1 + sub centered |
| 3 | `Body` (`8460:22`) | 372 | 1280 | Layout 2 cols: Form 640 + Side 456, gap 144 |
| 4 | `LandingFooter` (`8460:92`) | 1652 | 460 | Footer |

### 3.3 Copy literal

**Hero (`Hero`, 1440×300, centered)**:
- Eyebrow: `CONTACTO`
- H1: `Estamos aquí para ayudarte`
- Sub (max-width 880): `Comercial, demos, partners, prensa, soporte: cuéntanos qué necesitas y te respondemos en menos de 24h laborables.`

**Form (`Form`, 640×920, padding 40, bg white, radius 16, shadow elevation-md)**:

Header form:
- Title (Inter Bold 22, navy): `Envíanos un mensaje`

Campos (todos width 560 cuando full, gap-y 92px):

| # | Field id | Label | Type | Placeholder | Required | Helper |
|---|---|---|---|---|---|---|
| 1 | `reason` | `Motivo del contacto` | Select | `Comercial / Ventas` (default) | sí | dropdown 7 opciones (ver §3.4) |
| 2a | `firstName` | `Nombre` | Text | `Marti Verdejo` | sí | width 272 (col 1 de 2) |
| 2b | `lastName` | `Apellidos` | Text | `Pérez` | sí | width 272 (col 2 de 2) |
| 3 | `email` | `Email` | Email | `marti@example.com` | sí | RFC 5322 + DNS MX check |
| 4 | `company` | `Empresa (opcional)` | Text | `Verdejo Perez AIE` | no | visible siempre, ocultar si reason=`Soporte técnico` |
| 5 | `message` | `Mensaje` | TextArea (200 alto, 168 visible) | `Cuéntanos qué necesitas. Por ejemplo: agendar una demo de 30 minutos para mi equipo de 12 entrenadores...` | sí | min 30 chars |
| 6 | `gdprConsent` | `Acepto la política de privacidad y el tratamiento de mis datos según RGPD.` | Checkbox | — | sí | link "política de privacidad" → `/legal/privacy` |
| — | `honeypot` | (invisible) | Text hidden | — | — | display:none anti-bot |

Submit:
- Button 560×48 navy primary radius 8: `Enviar mensaje →`
- Estados: Default · Loading (spinner + `Enviando…`) · Success (✓ + redirect a estado success en mismo card)

**Sidebar (`Side`, 456×920, gap 24px)** — 5 channel cards (108 alto cada una):

| Icon | Title (Inter Bold 13, navy) | Email/línea (Inter Regular 13, navy) | Helper (Inter Regular 11, muted) |
|---|---|---|---|
| 📧 | `Soporte general` | `soporte@trainingview.com` | `Respuesta <24h laborables` |
| 🤝 | `Comercial / Demos` | `ventas@trainingview.com` | `Demos personalizadas para clubs y federaciones` |
| 📰 | `Prensa` | `prensa@trainingview.com` | `Press kit y entrevistas con CEO` |
| 🔒 | `Privacidad / DPO` | `[dpo@trainingview.com TBD]` | `RGPD, derechos ARCO` |
| 🛡️ | `Seguridad` | `security@trainingview.com` | `RFC 9116 · responsible disclosure` |

Card layout: 24×24 icon en chip 48×48 mint `#5eead4` radius 8 left, text 344 wide right.

### 3.4 Spec ContactForm — payload Zod

**Reason options (Select)**:
```ts
const ContactReason = z.enum([
  'sales',         // "Comercial / Ventas"  (default)
  'demo',          // "Solicitar demo"
  'partners',      // "Partners"
  'press',         // "Prensa"
  'support',       // "Soporte técnico"
  'privacy',       // "Privacidad / DPO" → redirige a /legal/privacy + prefill
  'security',      // "Seguridad" → redirige a /.well-known/security.txt
]);
```

**Request DTO**:
```ts
const ContactRequest = z.object({
  reason: ContactReason,
  firstName: z.string().min(2).max(60),
  lastName:  z.string().min(2).max(60),
  email:     z.string().email(),               // RFC 5322 + DNS MX server-side
  company:   z.string().max(120).optional(),
  message:   z.string().min(30).max(2000),
  gdprConsent: z.literal(true),                // checkbox obligatorio
  honeypot:  z.string().max(0),                // anti-bot, debe venir vacío
  utm:       z.object({
    source: z.string().optional(),
    medium: z.string().optional(),
    campaign: z.string().optional(),
  }).optional(),
});
```

**Response DTO**:
```ts
const ContactResponse = z.object({
  ok: z.literal(true),
  ticketId: z.string().uuid(),
  estimatedResponseHours: z.number(),         // 24 / 48 / 72 según reason
});
```

**Triggers mock MSW** (siguiendo CLAUDE.md §7 convenciones auth-style):
- email `wrong@*` → 422 validation error.
- email `blocked@*` → 429 rate limit (`Has enviado demasiados mensajes. Inténtalo de nuevo en 60 segundos.`).
- email `error@*` → 500 (`Ha ocurrido un error. Inténtalo de nuevo más tarde.`).
- resto → 201 success con ticketId UUID generado.

**Anti-spam (4 capas RN-21-007)**:
1. Honeypot field invisible.
2. hCaptcha invisible (activado tras 2º submit misma IP en 5 min) — **NO reCAPTCHA visible** (no aparece en Figma).
3. Rate limit 2/min, 5/hora por IP.
4. Validación email format + DNS MX server-side.

### 3.5 Estados UX
- **Default**: form vacío con placeholders.
- **Validating** (cliente): zod schema en `onBlur`; errores inline rojos (`#dc2626`) bajo campo + `aria-invalid="true"` + `role="alert"`.
- **Loading**: button → `Enviando…` + spinner; campos disabled.
- **Success**: form se reemplaza por panel mismo tamaño con icon `lucide-check-circle` 48px (mint `#5eead4`) + H3 `¡Mensaje enviado!` + sub `Te responderemos en menos de 24 horas laborables.` + link "Volver a la página principal" (navy underlined). Persiste 30s → reset opcional.
- **Error rate-limit / server**: toast top-center 4s + form sigue editable.

### 3.6 IDs canónicos
- `PAGE-R001.C005-contact-default`
- `CMP-R001.C005-LND-ContactHero`
- `CMP-R001.C005-LND-ContactForm`
- `CMP-R001.C005-LND-ContactChannelCard` (5 instancias)
- `API-POST-public-contact` → `POST /api/v1/public/contact`
- `DTO-ContactRequest` · `DTO-ContactResponse`
- `MOCK-public-contact-success` · `MOCK-public-contact-rate-limit` · `MOCK-public-contact-validation-error`
- Flujos: `FLW-R001.C005-form-submit` · `FLW-R001.C005-reason-privacy-redirect` · `FLW-R001.C005-reason-security-redirect`.

---

## 4. R001.C006 — CookieBanner/Default

### 4.1 Identificación
- **Node ID Figma:** `8454:26`.
- **Frame canónico:** `Screen/Public/CookieBanner/Default`.
- **Dimensión banner:** 1280×84 (NO 1440 — centered con margin 80 cada lado).
- **Frame parent dimensión:** 1440×900 (mockup con HomeBgMini de fondo para contexto).
- **Display:** fixed bottom-center, z-index 60. Margin-bottom 16. Pegado al ancho 1280.
- **No tiene ruta propia.** Mount en `app/(landing)/layout.tsx` con `<CookieBanner />` que lee store `useCookieConsent`.

### 4.2 Estructura

| Nodo | Posición | Tamaño | Función |
|---|---|---|---|
| `CookieBanner` (`8465:53`) | x=0 y=900 (overlay desde bottom) | 1280×84 | Banner card |
| `BL` (`8465:54`) | left | 700×44 | Icon 🍪 + textos |
| `BR` (`8465:59`) | right | 500×40 | 3 CTAs |

### 4.3 Copy literal

- Icon: `🍪` (Inter Regular 24, navy) — 24×24.
- Title (Inter Bold 14, navy `#1e3575`): `Usamos solo cookies esenciales`
- Body (Inter Regular 12, `#404040`): `Ni tracking, ni analítica con cookies. Plausible Analytics sin cookies. Lee nuestra política.` (link "política" subrayado teal `#0d9488`).

**3 CTAs (right cluster, gap 8)**:

| ID | Variant | Tamaño | Copy | Acción |
|---|---|---|---|---|
| `cookieAcceptEssentials` | Primary navy | 160×40 radius 8 | `Aceptar esenciales` | guarda `tv_consent={necessary:true,functional:false,analytics:false,marketing:false}` cookie 1y → close banner |
| `cookieCustomize` | Secondary outlined | 140×40 radius 8 | `Personalizar` | abre `R001.C007` modal |
| `cookieMoreInfo` | Link ghost | 120×40 | `Más info →` | navega a `/legal/cookies` |

### 4.4 Tokens
- bg banner: `#ffffff`.
- border: `1px solid #e5e5e5`.
- radius: 16.
- shadow: `0 8px 32px rgba(0,0,0,0.15)`.
- padding: 24 horizontal, 20 vertical.
- gap interno: 24.

### 4.5 Comportamiento RGPD (CA-21-017/018/019 + RN-21-006)
- Banner aparece SOLO si `tv_consent` cookie no existe Y página renderiza scripts no-esenciales. Como TV usa Plausible (sin cookies), **banner NO se muestra por defecto** — pero existe para cumplir requisito si se añade tracker futuro.
- Cookie `tv_consent` first-party, `Secure HttpOnly=false SameSite=Lax`, expiración 1 año.
- Estado del store Zustand:
```ts
type ConsentState = {
  necessary: true;     // siempre
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  decidedAt: string | null;  // ISO
};
```
- Tras decision, dispatch `tv:consent-updated` custom event para que listeners (analytics scripts) reaccionen.

### 4.6 IDs canónicos
- `CMP-LND-CookieBanner` (variant: `default | expanded`)
- `MOCK-cookie-consent-saved`
- Flujos: `FLW-R001.C006-accept-essentials` · `FLW-R001.C006-open-customize` · `FLW-R001.C006-open-policy`.

---

## 5. R001.C007 — CookieBanner/Expanded (Modal)

### 5.1 Identificación
- **Node ID Figma:** `8454:30`.
- **Frame canónico:** `Screen/Public/CookieBanner/Expanded`.
- **Modal dimensión:** 720×620 centered.
- **Overlay:** 1440×900 `rgba(0,0,0,0.5)` (z-index 70 modal, 65 overlay).
- **Trigger:** abre desde `R001.C006 → Personalizar` o desde footer link `Cookies` con flag `?modal=preferences`.

### 5.2 Estructura

| Nodo | Y | Alto | Función |
|---|---|---|---|
| `MH` (`8465:119`) | 32 | 52 | Modal header — title + close X |
| `Cat-Estrictamente necesarias` (`8465:125`) | 104 | 92 | Categoría 1 (locked ON) |
| `Cat-Funcionales` (`8465:134`) | 216 | 92 | Categoría 2 (default ON) |
| `Cat-Analítica` (`8465:143`) | 328 | 92 | Categoría 3 (default ON) |
| `Cat-Marketing` (`8465:152`) | 440 | 92 | Categoría 4 (default OFF) |
| `Ac` (`8465:162`) | 580 | 40 | Footer modal — link + 2 CTAs |

Padding modal: 32. Gap entre categorías: 20.

### 5.3 Copy literal

**Header**:
- Title (Inter Bold 22, navy): `Personaliza tus cookies`
- Sub (Inter Regular 13, `#737373` muted): `Actualmente solo usamos cookies esenciales.`
- Close button: 36×36 chip `#fbfbf9` radius 18 con `✕` (Inter Regular 14, `#404040`).

**4 categorías** (cada row 656×92, padding 20×16, bg `#fbfbf9`, radius 10):

| Cat | Title (14 Bold navy) | Badge | Badge bg | Default state | Description (12 Regular `#404040`) |
|---|---|---|---|---|---|
| 1 | `Estrictamente necesarias` | `Siempre activas` | mint `#5eead4` text deep navy | **ON locked** (toggle disabled, knob right) | `Sesión (tv_session), consent (tv_consent), idioma (tv_locale), atribución UTM (tv_attribution).` |
| 2 | `Funcionales` | `Recomendadas` | grey `#e5e5e5` text `#404040` | **ON** (toggle teal, knob right) | `Recordar preferencias de UI, tema oscuro/claro, última sesión activa.` |
| 3 | `Analítica` | `Opcional` | grey `#e5e5e5` text `#404040` | **ON** (toggle teal, knob right) | `Plausible Analytics (sin cookies, no requiere consentimiento).` |
| 4 | `Marketing` | `Opcional` | grey `#e5e5e5` text `#404040` | **OFF** (toggle grey, knob left) | `Sin cookies de marketing activas. Te avisaremos si se añaden.` |

**Toggle component** (44×24 track radius 12, knob 20×20 white radius 10, padding 2):
- ON → bg `#0d9488` teal, knob left=22.
- OFF → bg `#e5e5e5`, knob left=2.
- Locked (cat 1) → bg `#0d9488` con opacity 0.6 + `cursor-not-allowed` + `aria-disabled="true"`.

**Footer modal (`Ac`, 656×40, justify-between)**:
- Left link (140×40, ghost): `Política cookies →` → `/legal/cookies` (Inter Semi Bold 12, navy).
- Right cluster (360, gap 10):
  - Reject button (140×40, white border `#e5e5e5` radius 8): `Rechazar todo` (Inter Semi Bold 13, `#404040`) → todo OFF except necessary, save, close.
  - Save button (200×40, navy primary radius 8): `Guardar preferencias` (Inter Semi Bold 13, white) → save current toggles, close modal, close banner.

### 5.4 Tokens modal
- bg: `#ffffff`.
- radius: 20.
- padding: 32.
- shadow: `0 24px 64px rgba(0,0,0,0.20)`.
- gap entre rows: 20.

### 5.5 Comportamiento + accesibilidad
- Focus trap dentro del modal (Radix Dialog primitives recomendado).
- ESC = cierra sin guardar (vuelve a estado pre-apertura).
- Click en overlay = cierra sin guardar.
- ARIA: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` apuntando a title, `aria-describedby` apuntando a sub.
- Toggles: `role="switch"` + `aria-checked` + `aria-disabled` (cat 1).
- "Aceptar todas" (no presente en Figma C007 — deferred): si necesario en MVP, añadir 3er botón `Aceptar todas` (200×40 ghost teal) entre Rechazar y Guardar.

### 5.6 IDs canónicos
- `CMP-LND-CookieModal` (variant del CookieBanner state)
- `CMP-LND-CookieCategoryRow`
- `CMP-LND-CookieToggle`
- Flujos: `FLW-R001.C007-toggle-functional` · `FLW-R001.C007-toggle-analytics` · `FLW-R001.C007-toggle-marketing` · `FLW-R001.C007-save-preferences` · `FLW-R001.C007-reject-all` · `FLW-R001.C007-close-modal`.

---

## 6. Componentes a implementar — signatures completas

```ts
// 6.1 LandingHeader (compartido C001-C007)
type LandingHeaderProps = {
  variant?: 'default' | 'compact';   // compact = 56 alto (cookie frames mockup), default = 72
  locale: 'es' | 'en' | 'ca';
  onLocaleChange: (l: 'es'|'en'|'ca') => void;
  ctaPrimary?: { label: string; href: string };
  ctaSecondary?: { label: string; href: string };
};

// 6.2 LandingFooter (compartido C001-C007)
type LandingFooterProps = {
  locale: 'es' | 'en' | 'ca';
  cifPlaceholder?: string;            // 'TBD' por defecto
};

// 6.3 R001.C003 — Features
type FeaturesHeroProps = {
  eyebrow: string;                    // "PRODUCTO · 8 deportes · 1 plataforma"
  headline: string;
  subheadline: string;
};

type FeatureBlockProps = {
  id: 'siku' | 'calendar' | 'performance' | 'train-link' | 'social' | 'multi-sport';
  direction: 'text-left' | 'visual-left';
  eyebrow: string;
  title: string;
  body: string;
  bullets: [string, string, string, string];
  visual: { type: 'image' | 'video' | 'placeholder'; src?: string; poster?: string; alt: string };
};

type FeaturesCTAProps = {
  headline: string;                   // "Pruébalo. 14 días Pro gratis."
  sub: string;
  ctaLabel: string;
  ctaHref: string;
};

// 6.4 R001.C004 — FAQ
type FAQHeroProps = {
  eyebrow: 'FAQ';
  headline: string;
  subheadline: string;
  searchPlaceholder: string;
  searchSubmitLabel: string;
};

type FAQCategoryChipsProps = {
  categories: ReadonlyArray<{ id: string; label: string }>;   // 7 items "Todas" + 6
  activeId: string;
  onChange: (id: string) => void;
};

type FAQItemProps = {
  id: string;
  category: 'cuenta' | 'planes' | 'siku-ai' | 'integraciones' | 'train-link' | 'privacidad';
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: (id: string) => void;
};

type FAQListProps = {
  items: FAQItemProps[];
  searchQuery: string;
  activeCategory: string;
};

type FAQContactCTAProps = {
  headline: string;
  sub: string;
  ctaLabel: string;
  ctaHref: string;            // "/contact"
};

// 6.5 R001.C005 — Contact
type ContactHeroProps = {
  eyebrow: 'CONTACTO';
  headline: string;
  subheadline: string;
};

type ContactFormProps = {
  defaultReason?: ContactReason;
  defaultEmail?: string;       // prefill desde query ?email=
  utm?: { source?: string; medium?: string; campaign?: string };
  onSubmit: (data: z.infer<typeof ContactRequest>) => Promise<z.infer<typeof ContactResponse>>;
};

type ContactChannelCardProps = {
  icon: string;                // emoji o lucide name
  title: string;
  email: string;
  helper: string;
  href?: string;               // mailto: por defecto
};

// 6.6 Cookie banner + modal
type CookieBannerProps = {
  consent: ConsentState | null;
  onAcceptEssentials: () => void;
  onOpenCustomize: () => void;
  onMoreInfo: () => void;
};

type CookieModalProps = {
  isOpen: boolean;
  consent: ConsentState;
  onClose: () => void;
  onChange: (key: 'functional'|'analytics'|'marketing', value: boolean) => void;
  onRejectAll: () => void;
  onSave: () => void;
};

type CookieCategoryRowProps = {
  title: string;
  badge: { label: string; tone: 'mint' | 'grey' };
  description: string;
  toggle: { state: 'on' | 'off' | 'locked'; onChange?: (next: boolean) => void };
};

type CookieToggleProps = {
  state: 'on' | 'off' | 'locked';
  onChange?: (next: boolean) => void;
  ariaLabel: string;
};
```

---

## 7. Tabla maestra de FAQ (12 items, copy literal)

| # | id (slug) | category | question_es | answer_es |
|---|---|---|---|---|
| 1 | `como-creo-cuenta` | cuenta | ¿Cómo creo una cuenta? | Vas a /register, completas el formulario (email + contraseña), confirmas email. Listo. Onboarding de 3 pasos guiado. |
| 2 | `cambiar-rol` | cuenta | ¿Puedo cambiar mi rol después del registro? | Sí. Todos los usuarios nacen como atleta base. Puedes activar Coach/Health/Org desde Settings → Roles. |
| 3 | `que-incluye-free` | planes | ¿Qué incluye el plan Free? | 1 deporte activo, calendario, registro, conexión Garmin/Strava, red social básica, 100 actividades/año, soporte email. |
| 4 | `tarjeta-empezar` | planes | ¿Necesito tarjeta para empezar? | No para Free. Sí para Pro/Elite (con 14 días sin cargo y cancelación inmediata). |
| 5 | `cancelar-suscripcion` | planes | ¿Cómo cancelo mi suscripción? | Settings → Suscripción → Cancelar. Sigue activa hasta el final del periodo facturado. Sin penalización. |
| 6 | `siku-generaciones-mes` | siku-ai | ¿Cuántas generaciones puedo hacer al mes? | Free: 5/mes. Pro: 100/mes. Elite: ilimitado. Con add-on SIKU Extra +500/mes adicional. |
| 7 | `siku-vs-chatgpt` | siku-ai | ¿Por qué SIKU es mejor que ChatGPT? | SIKU es un agente entrenado en periodización, zonas y notación deportiva. ChatGPT no entiende restricciones fisiológicas reales. |
| 8 | `dispositivos-soportados` | integraciones | ¿Qué dispositivos soporta? | Garmin, Strava, Apple Health (iOS), Zwift, Elitechip. Bidirectional sync. FIT export estándar. |
| 9 | `garmin-sync-tiempo` | integraciones | ¿Cuánto tarda en sincronizar Garmin? | Webhook real-time. Actividades aparecen en TrainingView en <30s tras Garmin Connect. |
| 10 | `comisiones-train-link` | train-link | ¿Cómo se cobran las comisiones? | 5% sobre transacción procesada (4% Clubs, 3% con Train-Link Pro). Stripe procesa los pagos directamente al pro. |
| 11 | `verificacion-pros` | train-link | ¿Los profesionales están verificados? | Sí. Proceso KYC obligatorio: titulación, ID, registro profesional. Para Health Pro, Art. 9 RGPD adicional. |
| 12 | `datos-cancelacion` | privacidad | ¿Qué pasa con mis datos si cancelo? | Conservamos 90 días por si reactivas. Después anonimizamos. Datos fiscales 5 años (Ley 58/2003). |

**Mapeo categorías**:
```ts
const FAQ_CATEGORIES = [
  { id: 'all', label: 'Todas' },
  { id: 'cuenta', label: 'Cuenta' },
  { id: 'planes', label: 'Planes' },
  { id: 'siku-ai', label: 'SIKU AI' },
  { id: 'integraciones', label: 'Integraciones' },
  { id: 'train-link', label: 'Train-Link' },
  { id: 'privacidad', label: 'Privacidad' },
] as const;
```

---

## 8. ContactForm — spec consolidada

### 8.1 Campos (todos width 560 salvo Nombre+Apellidos en grid 2col)

```tsx
<form noValidate>
  <SelectField id="reason" label="Motivo del contacto" required defaultValue="sales">
    <option value="sales">Comercial / Ventas</option>
    <option value="demo">Solicitar demo</option>
    <option value="partners">Partners</option>
    <option value="press">Prensa</option>
    <option value="support">Soporte técnico</option>
    <option value="privacy">Privacidad / DPO</option>
    <option value="security">Seguridad</option>
  </SelectField>

  <Grid cols={2} gap={16}>
    <TextField id="firstName" label="Nombre"     placeholder="Marti Verdejo" required />
    <TextField id="lastName"  label="Apellidos"  placeholder="Pérez"          required />
  </Grid>

  <TextField id="email"   label="Email"             placeholder="marti@example.com" type="email" required />
  <TextField id="company" label="Empresa (opcional)" placeholder="Verdejo Perez AIE" />

  <TextAreaField id="message" label="Mensaje" required minLength={30} maxLength={2000} rows={6}
    placeholder="Cuéntanos qué necesitas. Por ejemplo: agendar una demo de 30 minutos para mi equipo de 12 entrenadores..." />

  <CheckboxField id="gdprConsent" required>
    Acepto la <Link href="/legal/privacy">política de privacidad</Link> y el tratamiento
    de mis datos según RGPD.
  </CheckboxField>

  <input type="text" name="honeypot" tabIndex={-1} autoComplete="off"
         style={{ position:'absolute', left:'-9999px' }} aria-hidden="true" />

  <Button type="submit" variant="primary" size="lg" fullWidth>
    Enviar mensaje →
  </Button>
</form>
```

### 8.2 Validaciones cliente
- `firstName/lastName`: 2–60 chars, sin URLs ni HTML.
- `email`: regex RFC 5322 (lite client) + DNS MX server-side.
- `message`: 30–2000 chars, sin HTML (sanitizar).
- `gdprConsent`: must be true.
- `honeypot`: must be empty.

### 8.3 Reglas de negocio asociadas
- **RN-21-007**: 4 capas anti-spam (honeypot · hCaptcha invisible · rate limit · MX check).
- **CA-21-014/015**: redirección a `/legal/privacy` si `reason=privacy`, redirección a `/.well-known/security.txt` si `reason=security` (intercept en `onChange` del select, no esperar submit — UX feedback).
- **SLA copy**:
  - `sales/demo` → 24h laborables.
  - `partners/press` → 72h.
  - resto → 48h.

### 8.4 Endpoint `POST /api/v1/public/contact`
- Body: `ContactRequest`.
- Response 201: `ContactResponse`.
- Response 400: `{ error: 'validation', issues: [...] }`.
- Response 429: `{ error: 'rate_limit', retryAfterSeconds: 60 }`.
- Side effects: insert en `marketing_leads(source=reason)` + email confirmación visitante + notificación interna Slack `#sales` o `#support` según reason.

---

## 9. CookieBanner — spec consolidada

### 9.1 4 categorías canónicas TrainingView

| key | label | description | defaultValue | locked | technical_cookies |
|---|---|---|---|---|---|
| `necessary` | Estrictamente necesarias | Sesión (tv_session), consent (tv_consent), idioma (tv_locale), atribución UTM (tv_attribution). | `true` | **sí** (siempre ON) | `tv_session`, `tv_consent`, `tv_locale`, `tv_attribution` |
| `functional` | Funcionales | Recordar preferencias de UI, tema oscuro/claro, última sesión activa. | `true` | no | `tv_theme`, `tv_ui_prefs` |
| `analytics` | Analítica | Plausible Analytics (sin cookies, no requiere consentimiento). | `true` | no | (ninguna por ahora — Plausible cookieless) |
| `marketing` | Marketing | Sin cookies de marketing activas. Te avisaremos si se añaden. | `false` | no | (ninguna por ahora) |

### 9.2 Cookie persistence
```ts
type ConsentCookie = {
  necessary: true;          // hardcoded
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  decidedAt: string;        // ISO timestamp
  version: 1;               // bump si cambia política → re-prompt user
};

// document.cookie: tv_consent={"necessary":true,...}; Max-Age=31536000; Path=/; SameSite=Lax; Secure
```

### 9.3 Reglas (RN-21-006 · CA-21-013/017/018/019)
- Banner aparece solo cuando `tv_consent === undefined`.
- Cualquier acción que cierre banner persiste cookie. "Cerrar sin decidir" no existe — solo `Aceptar esenciales`, `Rechazar todo`, `Guardar preferencias`.
- "Aceptar esenciales" en banner = `{necessary:true, functional:false, analytics:false, marketing:false}`.
- "Rechazar todo" en modal = mismo objeto que arriba.
- "Guardar preferencias" = guarda el estado actual de los toggles del modal.
- Si usuario hace bump de version (cambio política), `tv_consent.version < current` → re-mostrar banner aunque exista cookie.

### 9.4 Compliance flag
- Plausible Analytics se carga **siempre** (es cookieless según AEPD/CNIL). Texto en C006 lo deja explícito.
- Si en el futuro se añade GA / Hotjar / FB Pixel → **bloquear su carga hasta** `tv_consent.analytics === true` o `marketing === true` según corresponda.

---

## 10. Open Questions (OQ)

| OQ | Severidad | Bloqueante para | Pregunta |
|---|---|---|---|
| OQ-LOTE1B-001 | P1 | C003 implementación | ¿Los placeholders de visual (frame `cv` 632×288) llevarán screenshots reales, vídeos WebM autoplay o GIFs en MVP? Decision impacta peso bundle (UIUX §2.2 RN dice <500 KB/vídeo). |
| OQ-LOTE1B-002 | P1 | C003 SEO | ¿Cada FeatureBlock necesita ID anchor (`#siku-ai`, `#calendario`, etc) para `/{locale}/features#siku-ai`? Recomendación: sí, mejora SEO + share. |
| OQ-LOTE1B-003 | P2 | C003 routing | ¿Conservar ambas rutas `/features` (página completa) Y `/#producto` (sección landing)? Decisión de producto: mantener ambas con FeatureBlock variant `compact` (3 cards en home, 6 expandidos en /features). **Recomendación INCLUIDA en este dossier**. Confirmar OK. |
| OQ-LOTE1B-004 | P1 | C004 routing | ¿`/faq` y `/help` son alias o páginas distintas? PRD §21.2.3 dice `/help`, CLAUDE.md §7 dice `/soporte`. Recomendación: `/faq` página dedicada FAQ pre-venta + `/help` redirect a `/faq` + `/soporte` (post-MVP) HelpHub completo con KB. |
| OQ-LOTE1B-005 | P2 | C004 contenido | ¿12 items hardcoded i18n o vienen de `support_kb_articles` con `is_public=true`? MVP recomendado: hardcoded en `lib/data/faq.ts`; migrar a API en Fase 4 cuando KB exista. |
| OQ-LOTE1B-006 | P1 | C005 anti-spam | reCAPTCHA v3 (CLAUDE.md §6 auth) NO está en el frame Figma C005 — se asume hCaptcha invisible (RN-21-007) que se activa tras 2º intento. ¿Confirmar que MVP usa hCaptcha invisible y no v3? |
| OQ-LOTE1B-007 | P2 | C005 contenido sidebar | El email `dpo@trainingview.com` aparece en Figma como `[dpo@trainingview.com TBD]`. ¿Hay email DPO real o se mantiene el `soporte@` con etiqueta provisional? |
| OQ-LOTE1B-008 | P2 | C005 routing reasons | `reason=privacy` redirige a `/legal/privacy` (CA-21-015) — ¿inmediato `onChange` del select o tras submit? Recomendación: banner inline "Este motivo se gestiona vía DPO. Visita /legal/privacy" + auto-fill empresa con datos DPO; permitir continuar formulario normal. |
| OQ-LOTE1B-009 | P3 | C006 visibilidad | Si solo se usa Plausible (cookieless), banner C006 NO debería aparecer nunca. ¿Implementar banner "fantasma" listo para futuras integraciones tracking, o saltar implementación hasta que se añada Hotjar/GA? Recomendación: implementar componentes pero `enabled=false` en config hasta tracking adicional. |
| OQ-LOTE1B-010 | P2 | C007 botón Aceptar todas | El frame Figma C007 muestra solo `Rechazar todo` + `Guardar preferencias`. ¿Falta `Aceptar todas` para cumplir simetría RGPD recomendada (1 click acepta vs 1 click rechaza)? Recomendación: añadir como tercer botón (60×40 ghost teal) entre Rechazar y Guardar para evitar dark pattern. |
| OQ-LOTE1B-011 | P1 | mobile DEFERRED | Variantes mobile C003M/C004M/C005M/C006M/C007M no documentadas en este lote. Crear placeholders en registry con status `placeholder_deferred` post-cierre desktop (CLAUDE.md §1). |
| OQ-LOTE1B-012 | P2 | i18n completo | Todo el copy literal extraído está en ES. EN+CA pendientes. Crear `i18n/{en,ca}/landing-{features,faq,contact,cookies}.json` skeletons con keys + ES como fallback hasta traducción profesional. |

---

## 11. Decisiones de routing (recomendaciones del dossier)

| Frame | Ruta primaria | Ruta alias / sección | Notas |
|---|---|---|---|
| C003 Features | `/{locale}/features` | `/{locale}/#producto` (sección compacta home) | Misma `FeatureBlock` reusable, variant `full | compact`. SEO ID anchors: `#siku-ai #calendario #performance #train-link #social #multi-deporte` |
| C004 FAQ | `/{locale}/faq` | `/{locale}/help` (redirect 301 → `/faq`) | `/{locale}/soporte` queda reservado para HelpHub post-MVP (no implementar ahora) |
| C005 Contact | `/{locale}/contact` | — | Query params soportados: `?reason=demo&source=pricing_org&prefill_email=...` |
| C006 CookieBanner | (overlay global) | montado en `app/(landing)/layout.tsx` y `app/(app)/layout.tsx` | Z-index 60 — encima de todo excepto modales C007 (z=70) |
| C007 CookieModal | (overlay global) | mismo mount que C006, abre via store `useCookieConsent` | Radix Dialog primitive + focus trap |

---

## 12. Cierre · Trazabilidad

**Frames procesados:** 5/5 (C003 Features · C004 FAQ · C005 Contact · C006 CookieBanner Default · C007 CookieBanner Expanded).

**Fuentes leídas:**
- `frontend/docs/R001_DOSSIER_DOCS.md` líneas 1–400 (cobertura C001–C019).
- `CLAUDE.md` raíz proyecto (sección 6 reglas negocio + 7 auth UX rules).
- `frontend/CLAUDE.md` (mismo contenido + IMPERATIVO theme-token compliance §10).
- Figma MCP `get_metadata` × 5 + `get_design_context` × 2 (C006, C007 con código completo) + `get_variable_defs` × 5 (todos vacíos — sin variables Figma vinculadas).

**Tokens descubiertos:** ver §0 tabla. Sin variables Figma — todo hex literal. Aplicación en código DEBE usar CSS vars del theme (CLAUDE.md §10 IMPERATIVO theme-token compliance), nunca hex hardcoded.

**Componentes nuevos a registrar en `registry.json`:** 18 componentes (§6).

**Próximas acciones recomendadas (no incluidas en este dossier — nueva sub-tarea):**
1. Resolver OQ-LOTE1B-001 a 008 con AskUserQuestion al usuario.
2. Crear entradas `01_PAGES` (3 nuevas) + `02_COMPONENTS` (18 nuevas) + `03_API_CONTRACTS` (1 nueva `API-POST-public-contact`) + `04_MOCK_FIXTURES` (3) + `05_FLOWS` (~20) en `registry.json` y regenerar Excel con `python frontend/scripts/create_registry_xlsx.py`.
3. Crear epic Jira `TV-XX R001 Lote 1.B Marketing` con 3 User Stories (Features · FAQ · Contact) + 2 Technical Tasks (CookieBanner global, ContactForm Zod contract) según `JIRA_TASK_SPEC.md`.
4. Implementación frontend siguiendo IMPERATIVO theme-token compliance (CSS vars del theme activo, no hex literales).
