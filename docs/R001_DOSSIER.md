# R001 — Dossier maestro consolidado (Landing público + Marketing + Legal)

**Fecha:** 2026-04-25 · **Bloque:** A — Entry · **Sub-módulos canónicos:** 07a (C001-C005) + 07b (C006-C010) según `XXX_TrainingView_SubModulos_y_Secciones.md` líneas 1854 y 2373.

> Este archivo es el **índice y síntesis** que cruza las 3 fuentes documentales del bloque R001. Para detalle, ver los 3 sub-dossiers fuente.

---

## 0. Sub-dossiers fuente

| Dossier | Path | Líneas | Cobertura |
|---|---|---|---|
| **DOCS** | [`R001_DOSSIER_DOCS.md`](R001_DOSSIER_DOCS.md) | 744 | PRD §21 + UIUX §2 + Q&A old + MVP + Vision |
| **HANDOFF** | [`R001_DOSSIER_HANDOFF.md`](R001_DOSSIER_HANDOFF.md) | 984 | Excel `TrainingView_Design_Handoff_Master.xlsx` 19 hojas (553 filas R001) |
| **FIGMA** | [`R001_DOSSIER_FIGMA.md`](R001_DOSSIER_FIGMA.md) | 1167 | Inventario frames Figma R001 desktop + mobile staging (49 frames) |
| **FLOWS** | [`R001_DOSSIER_FLOWS.md`](R001_DOSSIER_FLOWS.md) | 56 flujos | Matriz exhaustiva auth/registro/recovery/onboarding R004/dashboard R007/admin · 11 actores · 9 códigos error · 12 OQ |
| **GAPS** | [`R001_DOSSIER_GAPS.md`](R001_DOSSIER_GAPS.md) | 30 gaps | Auditoría drift docs↔código↔Figma↔Jira · severidades P0/P1/P2/P3 · ticket targets |
| **JIRA PLAN** | [`R001_JIRA_PLAN.md`](R001_JIRA_PLAN.md) | TBD Fase C | Epic + Stories + Tasks + Spikes + Enablers + DAG dependencies |

---

## 1. Resumen ejecutivo

- **R001 = Landing pública + Marketing + Legal** = «Bloque 21 PRD» + «PARTE II §2 UIUX Master Spec».
- Stack: Next.js App Router · **SSG puro** · next-intl ES/EN/CA · sin auth · `prefers-color-scheme` + `prefers-reduced-motion`.
- **Performance budget (más estricto que app):** LCP <1.8s · CLS <0.05 · INP <100ms · Lighthouse Performance ≥95 · JS bundle marketing <80 KB gz · peso total <800 KB gz.
- **Branding fijo** (no usa los 19 themes de la app autenticada — la landing tiene su propia paleta navy `#1e3575` + teal `#0D9488` aplicada de forma constante).
- **Endpoints públicos** (sin auth): `GET /api/v1/public/{plans, status, kb/categories, kb/articles, kb/articles/:slug}` · `POST /api/v1/public/{contact, waitlist, demo-request}` · `/.well-known/security.txt` (RFC 9116).
- **Sub-módulo canónico 07a:** C001-C005 desktop (5 frames). **Sub-módulo 07b:** C006-C010 (5 frames, incluye 2 mobile + Cookie). Los **C011-C014** son hover/B2B-tabs documentados en PRD/UIUX. Los **C015-C027** son rutas existentes en CLAUDE.md §7 pero **NO documentadas** en PRD/UIUX/Q&A — se asumen `placeholder_deferred / inferred from routes`.

---

## 2. Inventario consolidado · matriz cruzada

Status por capa (DOCS = sí/inferred/no · FIGMA = ready/discarded · HANDOFF = filas excel · CODE = implementado en frontend Next.js).

### 2.1 Desktop — 27 frames C001-C027 (página Figma `R001 A R007` + algunos legacy en `2 — Landing`)

| C-id | Screen semantic | Figma node | Dim. (px) | Tipo | DOCS | FIGMA | HANDOFF | CODE |
|---|---|---|---|---|---|---|---|---|
| **C001** | Home / Default | `8454:6` (legacy `6238:5`) | 1440×5800 | scroll SSG | ✅ PRD §21.1.1 + UIUX §2.1 | ✅ ready | ✅ filas | ✅ rediseño 2026-04-25 (commits 650603c+8d48473) |
| **C002** | Pricing / Default (Atleta) | `8454:10` (legacy `6238:14`) | 1440×4400 | scroll SSG+ISR | ✅ PRD §21 + UIUX §2.3 + 12 SKUs | ✅ ready | ✅ filas | 🔴 stub `/pricing` ruta no implementada |
| **C003** | Features / Default | `8454:14` (legacy `6238:11`) | 1440×4800 | scroll SSG | ✅ UIUX §2.2 | ✅ ready | ✅ filas | 🔴 no implementado (`/#producto` ancla solo) |
| **C004** | FAQ / Default | `8454:18` (legacy `6341:2`) | 1440×3600 | scroll SSG+ISR | ✅ UIUX §2.4 (PostMVP 40%) | ✅ ready | ✅ filas | 🔴 no implementado |
| **C005** | Contact / Default | `8454:22` (legacy `6342:2`) | 1440×2400 | SSR | ✅ UIUX §2.5 (PostMVP 40%) | ✅ ready | ✅ filas | 🔴 no implementado (`/contact` ruta sin page) |
| **C006** | CookieBanner / Default | `8454:26` (legacy `6336:2`) | 1440×900 overlay | overlay | ✅ UIUX §2.10 RGPD | ✅ ready | ✅ filas | 🔴 no implementado |
| **C007** | CookieBanner / Expanded | `8454:30` (legacy `6337:2`) | 1440×900 modal | modal | ✅ UIUX §2.10 | ✅ ready | ✅ filas | 🔴 no implementado |
| **C008** | Home / Mobile | `8454:34` (legacy `6338:2`) | 390×6416 | mobile master | ✅ UIUX §2.1 mobile | ✅ ready | ✅ filas | ⏸️ deferred (CLAUDE.md mobile NO desarrolla aún) |
| **C009** | Pricing / Mobile | `8454:38` (legacy `6339:2`) | 390×5796 | mobile master | ✅ UIUX §2.3 mobile | ✅ ready | ✅ filas | ⏸️ deferred |
| **C010** | DISCARDED (legacy PlanDetail Modal) | — | — | — | ❌ Q&A retirado 2026-04-18 | ❌ discarded | ✅ filas (con marca discard) | — |
| **C011** | Pricing / CardTooltipState | `8454:46` (legacy `6238:17`) | 1440×900 hover | overlay | ✅ UIUX §2.3 hover | ✅ ready | ✅ filas | 🔴 no implementado |
| **C012** | Pricing / TabEntrenadores | `8454:50` (legacy `7164:2`) | 1440×2152 | scroll B2B | ✅ UIUX §2.9 (3 SKUs coach) | ✅ ready | ✅ filas | 🔴 no implementado |
| **C013** | Pricing / TabSalud | `8454:54` (legacy `7165:2`) | 1440×2152 | scroll B2B | ✅ UIUX §2.9 (1 SKU `health_pro`) | ✅ ready | ✅ filas | 🔴 no implementado |
| **C014** | Pricing / TabClubsCentros | `8454:58` (legacy `7165:177`) | 1440×2152 | scroll B2B | ✅ UIUX §2.9 (5 SKUs) | ✅ ready | ✅ filas | 🔴 no implementado |
| **C010** | DISCARDED legacy (post-reset 2026-04-24) | `8454:42` | — | — | ❌ Q&A retirado | ❌ discarded | ✅ filas | — |
| **C015** | Empresa / About | `8454:62` | 1440×4400 | scroll SSG | ⚠️ inferred CLAUDE.md `/empresa` | ✅ ready | ✅ filas | 🔴 stub route |
| **C016** | Carreras / List | `8454:66` | 1440×2800 | scroll SSG | ⚠️ inferred CLAUDE.md `/carreras` | ✅ ready | ✅ filas | 🔴 stub |
| **C017** | Carreras / Detail | `8454:70` | 1440×3400 | scroll SSG | ⚠️ inferred | ✅ ready | ✅ filas | 🔴 stub |
| **C018** | Soporte / HelpHub | `8454:74` | 1440×3200 | scroll SSG+ISR | ⚠️ Q&A/PRD `/help` (CLAUDE.md `/soporte` — ALIAS) | ✅ ready | ✅ filas | 🔴 stub `/soporte` |
| **C019** | Blog / Hub | `8454:78` | 1440×3400 | scroll SSG+ISR | ⚠️ inferred CLAUDE.md `/blog` | ✅ ready | ✅ filas | 🔴 stub |
| **C020** | Blog / Article | `8454:82` | 1440×4200 | scroll SSG | ⚠️ inferred | ✅ ready | ✅ filas | 🔴 no |
| **C021** | Casos / Default | `8454:86` | 1440×3600 | scroll SSG | ⚠️ inferred CLAUDE.md `/casos` | ✅ ready | ✅ filas | 🔴 stub |
| **C022** | Press / Kit | `8454:90` | 1440×3000 | scroll SSG | ⚠️ inferred CLAUDE.md `/press` | ✅ ready | ✅ filas | 🔴 stub |
| **C023** | Pricing / AddonModal | `8454:94` | 1440×900 modal | modal | ⚠️ Q&A original diferido (regla §10 ahora: hacerlo todo) | ✅ ready | ✅ filas | 🔴 no |
| **C024** | Legal / Privacy | `8454:98` | 1440×2512 | scroll SSG | ⚠️ inferred `/legal/privacy` | ✅ ready | ✅ filas | 🔴 stub |
| **C025** | Legal / Terms | `8454:102` | 1440×2672 | scroll SSG | ⚠️ inferred `/legal/terms` | ✅ ready | ✅ filas | 🔴 stub |
| **C026** | Legal / Cookies | `8454:106` | 1440×2192 | scroll SSG | ⚠️ inferred `/legal/cookies` | ✅ ready | ✅ filas | 🔴 stub |
| **C027** | Legal / Notice | `8454:110` | 1440×2352 | scroll SSG | ⚠️ inferred `/legal/notice` | ✅ ready | ✅ filas | 🔴 stub |

### 2.2 Mobile staging — 22 frames C028-C049 (página Figma `R001 Mobile Staging` id `8469:2`)

C028-C049 son las versiones mobile (390×n) de C003-C027 según el inventario Figma. **Mobile NO se desarrolla aún** (CLAUDE.md §1) — solo se documenta. Ver [`R001_DOSSIER_FIGMA.md` §3](R001_DOSSIER_FIGMA.md) para la matriz mobile completa.

### 2.3 Resumen estado

| Capa | Documentados | Inferred | Total | Implementados frontend | Pendientes |
|---|---|---|---|---|---|
| Desktop C001-C027 | 13 (C001-C014, sin C010) | 13 (C015-C027) | 26 frames + 1 discarded | **1** (C001 rediseñado) | 25 |
| Mobile C028-C049 | 0 | 22 | 22 | 0 | 22 (deferred) |

---

## 3. Componentes globales transversales

Identificados en PRD §21 + UIUX §2 + Figma frames. Estos componentes se reutilizan entre la mayoría de los frames C001-C027:

- **`Component/Navigation/LandingHeader`** (`8458:2` en C001) — sticky transparente→sólido (50px scroll trigger). Logo + nav (Funcionalidades, Pricing, Para Entrenadores, Para Clubs, Ayuda) + selector idioma + Iniciar sesión + Empieza gratis.
- **`Component/Marketing/Footer`** (`8458:228` en C001) — 4 columnas (Marca · Producto · Soporte · Legal) + selector idioma + status pulse.
- **`Component/Marketing/Hero/{HeadlineGroup, CTAGroup, VideoPlayer}`** — H1 + subhead + CTAs + screencast.
- **`Component/Marketing/SocialProofBar`** + `IntegrationLogo` — Garmin/Strava/Apple/Zwift/Stripe/Elitechip.
- **`FeatureCard`** (6 cards Home + 6 cards Features).
- **`SegmentCard`** (3 actores: Deportistas/Entrenadores/Clubs).
- **`PricingCard`** (12 SKUs distribuidos en 4 tabs).
- **`PricingTabsBar`** (4 segmentos en C002 + C012-C014).
- **`PricingMonthlyAnnualToggle`** (con badge «Ahorra 2 meses» — descuento canónico 17% anual).
- **`PricingComparator`** (accordion con tabla features expandible).
- **`FAQAccordion`** (C004).
- **`ContactForm`** (C005, RGPD compliant).
- **`CookieConsent`** + `CookieConfigure` (C006-C007).
- **`TestimonialCarousel`** + `TestimonialCard` (sin autoplay; si array vacío → `return null`).
- **`FinalCTA`** (banner).
- **`Motion/{ScrollReveal, ParallaxBg, HoverScaleCTA}`** — respeta `prefers-reduced-motion`.
- **`CMP-LOGO-TRAININGVIEW`** (3 variantes Mark/Horizontal/Stacked) — ya creado en Figma DS (`8501:9`/`18`/`28`) y código (`frontend/components/ui/logo.tsx`).

---

## 4. Reglas de negocio aplicables a R001

Extraídas de PRD §21 RN-21-001 a RN-21-016 + Q&A old + CLAUDE.md §6:

### RN globales (todos los frames R001)
- **RN-21-001** Sin auth requerida en ningún frame R001.
- **RN-21-002** SEO compliant: 1 H1 por página, hreflang ES/EN/CA, schema.org JSON-LD.
- **RN-21-003** WCAG 2.1 AA (4.5:1 texto, 3:1 UI, 44px táctil).
- **RN-21-004** Performance: LCP <1.8s · CLS <0.05 · INP <100ms.
- **RN-21-008** Security headers (CSP estricto sin `unsafe-eval`/`unsafe-inline`, HSTS, Referrer-Policy).
- **RN-21-009** UTM persistence en cookie `tv_attribution` (90 días).
- **RN-A-000** Todos los users nacen `athlete`. Auth `intent` parameter no fuerza rol.

### RN específicas Pricing (C002, C011-C014, C023)
- **12 SKUs canónicos** (Q&A old D-15-058 + seed SQL): `free · athlete_basic · athlete_premium · coach_basic · coach_pro · coach_elite · health_pro · club_basic · club_premium · club_elite · center_basic · center_premium`. **`center_elite` NO existe**.
- **4 tabs** en C002: Deportistas (3) · Entrenadores (3) · Salud (1) · Clubs/Centros (5).
- Toggle mensual/anual con descuento 17% anual.
- Plan «Recomendado» destacado (border + badge + scale 1.02).
- Comparador expandible (accordion).
- AddonModal (C023) **diferido post-MVP**.

### RN Cookie/Legal (C006-C007, C024-C027)
- **RGPD compliance**: 4 categorías cookies (Necesarias bloqueadas ON · Funcionales · Analíticas · Publicidad).
- Banner respeta `Do-Not-Track`.
- Legal: privacy, terms, cookies, notice (aviso legal CIF VERDEJO PEREZ AIE).

---

## 5. Conflictos detectados (consolidación)

| ID | Conflicto | Fuente | Resolución |
|---|---|---|---|
| **C-1** | UIUX §2.9 dice 3 planes Salud; Q&A old D-15-001 = **1 plan `health_pro`**. | UIUX vs Q&A | **Prevalece Q&A** (CLAUDE.md §6 confirma 12 SKUs con 1 health_pro). |
| **C-2** | Cifras socios B2B inconsistentes en Q&A (50/200/ilim vs 100/500/2000). | Q&A interno | **OQ P0** — pendiente decisión negocio. |
| **C-3** | Brand tokens UIUX §1.2.1 (`#0F3460/#040D19`) vs CLAUDE.md (`#1e3575/#0F1E4D/#2B4A9F`). | UIUX vs CLAUDE.md | **Prevalece CLAUDE.md + BRAND_SYSTEM.md** (signature theme). UIUX §1.2.1 obsoleto. |
| **C-4** | UIUX llama `coach_basic` «Free»; Q&A old = paid 29,95€. | UIUX vs Q&A | **Prevalece Q&A**. |
| **C-5** | PRD usa `/help`; CLAUDE.md y rutas frontend usan `/soporte`. | PRD vs CLAUDE.md | **Aceptar como ALIAS**: ruta canónica `/soporte`, `/help` redirect 301. |
| **C-6** | Inventario PRD/UIUX/Excel = 13 frames `ready` vs 27 solicitados por user. | scope vs docs | **C015-C027 = inferred desde routes CLAUDE.md** — requiere crear specs antes de Fase B. **OQ P0**. |
| **C-7** | `intent` parameter compatible con RN-A-000 (no fuerza rol). | — | OK confirmado. |

---

## 6. Open Questions consolidadas

### P0 (bloqueantes para Fase B)
1. **Specs C015-C027** — frames inferred desde rutas, sin spec en PRD/UIUX/Q&A. ¿Crear specs antes de replicar Figma → React, o trabajar solo con lo que muestra Figma?
2. **C-2 cifras socios B2B** — inconsistencia interna Q&A.
3. **`/help` vs `/soporte`** — aclarar alias o páginas distintas (recomendación: alias).
4. **Brand kit Press (C022)** — ¿qué assets descargables? (logo SVG ya tenemos, falta logos partners, badges, screenshots).
5. **AddonModal (C023)** — ¿MVP o post-MVP? PRD diferido.

### P1 (mejoras pero no bloqueantes)
- Testimonios placeholder hasta beta testers reales (RN-21-001 prohíbe ficticios).
- Imágenes/screencasts del producto: ¿generar con script o capturas reales?
- Contenido Blog C019/C020: ¿quién genera el contenido inicial?
- Logos Partners (Garmin/Strava/etc): ¿permisos legales para usar marcas?

---

## 7. Cobertura del redesign actual de R001.C001

El commit `650603c + 8d48473` (sesión 2026-04-25 con `/ui-ux-pro-max + /impeccable`) **no es réplica fiel del Figma 8454:6**. Es un rediseño creativo que:

✅ Cubre los **8 bloques canónicos UIUX §2.1** (Header · Hero · SocialProof · Features · Sports · Audiences · Testimonials · FinalCTA · Footer).
✅ Aplica `signature theme` OKLCH compliant.
✅ Crea `CMP-LOGO-TRAININGVIEW` y lo aplica.
⚠️ **Diverge del Figma actual** en: copy hero (subhead distinto), preview hero (calendario semanal vs 3 stats), Features layout (asimétrico 2 wide + 4 std vs 6 idénticos), Audiences con bullets (no en Figma), Testimonials featured + 2 std (vs 3 idénticos), FinalCTA con bullets rail (vs simple).
🔴 **No cubre** los componentes UIUX que el Figma sí tiene: `VideoPlayer` (screencast 30-60s WebM), `IntegrationLogo` con badge «Próximamente», `SegmentCard` con CTAs `?intent=athlete|coach|club`.

**Decisión sobre el redesign actual:** mantener como **base creativa enriquecida** (commit ya en `destrozos_marti`), pero **antes de Fase B replicar fielmente el Figma 8454:6** para tener la "v0 réplica" que el flujo correcto exige. Después se compara v0 réplica vs redesign actual y se decide qué partes se mantienen.

---

## 8. Plan Fase B propuesto · orden de prioridad

Orden de réplica fiel (Figma → React) por prioridad MVP/Post-MVP/Deferred:

### Lote 1 · MVP core (8 frames documentados + 12 SKUs Pricing)
1. **C001 Home** (réplica fiel del 8454:6 sobre el redesign actual — comparar y reconciliar).
2. **C002 Pricing/Default** (Atleta tab) — primer entry pricing.
3. **C012 Pricing/TabEntrenadores**.
4. **C013 Pricing/TabSalud**.
5. **C014 Pricing/TabClubsCentros**.
6. **C011 Pricing/CardTooltipState** (estado hover compartido).
7. **C006 CookieBanner/Default** (RGPD, primer load).
8. **C007 CookieBanner/Expanded** (configure modal).

### Lote 2 · MVP marketing
9. **C003 Features/Default**.
10. **C005 Contact/Default** (form RGPD, lead capture).

### Lote 3 · MVP support + legal
11. **C018 Soporte/HelpHub** (`/soporte` aliasea `/help`).
12. **C024 Legal/Privacy**.
13. **C025 Legal/Terms**.
14. **C026 Legal/Cookies**.
15. **C027 Legal/Notice**.

### Lote 4 · Post-MVP marketing
16. **C015 Empresa/About**.
17. **C021 Casos/Default**.
18. **C022 Press/Kit**.
19. **C016 Carreras/List**.
20. **C017 Carreras/Detail**.
21. **C019 Blog/Hub**.
22. **C020 Blog/Article**.
23. **C004 FAQ/Default** (PostMVP per UIUX, prioritizar tras C002).

### Lote 5 · Diferido
24. **C023 Pricing/AddonModal** (post-MVP).
25. **C008-C009** (mobile masters, no se desarrollan aún).
26. **C028-C049** (mobile staging, deferred).

### Por frame en cada lote — flujo standard
A. **Replica fiel** (Fase B): `get_design_context` Figma → componentes React mirroring estructura exacta + copy literal del Figma.
B. **Mejora con skills** (Fase C): `/ui-ux-pro-max` aplicado sobre la réplica → `/frontend-design` → `/impeccable` audit + polish + motion.
C. **Sync** (Fase D): registry + Excel + Jira + commit.
D. **VERIF** (Fase E) cuando se cierra un grupo (al final de cada lote).

---

## 9. Referencias

- **Documentos canónicos (orden jerarquía):**
  1. `0X__TrainingView_Vision_v1.0.docx` · `0X__TrainingView_MVP_Definition_v1.0.docx`.
  2. `TrainingView_PRD.docx` §21.
  3. `TrainingView_UIUX_Master_Spec.docx` PARTE II §2.
  4. `TrainingView_SQL.sql` (subscription_plans, marketing_leads, cookie_preferences, kb_*).
  5. `TrainingView_Config.xlsx` · `TrainingView_Design_Handoff_Master.xlsx`.
  6. `Preguntas_Skills_old.docx` (sobrescriben PRD/UIUX si divergen).
  7. `XXX_TrainingView_Figma_Master_Guide.md` · `XXX_TrainingView_SubModulos_y_Secciones.md` (07a líneas 1854 + 07b línea 2373).
  8. `frontend/docs/registry.json` · `frontend/docs/BRAND_SYSTEM.md` · `CLAUDE.md` (raíz + frontend).
- **Figma:** fileKey `YYxnM1ZL3VM9VXW3c0NPYj` · página `R001 A R007` (id `8214:7298`) · página `R001 Mobile Staging` (id `8469:2`) · página `0 — Design System` (id `6016:2`, donde está `CMP-LOGO-TRAININGVIEW`).
- **Jira:** [TV-25](https://trainingview.atlassian.net/browse/TV-25) Epic Fase 3 R001 + R002 · [TV-26](https://trainingview.atlassian.net/browse/TV-26) Story Landing · [TV-29](https://trainingview.atlassian.net/browse/TV-29) Deuda Figma · [TV-30](https://trainingview.atlassian.net/browse/TV-30) Story Redesign signature.
