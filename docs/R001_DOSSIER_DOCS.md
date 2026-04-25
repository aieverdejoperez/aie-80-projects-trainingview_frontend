# R001 — Dossier documental (Landing público + Marketing + Legal)

> Fuente: extracción literal de `TrainingView_PRD.docx`, `TrainingView_UIUX_Master_Spec.docx`, `Preguntas_Skills_old.docx`, `0X__TrainingView_MVP_Definition_v1.0.docx`, `0X__TrainingView_Vision_v1.0.docx`.
> Fecha extracción: 2026-04-25.
> Convención: Q&A old prevalece sobre PRD/UIUX si hay divergencia. Se marca `[CONFLICT]` cuando se detecta. `[NOT IN DOCS]` cuando un frame mencionado por el usuario no aparece literalmente en los documentos canónicos.

---

## Tabla de contenidos

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Inventario canonical de frames R001](#2-inventario-canonical-de-frames-r001)
3. [Frames documentados (C001–C014)](#3-frames-documentados-c001c014)
   - [R001.C001 — Home / Default](#r001c001--home--default)
   - [R001.C002 — Pricing / Default (B2C Atleta)](#r001c002--pricing--default-b2c-atleta)
   - [R001.C003 — Features / Default](#r001c003--features--default)
   - [R001.C004 — FAQ / Default](#r001c004--faq--default)
   - [R001.C005 — Contact / Default](#r001c005--contact--default)
   - [R001.C006 — CookieBanner / Default](#r001c006--cookiebanner--default)
   - [R001.C007 — CookieBanner / Expanded](#r001c007--cookiebanner--expanded)
   - [R001.C008 — Home / Mobile](#r001c008--home--mobile)
   - [R001.C009 — Pricing / Mobile](#r001c009--pricing--mobile)
   - [R001.C010 — `discarded` (legacy PlanDetail Modal)](#r001c010--discarded-legacy-plandetail-modal)
   - [R001.C011 — Pricing / CardTooltipState](#r001c011--pricing--cardtooltipstate)
   - [R001.C012 — Pricing / TabEntrenadores](#r001c012--pricing--tabentrenadores)
   - [R001.C013 — Pricing / TabSalud](#r001c013--pricing--tabsalud)
   - [R001.C014 — Pricing / TabClubsCentros](#r001c014--pricing--tabclubscentros)
4. [Frames solicitados pero NO documentados literalmente (C015–C027)](#4-frames-solicitados-pero-no-documentados-literalmente-c015c027)
   - [R001.C015 — Empresa / About](#r001c015--empresa--about)
   - [R001.C016 — Carreras / Hub](#r001c016--carreras--hub)
   - [R001.C017 — Carreras / Detalle (puesto)](#r001c017--carreras--detalle-puesto)
   - [R001.C018 — Soporte / HelpHub](#r001c018--soporte--helphub)
   - [R001.C019 — Blog / Hub](#r001c019--blog--hub)
   - [R001.C020 — Blog / Article](#r001c020--blog--article)
   - [R001.C021 — Casos / Hub](#r001c021--casos--hub)
   - [R001.C022 — Press / Kit](#r001c022--press--kit)
   - [R001.C023 — Pricing / AddonModal](#r001c023--pricing--addonmodal)
   - [R001.C024 — Legal / Privacy](#r001c024--legal--privacy)
   - [R001.C025 — Legal / Terms](#r001c025--legal--terms)
   - [R001.C026 — Legal / Cookies](#r001c026--legal--cookies)
   - [R001.C027 — Legal / Notice](#r001c027--legal--notice)
5. [Componentes globales transversales (Header, Footer, Trust)](#5-componentes-globales-transversales)
6. [Flujos FLW R001 (41 flujos)](#6-flujos-flw-r001-41-flujos)
7. [APIs públicas vinculadas a R001](#7-apis-públicas-vinculadas-a-r001)
8. [User Stories y Reglas de negocio (resumen)](#8-user-stories-y-reglas-de-negocio-resumen)
9. [Conflictos detectados (PRD vs UIUX vs Q&A)](#9-conflictos-detectados-prd-vs-uiux-vs-qa)
10. [Open Questions / TBDs](#10-open-questions--tbds)
11. [Reglas de negocio canónicas que aplican a R001](#11-reglas-de-negocio-canónicas-que-aplican-a-r001)

---

## 1. Resumen ejecutivo

- R001 = **Landing pública + Marketing + Legal** = «Bloque 21. Landing Page Pública y Soporte» en PRD §21 y «PARTE II — Landing Page y Flujo Público» §2 en UIUX Master Spec.
- Stack: Next.js App Router · SSG (Static Site Generation) puro · next-intl ES/EN/CA · sin auth.
- Performance budget (más estricto que app autenticada): **LCP < 1.8s · CLS < 0.05 · INP < 100ms · TTFB < 200ms · peso < 800 KB gz · Lighthouse Performance ≥ 95 · JS bundle marketing < 80 KB gz**.
- Branding fijo (no usa los 8 themes de la app), respeta `prefers-color-scheme` y `prefers-reduced-motion`.
- Endpoints públicos: `GET /api/v1/public/plans · GET /status · POST /contact · POST /waitlist · POST /demo-request · GET /kb/categories · GET /kb/articles · GET /kb/articles/:slug`.
- Inventario CANONICAL en PRD/UIUX/Excel = **13 frames `ready` (C001–C014, sin C010)**. Los frames C015–C027 enumerados por el usuario **NO existen literalmente** en PRD/UIUX/Q&A; se documentan abajo como `placeholder_deferred / inferred from CLAUDE.md routes`.

---

## 2. Inventario canonical de frames R001

Fuente: PRD §21.1.1.10 + UIUX §2 + Excel `01_FRAME_REGISTRY` (Figma página `2 — Landing`, fileKey `YYxnM1ZL3VM9VXW3c0NPYj`).

| Frame ID | Screen semantic | Figma node | Tipo / Dimensiones | Status | UIUX § |
|---|---|---|---|---|---|
| R001.C001 | Screen/Public/Home/Default | 6238:5 | 1440×2984 SSG | ready | §2.1 |
| R001.C002 | Screen/Public/Pricing/Default | 6238:14 | 1440×1732 SSG+ISR | ready | §2.3 |
| R001.C003 | Screen/Public/Features/Default | 6238:11 | 1440×2944 SSG | ready | §2.2 |
| R001.C004 | Screen/Public/FAQ/Default | 6341:2 | 1440×900 SSG+ISR | ready | §2.4 |
| R001.C005 | Screen/Public/Contact/Default | 6342:2 | 1440×900 SSR | ready | §2.5 |
| R001.C006 | Screen/Public/CookieBanner/Default | 6336:2 | 1440×900 overlay | ready | §2.10 |
| R001.C007 | Screen/Public/CookieBanner/Expanded | 6337:2 | 1440×900 modal | ready | §2.10 |
| R001.C008 | Screen/Public/Home/Mobile | 6338:2 | 390×844 responsive | ready | §2.1 mobile |
| R001.C009 | Screen/Public/Pricing/Mobile | 6339:2 | 390×844 responsive | ready | §2.3 mobile |
| R001.C010 | (legacy) Pricing/PlanDetail-ModalLegacyArchive | — | — | **discarded** (post-reset 2026-04-18) | — |
| R001.C011 | Screen/Public/Pricing/CardTooltipState | 6238:17 | 1440×1244 hover | ready | §2.3 hover |
| R001.C012 | Screen/Public/Pricing/TabEntrenadores | 7164:2 | 1440×1732 B2B | ready | §2.9 |
| R001.C013 | Screen/Public/Pricing/TabSalud | 7165:2 | 1440×1732 B2B | ready | §2.9 |
| R001.C014 | Screen/Public/Pricing/TabClubsCentros | 7165:177 | 1440×2272 B2B scroll | ready | §2.9 |

**Cobertura total Landing canonical:** 13 frames `ready` · 41 flujos `FLW-0162`–`FLW-0202` · 97 entradas i18n ES/EN (`COPY-0442`–`COPY-0538`) · 19 casos QA (`QA-0096`–`QA-0114`).

---

## 3. Frames documentados (C001–C014)

### R001.C001 — Home / Default

- **Propósito.** Embudo narrativo principal de TrainingView. Comunica UVP en menos de 10s, convierte visitantes en usuarios registrados, establece confianza.
- **Rol target.** Visitante no autenticado (deportista, entrenador, admin de club, profesional salud — sin filtrar).
- **URL canónica.** `/{locale}/` (`/es/`, `/en/`, `/ca/`). Render: SSG.
- **Dimensiones.** Desktop 1440×2984, scroll largo (frame step 2133px en Figma).
- **Estructura / secciones (orden).**
  1. **Header sticky** transparente→sólido (50px scroll trigger). Logo + nav (Funcionalidades, Pricing, Para Entrenadores, Para Clubs, Ayuda) + selector idioma + Iniciar sesión + Empieza gratis.
  2. **Hero** (§2.1.1). H1 max 50 chars + subheadline max 200 chars + CTA primario «Empieza gratis» + CTA secundario «Ver demo» + screencast 30-60s WebM (autoplay desktop muted loop · poster image mobile).
  3. **Social Proof Bar** (§2.1.2). Logos Garmin/Strava/Stripe (active) + Apple Health/Zwift (badge «Próximamente») + texto «Conecta con tu ecosistema» + badge «8 deportes soportados».
  4. **Features Grid** 6 cards (§2.1.3). Calendario, SIKU AI, Dashboard, Red Social, Marketplace pro, Multi-deporte. CSS grid 3col desktop / 2 tablet / 1 mobile. Enlace «Saber más →».
  5. **Segment Cards** 3 horizontales (§2.1.4). Para Deportistas / Para Entrenadores / Para Clubs con CTAs `?intent=athlete|coach|club`.
  6. **Testimonios** carrusel (§2.1.5). Sin autoplay. Si array vacío → `return null` (oculta sección entera).
  7. **CTA Final** (§2.1.6). Banner con fondo `Color/Brand/Primary/900` + headline + botón «Empieza gratis».
  8. **Footer** 4 columnas (§2.7). Marca · Producto · Soporte · Legal + selector idioma.
- **Copy clave (literal).**
  - H1: «Tu entrenamiento deportivo, inteligente y conectado.»
  - Subheadline: «Planifica, entrena, analiza y conecta con la primera plataforma deportiva que integra IA, marketplace de profesionales y red social en un ecosistema multi-deporte.»
  - CTA primario hero: «Empieza gratis» → `/{locale}/app/register`.
  - CTA secundario hero: «Ver demo» → smooth scroll / Lightbox vídeo.
  - Headline CTA Final: «Empieza a entrenar de forma inteligente hoy».
- **Flujos entrada / salida.**
  - Entrada: SEO directo, ad, referido, redirect middleware next-intl.
  - Salida: `FLW-0177` Hero → `R002.C010` register · `FLW-0171..0176` nav → `R001.C002-C005`, `R002.C001/C010` · `FLW-0202..0204` footer → legal.
- **Reglas negocio.** RN-21-001 (sin auth) · RN-21-002 (1 H1, hreflang) · RN-21-003 (WCAG 2.1 AA) · RN-21-004 (LCP <1.8s) · RN-21-008 (security headers) · RN-21-009 (UTM persistence en cookie `tv_attribution`).
- **Estados / variantes.** Default (desktop). Mobile = R001.C008.
- **Componentes referenciados.** `Screen/Public/Home/HeroSection · Component/Marketing/Hero/{HeadlineGroup, CTAGroup, VideoPlayer} · Component/Marketing/SocialProofBar · IntegrationLogo · FeatureCard · SegmentCard · TestimonialCard · TestimonialCarousel · FinalCTA · Motion/{ScrollReveal, ParallaxBg, HoverScaleCTA} · Component/Navigation/LandingHeader · Component/Marketing/Footer`.
- **APIs / datos.** Contenido estático SSG. Sin endpoints en esta página (excepto Plausible analytics 1KB sin cookies).
- **Dependencias.** Bloque 0 (auth/users) downstream para CTA register · Bloque 20 (web app, layout, locale routing) upstream · Bloque 23 (`marketing_leads`).
- **Open questions.** Testimonios placeholder hasta que existan beta testers reales (RN-21-001 prohíbe testimonios ficticios).

---

### R001.C002 — Pricing / Default (B2C Atleta)

- **Propósito.** Punto de decisión económica. Mostrar planes por segmento con comparador y reducir fricción a <30s.
- **Rol target.** Visitante no autenticado evaluando planes de **deportista** (B2C). Tab «Deportistas» activo por defecto.
- **URL canónica.** `/{locale}/pricing` (default tab=athlete). Render: SSG + ISR 1h.
- **Dimensiones.** Desktop 1440×1732.
- **Estructura.**
  1. Header sticky.
  2. **4 tabs** centrados horizontalmente (Desktop) / dropdown (Mobile): «Deportistas» (default) · «Entrenadores» · «Clubs y Centros» · «Profesionales Salud» (CA-21-005).
  3. **Toggle Mensual/Anual** centrado con badge `Ahorra 2 meses` Component/DataDisplay/Badge variant Success. Transición fade-out 150ms → recálculo → fade-in 150ms (CA-21-006).
  4. **3 PricingCards** + plan Free como card simplificada. Plan destacado «Más popular» = `athlete_premium` con borde 2px `color-accent-primary`, badge top-center, scale 1.02 (CA-21-007).
  5. **Comparador expandible** (acordeón) «Comparar todas las funcionalidades» con tabla de features × plan, agrupada por categoría (Entrenamiento, IA, Social, Marketplace, Gestión). Mobile = primera columna sticky (CA-21-008).
  6. **FAQ Pricing inline** 6 preguntas en acordeón: «¿Puedo cambiar de plan en cualquier momento?», «¿Hay período de prueba?», «¿Cómo funciona la facturación?», «¿Puedo cancelar en cualquier momento?», «¿Qué métodos de pago aceptáis?», «¿Los precios incluyen IVA?».
  7. Footer.
- **Copy CTAs (literal).**
  - `BTN-PLAN-FREE`: «Empezar gratis» → `R002.C010 plan=free` (`FLW-0185`).
  - `BTN-PLAN-PRO`: «Empezar Pro» → `R002.C010 plan=pro` (`FLW-0186`).
  - `BTN-PLAN-PREMIUM`: «Empezar Premium» → `R002.C010 plan=premium` (`FLW-0187`).
- **Reglas negocio canónicas (Q&A old D-15-058).** **12 SKUs canónicos** filtrados por tab:
  - Tab Deportistas: `free` (gratis) · `athlete_basic` (9,95 €/mes · 99 €/año) · `athlete_premium` (19,95 € · 199 €) `[Más popular]`.
  - Tab Entrenadores: `coach_basic` (29,95 € · 299 €) · `coach_pro` (49,95 € · 499 €) `[Mejor valor]` · `coach_elite` (79,95 € · 799 €).
  - Tab Profesionales Salud: `health_pro` (29,95 € · 299 €) `[Recomendado]`. **1 plan únicamente** en MVP.
  - Tab Clubs y Centros: `club_basic` (49,95 € · 499 €) · `club_premium` (99,95 € · 999 €) `[Recomendado]` · `club_elite` (199,95 € · 1999 €) · `center_basic` (49,95 € · 499 €) · `center_premium` (99,95 € · 999 €) `[Recomendado]`. **5 planes**.
  - **Distribución 4 segmentos: Deportistas 3 · Entrenadores 3 · Salud 1 · Clubs/Centros 5.**
  - **`center_elite` NO existe** (Q&A old D-15-058 + CLAUDE.md §6).
- **Otras reglas.** Toggle anual con descuento 17% (RN-21-010). IVA incluido B2C / sin IVA + nota «+ IVA aplicable» B2B. Endpoint `GET /api/v1/public/plans?segment={athlete|coach|club|health}` cacheable CDN 1h. Rate limit 30/min/IP.
- **Flujos.** `FLW-0179/0180/0181` switching tabs · `FLW-0181` hover → `R001.C011` · `FLW-0183` toggle billing · `FLW-0185/0186/0187` CTAs plan → `R002.C010` con persistencia plan/interval en sessionStorage · `FLW-0188/0190/0191/0192` deep-links B2B.
- **Estados / variantes.** Default (Atleta) · TabEntrenadores `R001.C012` · TabSalud `R001.C013` · TabClubsCentros `R001.C014` · CardTooltipState `R001.C011` · Mobile `R001.C009`.
- **Componentes.** `Component/Marketing/PricingCard (Featured: T/F · Plan: Free|Pro|Premium · Variant) · Component/Core/Tabs (Underline lg) · Component/Core/Toggle · Component/Marketing/PricingComparator (Collapsed/Expanded) · Component/Core/Accordion (FAQ)`.
- **APIs.** `GET /api/v1/public/plans?segment=…` (ISR 1h). JSON-LD `SoftwareApplication` con `offers` para SEO.
- **Dependencias.** Bloque 15 (subscription_plans, billing) upstream · Bloque 0 (target_role, target_org_type) · Bloque 1 (registro/onboarding pre-selección plan).
- **Open questions.** ¿Add-ons modulares en MVP? — diferidos post-MVP (CLAUDE.md §6).

---

### R001.C003 — Features / Default

- **Propósito.** Vitrina técnica profunda. Catálogo completo de módulos por rol con capturas/GIFs reales.
- **URL canónica.** `/{locale}/features`. SSG.
- **Dimensiones.** Desktop 1440×2944 (scroll largo).
- **Estructura.**
  1. Header de página: H1 «Todo lo que necesitas para entrenar mejor» + subtítulo «Explora las funcionalidades de TrainingView según tu perfil».
  2. **Tabs por rol** (4): Deportistas · Entrenadores · Clubs y Centros · Profesionales de Salud (Component/Core/Tabs Variant Underline).
  3. **AnimatedFeatureCards** grid 2 columnas alternando dirección. Vídeos `<video muted playsinline loop autoplay>` MP4 H.264 sin audio. Cada vídeo < 500 KB. Lazy below-the-fold.
  4. CTA final.
- **Funcionalidades por rol (literal).**
  - **Deportistas:** Calendario inteligente · SIKU AI generación · Dashboard rendimiento personal · Red social · Registro multi-deporte · Garmin/Strava.
  - **Entrenadores:** Gestión deportistas · Editor sesiones avanzado · Calendario compartido · SIKU AI Pro · Marketplace publicar servicios · Dashboard equipo.
  - **Clubs/Centros:** Gestión socios y equipos · Cuotas y facturación · Booking instalaciones · Comunicación centralizada · Dashboard multi-equipo.
  - **Profesionales Salud:** Perfil verificado (KYC) · Marketplace servicios · Gestión pacientes-deportistas · Informes y seguimiento · Integración con entrenadores.
- **Reglas.** Mínimo 6 funcionalidades con icono Lucide + título + descripción + screenshot/GIF (CA-21-003). Cada funcionalidad enlaza a sección KB pública (CA-21-004).
- **Flujos.** `FLW-0198/0199` scroll animations + CTA to pricing.
- **Componentes.** `Screen/Public/Features/Default · Component/Marketing/Media/AnimatedFeatureCard · Component/Core/Tabs`.
- **APIs.** N/A (estático SSG). i18n keys: `landing.features.title`, `landing.features.tabs.[role]`, `landing.features.items.[feature_key].title/desc`.

---

### R001.C004 — FAQ / Default

- **Propósito.** Centro de respuestas pre-venta. Combina KB pública + 12 preguntas curadas (CA-21-016, US-21-008).
- **URL canónica.** `/{locale}/help`. SSG + ISR 1h.
- **Dimensiones.** Desktop 1440×900.
- **Estructura.**
  1. Buscador prominente max-width 640px con `Component/Core/Input/TextField` (Size lg) + icono `lucide-search` + placeholder «¿En qué podemos ayudarte?». Filtro client-side con debounce 300ms.
  2. **Categorías grid 6** (2×3 desktop, 2×3 tablet, 1×6 mobile): Cuenta y Registro · Planes y Facturación · Integraciones · Privacidad y Datos · SIKU AI · Pagos y Métodos. Icono Lucide 32px + título.
  3. **Acordeón** agrupado por categoría. Solo 1 item abierto a la vez. Chevron rota 180° (200ms).
- **12 preguntas core curadas (literal).**
  - Cuenta: «¿Cómo creo mi cuenta?» · «¿Puedo usar TrainingView sin pagar?»
  - Planes: «¿Qué incluye el plan gratuito?» · «¿Cómo cambio de plan?» · «¿Hay prueba gratuita de planes premium?»
  - Integraciones: «¿Cómo conecto Garmin/Strava?» · «¿Qué dispositivos son compatibles?»
  - SIKU AI: «¿Qué es SIKU AI?» · «¿Cómo genera sesiones de entrenamiento?»
  - Privacidad: «¿Mis datos están seguros?» · «¿Cumplís con el RGPD?»
  - Pagos: «¿Qué métodos de pago aceptáis?»
- **Accesibilidad.** `aria-expanded`, `aria-controls`, `role="region"` en panel. Tab + Enter/Space para expandir. Focus visible 2px `color-border-focus`.
- **Flujos.** `FLW-0193/0194/0195` search client-side + category filter + contact fallback.
- **APIs.** `GET /api/v1/public/kb/categories` (públicas) · `GET /api/v1/public/kb/articles?category_id=X&locale=es`. SSG con ISR 1h.

---

### R001.C005 — Contact / Default

- **Propósito.** Canalizar consultas pre-venta y post-venta vía formulario inteligente con campos adaptativos por motivo (US-21-007).
- **URL canónica.** `/{locale}/contact`. Render: **SSR** (no SSG por anti-spam dinámico).
- **Dimensiones.** Desktop 1440×900.
- **Estructura del formulario.**
  - Layout centrado max-width 640px (desktop), 100% + padding 24px (mobile). Auto Layout Vertical gap 24px. `color-surface-elevated` · radius `Radius/xl` (16px) · padding 32px · shadow `Elevation/md`.
  - Campos:
    1. **Selector de motivo** (obligatorio): Ventas · Demo · Partners · Prensa · Soporte técnico · Privacidad · Seguridad (CA-21-014).
       - Privacidad → redirige a `/legal/privacy` con datos DPO (CA-21-015).
       - Seguridad → redirige a `/.well-known/security.txt`.
    2. Nombre (obligatorio).
    3. Email (obligatorio · validación RFC 5322 + DNS MX check).
    4. Empresa (opcional · solo visible cuando motivo ≠ Soporte técnico).
    5. Mensaje (obligatorio · TextArea 4 filas mín · placeholder adaptado).
    6. Honeypot field invisible (display:none).
  - Botón enviar: «Enviar mensaje» (Primary lg, width fill). Estados: Default · Loading (spinner + «Enviando…») · Success («✓ Mensaje enviado»).
- **Estados del formulario.**
  - Success: icono `lucide-check-circle` 48px + «¡Mensaje enviado!» + «Te responderemos en menos de 24 horas laborables.» + enlace «Volver a la página principal».
  - Error rate-limit: toast «Has enviado demasiados mensajes. Inténtalo de nuevo en 60 segundos.»
  - Error servidor: toast «Ha ocurrido un error. Inténtalo de nuevo más tarde.»
- **Reglas negocio.** RN-21-007 anti-spam **4 capas**: (1) honeypot · (2) hCaptcha invisible (activado tras 2º intento misma IP) · (3) rate limit 2/min 5/hora por IP · (4) validación email formato + DNS MX. SLA: demo <24h laborables · contacto <48h · partners/prensa <72h (RN-21-018).
- **Flujos.** `FLW-0196/0197` submit + validation. `FLW-0191` clubs demo prefill desde `R001.C014`.
- **APIs.** `POST /api/v1/public/contact` body `{name, email, reason, company_name, message}` → response 201. Insert en `marketing_leads` con source correspondiente al motivo. Email confirmación automático al visitante. Notificación interna al equipo.
- **Componentes.** `Component/Marketing/ContactForm · Component/Core/{Button, Input/TextField, TextArea, Select}`.

---

### R001.C006 — CookieBanner / Default

- **Propósito.** Banner de consentimiento RGPD. Aparece condicionalmente solo si existen cookies no esenciales activas (RN-21-006).
- **Display.** Barra inferior fixed bottom (overlay) sobre cualquier pantalla pública.
- **Dimensiones.** 1440×900 overlay.
- **Estructura.**
  - 3 CTAs: «Aceptar todas» (Component/Core/Button Primary) · «Solo necesarias» (Secondary) · «Personalizar» (Ghost, expande panel granular = `R001.C007`).
  - Link «Política de privacidad».
- **Reglas.** En core con solo Plausible Analytics (no usa cookies, no requiere consentimiento) **el banner NO se muestra**. Cookie de preferencia `tv_consent` first-party expiración 1 año (CA-21-017/018/019).
- **Flujos.** `FLW-0165/0166/0167/0168/0169/0170` first-load + accept-all + reject + configure + granular save.
- **Componentes.** `Component/Marketing/CookieBanner` State `Default`.
- **5 entradas i18n + 2 QA cases.**

---

### R001.C007 — CookieBanner / Expanded

- **Propósito.** Panel granular para personalización del consentimiento (US-21-009 / CA-21-018).
- **Display.** Modal sobre overlay del banner.
- **Dimensiones.** 1440×900 modal.
- **Estructura.** Tabs por categorías de cookies (Necesarias · Analíticas · Marketing · Funcionales) con toggles ON/OFF + descripción + lista proveedores. Botones «Guardar preferencias» + «Aceptar todas» + «Rechazar todas».
- **Reglas.** Granular save persiste en cookie `tv_consent` JSON `{necessary:true, analytics:bool, marketing:bool, functional:bool}` (CA-21-013).
- **Componentes.** `Component/Marketing/CookieBanner` State `Expanded`.
- **6 entradas i18n + 1 QA case.**

---

### R001.C008 — Home / Mobile

- **Propósito.** Variante mobile del Home. **Documentación pero NO implementación** (CLAUDE.md §1: mobile no se desarrolla aún).
- **URL canónica.** misma `/{locale}/` con detección viewport <768px.
- **Dimensiones.** 390×844 responsive (frame Figma).
- **Estructura.** Hero vertical con texto arriba/video abajo · hamburger menu full-screen · Sticky CTA bottom 56px (44px tap target — CA-21-028) → `R002.C101` mobile register.
- **Reglas.** RN mobile: autoplay video desactivado (poster image), padding-top `env(safe-area-inset-top)`, focus trap en overlay menú.
- **Componentes.** `Component/Navigation/MobileHeader · HamburgerMenu/{Trigger, Overlay, ContentTree} · Component/Marketing/Hero` con layout vertical.
- **Flujos.** `FLW-0200/0201` viewport <768px auto-detect + sticky CTA + safe-area.

---

### R001.C009 — Pricing / Mobile

- **Propósito.** Variante mobile del Pricing. **Documentación pero NO implementación**.
- **Dimensiones.** 390×844 responsive.
- **Estructura.** Tabs scroll horizontal · plan cards stack vertical (carrusel scroll-snap) · plan destacado centrado por defecto (CA-21-007) · sticky CTA bottom · comparador como acordeón con primera columna sticky.
- **Componentes.** Igual que C002 con responsive variants.

---

### R001.C010 — `discarded` (legacy PlanDetail Modal)

- **Status.** **discarded** post-reset 2026-04-18.
- **Razón.** Reemplazado por C011 hover state.
- **Política.** Frame deprecated NO eliminar (RN-21-CR-003 inmutabilidad). Marcado `status="discarded"` en Excel.

---

### R001.C011 — Pricing / CardTooltipState

- **Propósito.** Variante hover desktop-only. Tooltip popup contextual al pasar cursor sobre plan destacado (`PricingCard` State=Hover Featured=true).
- **Dimensiones.** 1440×1244.
- **Activación.** `pointer:fine` (desktop only, no touch). Delay 180ms tras `mouseenter`. Mouseout fade-out 200ms. Keyboard focus equivalente vía `focus-visible` (WCAG 2.1.1).
- **Contenido tooltip.** Features extendidas + breakdown de comisión Stripe/TV + badge «Recomendado».
- **Flujos.** `FLW-0181`.
- **Reglas.** RN-21-CR-003 (estado-as-frame canonical para evitar duplicación).

---

### R001.C012 — Pricing / TabEntrenadores

- **Propósito.** Variante B2B Pricing tab «Entrenadores» activo.
- **Dimensiones.** 1440×1732.
- **Estructura.** 3 plan cards: `coach_basic` (Free hasta 3 atletas) `[CONFLICT con Q&A old: coach_basic en Q&A old NO es Free, es 29,95€/mes; el «Free hasta 3 atletas» que UIUX llama Free es plan `free` transversal limitado por rol]` · `coach_pro` 49,95 € (atletas ilimitados + Train-Link + analytics) [Mejor valor] · `coach_elite` 79,95 € (todo + marketing + referrals).
  - Toggle billing mensual/anual con badge -17%.
  - FAQ inline específica del coach.
  - Footer legal con breakdown comisión: TrainingView 5% + Stripe 1,5% + 0,25 €.
- **Copy CTA.** `BTN-REGISTER-COACH` «Registrarse como Coach» → `R002.C010 role=coach` (`FLW-0188`).
- **Reglas.** RN-21-013 deep-link preserva role=coach. RN-21-CR-006 query param whitelist.

---

### R001.C013 — Pricing / TabSalud

- **Propósito.** Variante B2B Pricing tab «Pro Salud» activo. **1 único plan en MVP** (Q&A old §15).
- **Dimensiones.** 1440×1732.
- **Estructura.** Plan `health_pro` 29,95 € «Recomendado». Features: pacientes ilimitados · historial clínico cifrado AES-256 · integración receta electrónica · informes auditables · compliance AEPD.
  - **Badges compliance** visibles sobre cada plan card: RGPD Art. 9 · AES-256 · AEPD · ENS Nivel Alto.
  - Tooltip detalle: DPA Stripe + ENS Nivel Alto.
  - FAQ inline específica salud (compliance, GDPR, facturación profesional).
- **Copy CTA.** `BTN-REGISTER-HEALTH` «Registrarse Pro Salud» → `R002.C010 role=health` (KYC path activation, `FLW-0190`).
- **Reglas.** KYC profesional obligatorio (CLAUDE.md §6). RN-21-014.
- **`[CONFLICT-MENOR]`.** UIUX §2.3 menciona «3 planes profesionales de salud» pero Q&A old D-15-058 + seed SQL canonical = **1 plan único `health_pro`**. **Prevalece Q&A old → 1 plan**.
- **Open question.** ¿Cuándo se evalúan tiers adicionales `health_pro_basic/premium/elite`? — post-lanzamiento (Q&A old D-15 §12460).

---

### R001.C014 — Pricing / TabClubsCentros

- **Propósito.** Variante B2B Pricing tab «Clubs y Centros» activo. **5 planes** (3 club + 2 center). Scroll page más larga.
- **Dimensiones.** 1440×2272 (scroll).
- **Estructura.**
  - 3 planes club: `club_basic` 49,95 € (hasta 50 socios) · `club_premium` 99,95 € (hasta 200 + multi-sede) `[Recomendado]` · `club_elite` 199,95 € (ilimitado + SLA custom + API).
  - 2 planes center: `center_basic` 49,95 € (hasta 100 socios + booking básico + 1 profesional) · `center_premium` 99,95 € (booking completo + socios ilimitados + profesionales ilimitados + aforo + dashboard) `[Recomendado]`.
  - **`center_elite` NO existe** (CLAUDE.md §6 + Q&A old D-15-058).
  - **ROICalculator** inline: slider de número de socios + breakdown comparativo TV vs competencia (Mindbody, Virtuagym).
  - Variante Enterprise (club_elite) muestra badge amber «SLA custom».
  - Testimoniales de clubs.
  - FAQ B2B: facturación, KYB Stripe Connect Business, multi-usuario, gestión de sedes.
  - **Comisión TrainingView 4%** (frente a 5% Coach).
- **Copy CTAs.**
  - `BTN-REQUEST-DEMO`: «Solicitar demo» → `R001.C005 reason=demo&source=pricing_org` (`FLW-0191`).
  - `BTN-REGISTER-ORG`: «Registrarse» → `R002.C010 role=business_owner` (`FLW-0192`).
- **Componentes.** `Component/Marketing/PricingCard · Component/Marketing/ROICalculator (inferred)`.
- **`[NOTA]`.** UIUX §2.9 nombra los planes club como `Starter/Business/Enterprise`. Esto choca con los códigos canónicos `club_basic/club_premium/club_elite` de Q&A old. **Prevalece Q&A old.** Los nombres comerciales display pueden mantener `Starter/Business/Enterprise` siempre que `subscription_plans.code = club_basic|club_premium|club_elite`. Ver §9 Conflictos.
- **Open question.** ¿Existen planes `center_premium_plus` o variantes para `gym` (target_org_type ARRAY['sports_center','gym'])? — Q&A old confirma que `center_basic/center_premium` aplican a ambos `sports_center` y `gym`.

---

## 4. Frames solicitados pero NO documentados literalmente (C015–C027)

> **Hallazgo crítico.** El usuario solicita extracción de **27 frames** (C001–C027 + 3 mobile C008-C010). Los documentos canónicos PRD/UIUX/Q&A definen **únicamente 13 frames `ready` (C001–C014, sin C010)**.
> Las páginas mencionadas (Empresa, Carreras, Soporte, Blog, Casos, Press, AddonModal, Legal) **existen como rutas** en CLAUDE.md §7 «Auth UX rules → Rutas públicas» (`/empresa, /soporte, /blog, /casos, /press, /carreras, /siku, /legal/*`) pero **NO tienen frame Figma asignado ni spec UIUX dedicada**.
> Este capítulo registra cada frame como `placeholder_deferred` con la información mínima inferida de PRD §21 + CLAUDE.md + UIUX §2.6 (Legal share template).

---

### R001.C015 — Empresa / About

- **Status.** `placeholder_deferred` · `[NOT IN DOCS]`.
- **Ruta inferida.** `/{locale}/empresa` (CLAUDE.md §7 Rutas públicas).
- **Propósito (inferido).** Página About corporativa: misión, visión, equipo, historia, valores VERDEJO PEREZ AIE. NO cubierta por PRD §21.1 (PRD enumera Home, Features, Pricing, FAQ, Contacto, Trust, Legal, Segmentos — NO «Empresa»).
- **Open question P0.** ¿Existe contenido «Empresa/About» canónico? ¿Se reusa página Trust? ¿O es nueva ruta dedicada con secciones Hero + Misión + Equipo + Valores + Timeline + CTA Final?

---

### R001.C016 — Carreras / Hub

- **Status.** `placeholder_deferred` · `[NOT IN DOCS]`.
- **Ruta inferida.** `/{locale}/carreras`.
- **Propósito (inferido).** Hub público de ofertas de empleo de TrainingView. Lista jobs con filtros por departamento, ubicación, modalidad.
- **Referencia parcial.** PRD §27.1.3 (Bloque 27 hr_recruiter) menciona «Sección 2 — Descripción del puesto» pero **eso es backoffice HR**, no landing pública.
- **Open question P0.** ¿Sigue el patrón del MVP (no cubierto en MVP §5) o es post-MVP? ¿Reusa el sistema de marketing_leads o lo gestiona Bloque 27?

---

### R001.C017 — Carreras / Detalle (puesto)

- **Status.** `placeholder_deferred` · `[NOT IN DOCS]`.
- **Ruta inferida.** `/{locale}/carreras/[slug]`.
- **Propósito (inferido).** Detalle de un puesto de trabajo con descripción, requisitos, formulario de aplicación.
- **Open question P0.** Mismo que C016. Estructura form de aplicación = ContactForm reusable o componente nuevo `JobApplicationForm`.

---

### R001.C018 — Soporte / HelpHub

- **Status.** `placeholder_deferred` con cobertura parcial PRD §21.2.3 (KB pública).
- **Ruta inferida.** `/{locale}/soporte` (CLAUDE.md §7) o `/{locale}/help` (PRD §21.2.3, igual que C004 FAQ).
- **`[CONFLICT-DETECTED]`.** PRD §21.2.3 dice: *«Dos superficies: versión pública en landing (`/{locale}/help`, artículos con is_public=true) y versión completa en app autenticada»*. Es decir `/help = R001.C004 FAQ`. Pero CLAUDE.md §7 menciona `/soporte` como ruta pública distinta.
- **Hipótesis (inferida).** `/soporte` = HelpHub completo con: buscador KB · grid categorías · artículos top · CTA Crear ticket · estado del servicio (status page) · contacto. Es decir, una superficie distinta a `/help` (FAQ pre-venta) que sirve también a usuarios autenticados que entran sin login.
- **APIs.** `GET /api/v1/public/kb/*` reutilizable. `GET /api/v1/public/status` (status page).
- **Open question P0.** Aclarar relación FAQ (`R001.C004 = /help`) vs HelpHub (`R001.C018 = /soporte`). ¿Son la misma página? ¿Se fusiona o se mantiene diferenciada?

---

### R001.C019 — Blog / Hub

- **Status.** `placeholder_deferred` · `[NOT IN DOCS]`.
- **Ruta inferida.** `/{locale}/blog`.
- **Propósito (inferido).** Hub editorial / SEO. Lista artículos con filtros por categoría, búsqueda, paginación.
- **Open question P0.** ¿Blog se construye sobre KB pública (`support_kb_articles is_public=true category=blog`) o tabla nueva `blog_posts`? ¿Es post-MVP?

---

### R001.C020 — Blog / Article

- **Status.** `placeholder_deferred` · `[NOT IN DOCS]`.
- **Ruta inferida.** `/{locale}/blog/[slug]`.
- **Propósito (inferido).** Detalle artículo. Layout de lectura (max-width 720px similar a Legal §2.6) + autor + fecha + tags + relacionados + CTA suscripción newsletter.

---

### R001.C021 — Casos / Hub

- **Status.** `placeholder_deferred` · `[NOT IN DOCS]`.
- **Ruta inferida.** `/{locale}/casos`.
- **Propósito (inferido).** Casos de éxito (case studies). Showcase de clubs/coaches/atletas que han adoptado TrainingView. Cada caso con métricas, testimonio, antes/después.
- **Referencia parcial.** UIUX §2.1.5 Testimonials prohíbe testimonios ficticios (RN-21-001). Casos heredarían misma regla.

---

### R001.C022 — Press / Kit

- **Status.** `placeholder_deferred` · `[NOT IN DOCS]`.
- **Ruta inferida.** `/{locale}/press`.
- **Propósito (inferido).** Sala de prensa: contacto press@trainingview.com · descargas brand kit (logos SVG/PNG, fotos founders, screenshots producto en alta resolución) · publicaciones, menciones, awards · línea editorial.
- **Referencia parcial.** UIUX §2 línea 1944 menciona *«Catálogo de descargas (Cards ResourceDownload): Brand Kit Completo (.ZIP con SVG, PNG 2x/3x, EPS para imprenta, manual PDF), Insignia «Powered by TrainingView»»* — esto sugiere que existen specs de assets descargables aunque no la página completa.
- **Open question P0.** ¿Confirmar contacto press email (`press@trainingview.com`)? ¿Brand kit ya producido?

---

### R001.C023 — Pricing / AddonModal

- **Status.** `placeholder_deferred` · `[NOT IN DOCS]`. **Add-ons modulares diferidos post-MVP** (CLAUDE.md §6).
- **Ruta inferida.** Modal sobre `R001.C002` (no es ruta dedicada).
- **Propósito (inferido).** Modal con catálogo de add-ons modulares (extra storage, extra deportistas, módulo facturación pro, módulo eventos…) que se añaden a un plan base.
- **Open question P0.** ¿Existe alguna estructura preliminar o se descarta hasta confirmar?

---

### R001.C024 — Legal / Privacy

- **Status.** `placeholder_deferred` con cobertura UIUX §2.6.
- **Ruta canónica.** `/{locale}/legal/privacy`.
- **Propósito.** Política de Privacidad RGPD. Contenido obligatorio LSSI-CE + RGPD. Datos del DPO. Versión + fecha visible.
- **Layout (UIUX §2.6).** Centrado max-width 720px · padding L/R 24px mobile · `Typography/Body/Md` · line-height 1.7 · spacing entre párrafos 16px · entre secciones 32px. Sidebar TOC sticky desktop · dropdown collapsable mobile.
- **Metadatos versión.** Badge v[N.M] + «Última actualización: DD de mes de YYYY» + acordeón changelog últimas 3 versiones.
- **Reglas.** RN-01-008 consentimiento versionado. RN-21-008 Headers seguridad HTTP. Locale `/es/`, `/en/`, `/ca/`. Meta robots `index`.
- **Implementación.** Markdown/MDX renderizado SSG. Archivos `legal/privacy.es.mdx` con frontmatter `{version, updatedAt, locale}`.

---

### R001.C025 — Legal / Terms

- **Status.** `placeholder_deferred` con cobertura UIUX §2.6.
- **Ruta canónica.** `/{locale}/legal/terms`.
- **Propósito.** Términos de Servicio LSSI-CE.
- **Layout / metadatos / reglas.** Idénticos a `R001.C024 Privacy`. Contenido propio.

---

### R001.C026 — Legal / Cookies

- **Status.** `placeholder_deferred` con cobertura UIUX §2.6.
- **Ruta canónica.** `/{locale}/legal/cookies`.
- **Propósito.** Política de Cookies.
- **Layout / metadatos / reglas.** Idénticos. Tabla con cookies utilizadas (necesarias + analíticas + marketing) con: proveedor, finalidad, duración, opt-out. Coordinación con `R001.C006/C007 CookieBanner`.

---

### R001.C027 — Legal / Notice

- **Status.** `placeholder_deferred` con cobertura UIUX §2.6.
- **Ruta canónica.** `/{locale}/legal/notice`.
- **Propósito.** Aviso Legal (LSSI-CE Art. 10): identidad responsable VERDEJO PEREZ AIE, NIF, domicilio, datos contacto, registro mercantil.
- **Layout / metadatos / reglas.** Idénticos.

---

## 5. Componentes globales transversales

### Header de la Landing (UIUX §2.8)

- **Component/Navigation/LandingHeader** (Desktop) State `Transparent | Solid` (trigger Y > 50px, transición 200ms ease).
- **Component/Navigation/MobileHeader** + `HamburgerMenu/{Trigger, Overlay, ContentTree}`.
- Logo: `Component/Brand/Logo` Variante `Full Color | Monocromo Claro` según state.
- Center nav: «Funcionalidades» · «Pricing» · «Para Entrenadores» · «Para Clubs» · «Ayuda».
- Right: LanguageSelector (ES/EN/CA) + «Iniciar sesión» (Ghost) + «Registrarse» (Primary).
- Sticky transparente sobre hero (`Neutral/0` blanco) → sólido (`color-surface-default + backdrop-filter blur(8px) + opacity 95% + Elevation/sm`).

### Footer Global de la Landing (UIUX §2.7)

- **Component/Marketing/Footer** ThemeMode `Dark` fijo.
- 4 columnas + fila inferior. Background `Color/Brand/Primary/900 (#040D19)` · texto `Neutral/0 (#FFFFFF)`.
- **Columna 1 — Marca.** Logo Monocromo Claro · descripción breve · iconos Instagram, X (Twitter), LinkedIn, YouTube (24px, opacidad 60% → 100% hover).
- **Columna 2 — Producto.** Funcionalidades · Pricing · Integraciones · Para Deportistas · Para Entrenadores · Para Clubs.
- **Columna 3 — Soporte.** Centro de Ayuda · FAQ · Contacto · Estado del Servicio.
- **Columna 4 — Legal.** Términos de Servicio · Política de Privacidad · Política de Cookies · Aviso Legal · Seguridad.
- Fila inferior: separador 1px opacidad 20% · «© 2026 VERDEJO PEREZ AIE. Todos los derechos reservados.» · LanguageSelector ES/EN/CA.
- Mobile: las 4 columnas → acordeones colapsables (solo Marca expandida).

### Trust / Seguridad (UIUX §2.6 nota)

- Ruta `/{locale}/trust` adicional (no en lista C015-C027 del usuario).
- Contenido: infraestructura técnica · cumplimiento RGPD · medidas seguridad · DPA · contacto DPO.
- Publicación obligatoria `/.well-known/security.txt` según RFC 9116 (`security@trainingview.com`, RN-21-012).

### Tokens específicos Landing (UIUX §2.11)

- **Backgrounds.** `color-surface-default = Neutral/50 (#FBFBF9)` claro / `Neutral/900 (#1A1A18)` oscuro · `color-surface-elevated = #FFFFFF | Neutral/800` · `color-brand-primary = Primary/900 (#040D19)` para hero & CTA Final.
- **Brand accents.** `--landing-cta-primary = Primary/500 (#0F3460)` · `--landing-cta-secondary = Secondary/500 (#E94560)` · `color-text-inverse = Neutral/0 (#FFFFFF)`.
- **`[CONFLICT-MENOR]` con CLAUDE.md §5.** Tokens Landing UIUX usan `Primary/500 = #0F3460` y `Primary/900 = #040D19`, mientras CLAUDE.md §5 define brand primary navy `#1e3575` con variants deep `#0F1E4D` / light `#2B4A9F`. **Prevalece CLAUDE.md** (BRAND_SYSTEM canonical post-2026-04-25). Ver §9.
- **Typography.** Inter inmutable. Display/Lg 48px H1 · Display/Md 36px H2 · Heading/Sm H3 · Body/Lg 18px subhead · Body/Sm 14px desc · Body/Xs 12px badges. Line-height 1.1 Display, 1.5 Body.
- **Spacing macro Marketing.** Spacing/20 (80px) a Spacing/24 (96px) padding T/B entre bloques. Max-width interno 1200px (1440px ultra-wide).
- **Motion.** Fast 150ms (hover) · Normal 300ms (apariciones, sticky) · Slow 400-800ms (Hero load, scroll reveals). Easing Entrance `cubic-bezier(0,0,0.2,1)`. Standard `cubic-bezier(0.4,0,0.2,1)`.

---

## 6. Flujos FLW R001 (41 flujos)

| FLW IDs | Categoría | Origen → Destino | US/RN/CA |
|---|---|---|---|
| FLW-0162/0163/0164 | Entry SEO | EXTERNAL → R001.C001/C002/C003 | RN-21-001 · CA-21-002/003/005 |
| FLW-0165 a FLW-0170 | Cookie Banner GDPR | R001.C006 / R001.C007 transitions | US-21-009 · RN-21-011/012 · CA-21-011/012/013/017/018/019 |
| FLW-0171 a FLW-0176 | Home Nav | R001.C001 → R001.C002-C005, R002.C001/C010 | US-21-001/013 · CA-21-034/042 |
| FLW-0177 | Hero CTA | R001.C001 BTN-HERO → R002.C010 | US-21-011 · RN-21-013 · CA-21-034/035 |
| FLW-0179/0180/0181 | Pricing Tabs B2B | R001.C002 ↔ C012/C013/C014 | US-21-005 · CA-21-007/008/009 |
| FLW-0181 hover | Pricing Card Hover | R001.C002 → R001.C011 (desktop pointer:fine) | CA-21-006 |
| FLW-0183 | Toggle Billing | R001.C002 Anual ↔ Mensual badge -17% | RN-21-003 · CA-21-004 |
| FLW-0185/0186/0187 | Plan CTAs | R001.C002 → R002.C010 plan persistence | US-21-011 · RN-21-013/014 · CA-21-034/036 |
| FLW-0188 | Coach register | R001.C012 → R002.C010 role=coach | RN-21-013 · CA-21-038 |
| FLW-0190 | Health register (KYC path) | R001.C013 → R002.C010 role=health | RN-21-014 · CA-21-039 |
| FLW-0191/0192 | Clubs demo+register | R001.C014 → R001.C005 reason=demo / R002.C010 role=business_owner | US-21-012 · RN-21-017 · CA-21-040/041 |
| FLW-0193/0194/0195 | FAQ Interactions | R001.C004 search + category filter + contact fallback | US-21-008 · CA-21-019/020 |
| FLW-0196/0197 | Contact Form | R001.C005 submit + validation | US-21-007/009 · RN-21-006/010 · CA-21-023/024 |
| FLW-0198/0199 | Features Nav | R001.C003 scroll animations + CTA to pricing | US-21-003 · CA-21-016 |
| FLW-0200/0201 | Mobile Auto-detect | R001.C008/C009 viewport <768px + sticky CTA + safe-area | US-21-020/021 · CA-21-025/026/027/028 |
| FLW-0202/0203/0204 | Footer Legal | R001.C001 → External legal + cookies modal | US-21-006/010 · RN-21-011/012 · CA-21-015 |

**Total: 41 flujos FLW-0162 a FLW-0204.**

---

## 7. APIs públicas vinculadas a R001

| Endpoint | Método | Auth | Body / Query | Cache | Rate limit | Frame consumidor |
|---|---|---|---|---|---|---|
| `/api/v1/public/plans` | GET | sin | `?segment=athlete\|coach\|club\|health` | CDN 1h | 30/min/IP | R001.C002, C012, C013, C014 |
| `/api/v1/public/status` | GET | sin | — | CDN 5min | — | R001.C015 inferred · footer |
| `/api/v1/public/contact` | POST | sin | `{name,email,reason,company_name,message}` | — | 2/min · 5/h IP | R001.C005 |
| `/api/v1/public/waitlist` | POST | sin | `{email,name,sport,role_interest}` | — | 3/min · 10/h | (feature flag `landing.beta_waitlist_enabled`) |
| `/api/v1/public/demo-request` | POST | sin | `{name,email,company_name,team_size,sport,message}` | — | 2/min · 5/h | R001.C014 → R001.C005 |
| `/api/v1/public/kb/categories` | GET | sin (public) | `?locale=` | CDN 1h ISR | — | R001.C004, C018 |
| `/api/v1/public/kb/articles` | GET | sin / opcional | `?category_id=&q=&locale=&page=` | ISR 1h | — | R001.C004, C018 |
| `/api/v1/public/kb/articles/:slug` | GET | sin / opcional | — | — | — | R001.C018 (article view) · R001.C020 inferred |

**Headers seguridad obligatorios** (RN-21-008): HSTS · X-Content-Type-Options nosniff · X-Frame-Options DENY · Referrer-Policy strict-origin-when-cross-origin · Permissions-Policy · CSP restrictiva.

---

## 8. User Stories y Reglas de negocio (resumen)

### User Stories US-21 (PRD §21.1.1.2 + §21.1.2.2)

| ID | Frame | Resumen |
|---|---|---|
| US-21-001 | C001 | Visitante entiende UVP en <10s (CA-21-001/002 LCP <1.8s) |
| US-21-002 | C003 | Visitante ve features por módulo (CA-21-003/004 ≥6 con icono+screenshot+enlace KB) |
| US-21-003 | C002 | Comparar planes por segmento con toggle mensual/anual (CA-21-005/006/007/008) |
| US-21-004 | Segment | Página /for-athletes (CA-21-009/010) |
| US-21-005 | C012 | Página /for-coaches (CA-21-011) |
| US-21-006 | C014 | Página /for-clubs con CTA demo (CA-21-012/013) |
| US-21-007 | C005 | Contacto con selector de motivo (CA-21-014/015) |
| US-21-008 | C004 | FAQ ≥12 preguntas (CA-21-016) |
| US-21-009 | C006 | Banner cookies UE (CA-21-017/018/019) |
| US-21-010 | All | Navegar en idioma preferido es/en/ca (CA-21-020/021/022) |
| US-21-011 | C001/C002 | CTA «Empieza gratis» sin tarjeta (CA-21-034/035) |
| US-21-012 | C002 | Plan pre-seleccionado en checkout (CA-21-036/037/038) |
| US-21-013 | All | UTM persistence (CA-21-039/040) |
| US-21-014 | C014 | Demo B2B con form clubs (CA-21-041/042) |

### Reglas de negocio RN-21 (PRD §21.1.1.4 + §21.1.2.4)

- **RN-21-001.** Landing pública sin auth para ninguna página (excepto `/app/`). Endpoints `/api/v1/public/` sin JWT.
- **RN-21-002.** SEO: 1 H1 único · jerarquía sin saltos · canonical con locale prefix · hreflang es/en/ca + x-default=es · sitemap.xml auto.
- **RN-21-003.** WCAG 2.1 AA. Contraste 4.5:1 texto / 3:1 UI. Skip nav. Alt text. Teclado. `prefers-reduced-motion`. `prefers-color-scheme`.
- **RN-21-004.** Performance: LCP <1.8s · CLS <0.05 · INP <100ms. WebP/AVIF + srcset. Fonts `font-display:swap` + preload. JS bundle marketing <80 KB gz.
- **RN-21-005.** i18n: strings en JSON next-intl. URLs locale prefix. Cookie `NEXT_LOCALE` prevalece sobre `Accept-Language`.
- **RN-21-006.** Cookies: Plausible primario (no cookies, no consent). Si analytics con cookies → opt-in granular.
- **RN-21-007.** Anti-spam 4 capas: honeypot · hCaptcha invisible · rate limit por IP · email format + DNS MX.
- **RN-21-008.** Headers: HSTS · X-Content-Type-Options · X-Frame-Options · Referrer-Policy · Permissions-Policy · CSP.
- **RN-21-009.** UTM persistence en cookie `tv_attribution` 30 días. Almacenado en `user_acquisition_source` post-registro.
- **RN-21-010.** Pricing consume `GET /api/v1/public/plans`. IVA incluido B2C. Toggle mensual/anual descuento 17%. CDN 1h.
- **RN-21-011.** Branding fijo. NO usa los 8 themes de la app.
- **RN-21-012.** `/.well-known/security.txt` RFC 9116 con `security@trainingview.com`.
- **RN-21-013.** CTA «Empieza gratis» SIEMPRE → `/register` sin plan de pago. Plan `free` auto-asignado en onboarding.
- **RN-21-014.** CTAs de pago incluyen `plan` e `interval` en query params + sessionStorage.
- **RN-21-015.** `intent` pre-selecciona rol en onboarding pero **NO fuerza asignación** (consistente con CLAUDE.md RN-A-000).
- **RN-21-016.** Cookie `tv_attribution`: utm_source/medium/campaign/content/term + referrer + landing_page + first_visit_at. SameSite=Lax · Secure · HttpOnly=false · Max-Age 30d. Modelo last_touch (default).
- **RN-21-017.** Promo code `?promo=X` persiste en sessionStorage + validación server-side.
- **RN-21-018.** SLA leads: demo <24h laborables · contacto <48h · partners/prensa <72h.
- **RN-21-CR-001..006.** Naming canonical R001.C[NNN] · trazabilidad CA→FLW→QA · inmutabilidad frame ID · sincronía cuádruple Figma↔Excel↔PRD↔UIUX · UTM persistence con last-touch 90d · deep-link query param whitelist sanitizado.

---

## 9. Conflictos detectados (PRD vs UIUX vs Q&A)

### Conflicto C-1 — Número de planes Salud

- **UIUX §2.3 (línea 3176).** «3 planes profesionales de salud con KYC obligatorio + compliance RGPD Art.9 visible.»
- **Q&A old D-15-058 + seed SQL (líneas 911-921).** **1 único plan `health_pro`** en MVP. «Evaluación de tiers adicionales post-lanzamiento» (D-15 §12460).
- **CLAUDE.md §6.** «12 SKUs canónicos … `health_pro`. Distribución 4 segmentos: Deportistas 3 · Entrenadores 3 · **Salud 1** · Clubs/Centros 5.»
- **Resolución.** Prevalece **Q&A old + CLAUDE.md → 1 plan `health_pro`**. `R001.C013` debe mostrar 1 card destacada (no 3). UIUX §2.3 línea 3176 debe corregirse en la próxima revisión.

### Conflicto C-2 — Naming planes club/center

- **UIUX §2.9 (línea 3173).** «3 planes: Starter (hasta 50 socios), Business (hasta 500 + multi-sede), Enterprise (ilimitado + SLA custom + API).»
- **Q&A old D-15-058 + seed SQL.** Códigos canónicos `club_basic` (50 socios) · `club_premium` (200 socios `[CONFLICT-DATO]` UIUX dice 500) · `club_elite` (ilimitado).
- **`[CONFLICT-DATO-INTERNO]`.** Q&A old D-13 §10685 dice «`club_basic = 100 socios`, `club_premium = 500`, `club_elite = 2000`», pero la tabla §188-190 dice «50 / 200 / ilimitado». **Inconsistencia interna en Q&A old.**
- **Resolución preliminar.** Prevalecen códigos `club_basic|club_premium|club_elite` (catálogo Stripe canónico D-15-058). Display labels EN/ES pueden usar nombres comerciales (Starter/Business/Enterprise) siempre que se mapeen 1:1 a los códigos. **Cifras de socios = OPEN QUESTION P0** (ver §10).

### Conflicto C-3 — Tokens Brand Primary

- **UIUX §2.11.** `Primary/500 = #0F3460` · `Primary/900 = #040D19`.
- **CLAUDE.md §5.** Brand/Primary navy `#1e3575` (CTA primary) · variants deep `#0F1E4D` / light `#2B4A9F`.
- **Resolución.** Prevalece **CLAUDE.md** (BRAND_SYSTEM canonical post-2026-04-25). UIUX §2.11 deberá actualizarse al colorset oficial. Marcado `[CONFLICT-MENOR]`.

### Conflicto C-4 — `coach_basic` Free vs paid

- **UIUX §2.9 (línea 3179).** «3 planes coach: Free (máx 3 atletas), Coach Pro (atletas ilimitados…), Coach Premium…»
- **Q&A old.** `coach_basic` = 29,95 €/mes paid · NO existe «Coach Premium», existe `coach_elite`.
- **Resolución.** UIUX usa nombres genéricos no canónicos. **Códigos Stripe canónicos: `coach_basic`, `coach_pro`, `coach_elite`**. El plan «Free» que UIUX llama coach es el `free` transversal limitado por rol, NO `coach_basic`. El UIUX §2.9 línea 3179 debe revisarse y armonizar nombres con códigos.

### Conflicto C-5 — Ruta /help vs /soporte

- **PRD §21.2.3.** `/{locale}/help` = página pública con KB.
- **CLAUDE.md §7.** Rutas públicas incluyen `/soporte` y NO `/help`.
- **PRD §21.1.1.1.** «Ayuda/FAQ (`/{locale}/help` — subconjunto de articulos de KB publicados como publicos + FAQ curada de 12 preguntas pre-venta)».
- **Resolución pendiente.** Aclarar si `/help` y `/soporte` son alias, son páginas distintas (FAQ pre-venta vs HelpHub completo) o se renombra una. **OPEN QUESTION P0**.

### Conflicto C-6 — Inventario frame: 14 vs 27

- **PRD §21.1.1.10.** 13 frames `ready` (C001–C014, sin C010 discarded).
- **CLAUDE.md §1.** «8 portales» pero rutas públicas mencionan empresa, soporte, blog, casos, press, carreras, siku, legal — sin frames asignados.
- **Solicitud usuario.** 27 frames C001–C027 + 3 mobile.
- **Resolución.** Aceptar la discrepancia explícitamente. C015–C027 son frames **a diseñar / pendientes de spec** (`placeholder_deferred`). Bloqueante para arrancar Fase R001 completa. Ver §10 OQ.

### Conflicto C-7 — `intent` parameter en CTA Segmentos

- **UIUX §2.1.4.** CTA Deportistas «Crea tu cuenta de deportista» → `/register?intent=athlete`.
- **CLAUDE.md §6 RN-A-000.** «Auth `CMP-AUTH-INTENT-SELECTOR` guarda `users.initial_intent` pero NO cambia flujo. R004.C001 = Welcome-Atleta (NO Role-Picker).»
- **Resolución.** Compatible. `intent` se persiste en `sessionStorage` + `users.initial_intent` pero el rol se asigna `athlete` por defecto y el upgrade a coach/health/org es post-registro. RN-21-015 lo refuerza: «`intent` pre-selecciona rol en onboarding pero **nunca fuerza la asignación**».

---

## 10. Open Questions / TBDs

### P0 — Bloqueantes para arrancar diseño/dev de R001 completo

1. **OQ-R001-001.** ¿Existen specs PRD/UIUX para los frames C015–C027 (Empresa, Carreras×2, Soporte, Blog×2, Casos, Press, AddonModal, Legal×4)? Si no, ¿se derivan de PRD §21.1.1.1 (Trust, Help, Legal) y se crean nuevos? ¿O se difieren post-MVP?
2. **OQ-R001-002.** Aclarar `/help` (PRD §21.2.3) vs `/soporte` (CLAUDE.md §7). ¿Son la misma página? ¿Renombrar uno?
3. **OQ-R001-003.** Cifras de socios en planes B2B: Q&A old §10685 («club_basic 100, club_premium 500, club_elite 2000») vs §188-190 («50, 200, ilimitado»). ¿Cuál prevalece?
4. **OQ-R001-004.** Brand kit Press (`R001.C022`): ¿está producido (logos SVG/PNG/EPS, manual PDF)? ¿Email `press@trainingview.com` confirmado?
5. **OQ-R001-005.** Add-ons Modal (`R001.C023`): CLAUDE.md §6 dice «diferidos post-MVP». ¿Confirmar `discarded` para MVP?

### P1 — Detalles para corregir

6. **OQ-R001-006.** UIUX §2.3 línea 3176 dice «3 planes salud»; corregir a **1 plan `health_pro`** (Q&A old).
7. **OQ-R001-007.** UIUX §2.9 línea 3179 usa nombres no canónicos «Free/Pro/Premium» para coach; armonizar con `coach_basic/pro/elite`.
8. **OQ-R001-008.** UIUX §2.11 tokens Primary/500=#0F3460 y Primary/900=#040D19; armonizar con CLAUDE.md (`#1e3575`, `#0F1E4D`, `#2B4A9F`).
9. **OQ-R001-009.** ¿`R001.C002 Pricing/Default` activa por defecto la tab «Deportistas» o muestra todos los segmentos? UIUX §2.3 dice tab Atleta default. CLAUDE.md §6 confirma «4 tabs». Confirmar default tab.
10. **OQ-R001-010.** ¿`coach_basic` es plan free dentro de coach o es paid 29,95€? Q&A old confirma paid 29,95€. UIUX §2.9 lo llama «Free» ambiguamente. Aclarar para evitar mal copy.

### P2 — Mejoras / contenido editorial

11. **OQ-R001-011.** Testimonios reales: ¿hay 3-5 beta testers dispuestos a aparecer? Si no → `R001.C001 Testimonials` `return null`.
12. **OQ-R001-012.** Casos de éxito (`R001.C021`): ¿clubs/coaches dispuestos a aparecer con métricas?
13. **OQ-R001-013.** Blog editorial line: ¿quién lo escribe? ¿se reusa KB con flag `is_public+category=blog` o tabla nueva `blog_posts`?
14. **OQ-R001-014.** `landing.beta_waitlist_enabled` feature flag: ¿activado en MVP o solo desactivado?
15. **OQ-R001-015.** Hero video screencast: ¿está grabado? ¿WebM + MP4 H.264 + < 5 MB + subtítulos ES/EN/CA?
16. **OQ-R001-016.** ROICalculator (`R001.C014`): datos comparativos vs Mindbody/Virtuagym ¿confirmados? ¿Slider rangos definidos?

---

## 11. Reglas de negocio canónicas que aplican a R001

> Compendio de reglas RN-21-* + cross-bloque + CLAUDE.md §6 que afectan directamente al desarrollo de R001.

### Auth & Account model (impacto en CTAs y Form)

- **RN-A-000 (CLAUDE.md §6).** Todos los usuarios nacen `athlete`. CTAs de R001 con `?role=coach|health|business_owner` solo persisten `users.initial_intent`, no fuerzan rol. Upgrade a profesional vía Settings post-registro.
- **RN-21-013/014.** CTA «Empieza gratis» SIEMPRE → `/register` sin plan. CTAs de pago incluyen `plan` e `interval`. RN-21-015: `intent` no fuerza rol.
- **CLAUDE.md §6 Auth.** email+password · OAuth Google/Apple/Microsoft · zxcvbn ≥60 · reCAPTCHA v3 · anti-enumeración · JWT 15min · refresh 7/90d · RGPD edad mín **14**.

### Pricing canonical

- **CLAUDE.md §6 + Q&A old D-15-058. 12 SKUs canónicos** (NO 14): `free · athlete_basic · athlete_premium · coach_basic · coach_pro · coach_elite · health_pro · club_basic · club_premium · club_elite · center_basic · center_premium`. **`center_elite` NO existe.**
- **R001.C002 Pricing = 4 tabs.** Distribución: Deportistas 3 · Entrenadores 3 · Salud 1 · Clubs/Centros 5.
- Add-ons modulares **diferidos post-MVP**.

### Checkout / billing

- **CLAUDE.md §6.** Stripe Checkout **hosted** (NO Elements custom). Activación = webhook `checkout.session.completed` firmado. Rate limit 5/user/hora.
- **KYC profesional** banner post-onboarding lazy (Veriff/Sumsub). **KYB org** pre-facturación, Stripe Connect `charges_enabled`.
- **D-15-001/056.** Pricing page pública (`/pricing`) + interna (`/settings/billing`). Endpoint `GET /api/v1/plans` público filtrable por `?role=` y `?org_type=`.

### Mobile policy (CLAUDE.md §1)

- **Mobile NO se desarrolla aún.** R001.C008/C009 (Home/Pricing Mobile) **solo se documentan**, NO se implementan en el ciclo actual.

### Performance & Accessibility

- **RN-21-002/003/004.** WCAG 2.1 AA · LCP <1.8s · CLS <0.05 · INP <100ms · TTFB <200ms · Lighthouse Performance ≥95 · JS bundle marketing <80 KB gz · 1 H1 único · hreflang es/en/ca · sitemap auto · `prefers-reduced-motion` · `prefers-color-scheme`.
- **CLAUDE.md §5.** Radii base 8 · 4px grid · 44px tap target táctil mínimo.

### Privacy & Security

- **RN-21-008/012.** Headers HSTS, X-Content-Type-Options, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy, CSP. `/.well-known/security.txt` RFC 9116 con `security@trainingview.com`.
- **RN-21-006.** Plausible Analytics (sin cookies, sin consent). CookieBanner solo si futuras cookies no esenciales.
- **RN-21-007.** Anti-spam 4 capas en Form Contact.
- **RN-21-009/016.** Cookie `tv_attribution` UTM 30 días, last-touch.
- **CLAUDE.md §7.** Custom rules `tv-cookie-security` (ERROR), `tv-no-hardcoded-secret` (ERROR). Pre-commit hook + CI gate.

### Naming canonical (RN-21-CR-001..006)

- Frame IDs `R001.C[NNN]` 3 dígitos, inmutables tras `design_status=ready`.
- Frames discarded NO se eliminan, se marcan `status="discarded"`.
- Sincronía cuádruple Figma ↔ Excel ↔ PRD ↔ UIUX (cualquier divergencia → registro inmediato `14_OPEN_QUESTIONS`).
- Cada CA-21-NNN debe tener ≥1 FLW-XXXX y ≥1 QA-XXXX.
- Naming convention: en commits, PRs, Jira usar frame ID `R001.C[NNN]` (no screen path completo).
- Deep-link query param whitelist (`plan`, `role`, `intent`, `utm_*`) sanitizada en middleware Next.js.

### i18n

- **RN-21-005.** Strings JSON next-intl. Locales `es`, `en`, `ca` + x-default=es. Cookie `NEXT_LOCALE` prevalece sobre `Accept-Language`.
- **MVP Definition §5.16.** Idiomas MVP: español + inglés + catalán. Resto vía IA post-MVP.

### Routing & SSG

- **PRD §21.1.1.1.** Render SSG puro (excepto Contact `/contact` SSR por anti-spam dinámico). Pricing SSG + ISR 1h. FAQ SSG + ISR 1h.
- **CLAUDE.md §7 Auth UX rules.** Rutas públicas: `/, /login, /register, /recovery, /legal/*, /pricing, /empresa, /contact, /soporte, /blog, /casos, /press, /carreras, /siku`.
- **`robots.txt`** bloquea `/app/` y `/api/`. `sitemap.xml` auto next-sitemap incluye URLs en 3 locales.

---

> **Fin del dossier R001.** Cualquier divergencia detectada en futuras revisiones debe registrarse en `14_OPEN_QUESTIONS` del Excel Handoff y propagarse a este dossier.
