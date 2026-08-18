# R001 — Lote 2 · Marketing extendido + Soporte + Legal

**Bloque:** R001 (Landing pública). **Sub-páginas:** C015 → C027 (13 frames).
**Fuente Figma:** `YYxnM1ZL3VM9VXW3c0NPYj` · página `R001 A R007` (id `8214:7298`).
**Plataforma:** Desktop 1440 únicamente (mobile diferido). **Estado canónico previo:** `placeholder_deferred` en PRD/UIUX/Q&A.
**Fecha extracción:** 2026-04-25 · responsable: Martí Verdejo Amengual.

---

## 0. Resumen ejecutivo

13 de 13 frames `figma_real` — todos tienen contenido literal extraído del Figma (no se generó copy propuesto sin base). Los frames son conversion-grade, listos para handoff dev.

| # | ID frame | Node Figma | Dim. | Status | Nota clave |
|---|---|---|---|---|---|
| 1 | R001.C015 — Empresa/About | `8454:62` | 1440×4400 | figma_real | Hero + Manifesto founder + 3 pilares + 4 perfiles equipo + CTA carreras |
| 2 | R001.C016 — Carreras/List | `8454:66` | 1440×2800 | figma_real | Hero + 8 chips filtro + 8 jobs + bloque "Envía tu CV" |
| 3 | R001.C017 — Carreras/Detail | `8454:70` | 1440×3400 | figma_real | Job Senior Backend + main 3 secciones + sidebar form aplicación |
| 4 | R001.C018 — Soporte/HelpHub | `8455:2` | 1440×3200 | figma_real | Hero search + 6 categorías + 5 articles populares + CTA contacto |
| 5 | R001.C019 — Blog/Hub | `8455:6` | 1440×3400 | figma_real | Hero + 7 chips · 1 destacado + 6 posts grid 3×2 |
| 6 | R001.C020 — Blog/Article | `8455:10` | 1440×4200 | figma_real | Hero + cover + TOC sticky + 6 secciones MDX + 3 related |
| 7 | R001.C021 — Casos/Default | `8455:14` | 1440×3600 | figma_real | Hero + stats bar + 3 cases (Club Náutico, Carlos M, Fed. Pirag.) |
| 8 | R001.C022 — Press/Kit | `8455:18` | 1440×3000 | figma_real | Hero + 4 quick facts + 5 assets descargables + boilerplate + contacto |
| 9 | R001.C023 — Pricing/AddonModal | `8455:22` | 1440×900 (modal 640×640) | figma_real | Modal "Coach Pack" sobre PrBgMini con 3 tarjetas blur backdrop |
| 10 | R001.C024 — Legal/Privacy | `8455:26` | 1440×2512 | figma_real | RGPD/LOPDGDD + 7 secciones + TOC + alert "placeholder estructural" |
| 11 | R001.C025 — Legal/Terms | `8455:30` | 1440×2672 | figma_real | 8 secciones · cláusula Train-Link + ley aplicable Valencia |
| 12 | R001.C026 — Legal/Cookies | `8455:34` | 1440×2192 | figma_real | 5 secciones · 4 cookies técnicas + Plausible (no GA) |
| 13 | R001.C027 — Legal/Notice | `8455:38` | 1440×2352 | figma_real | LSSI-CE · 6 secciones + datos AIE + security@ RFC 9116 |

**Sin huecos críticos.** Único TBD repetido: `CIF`, `domicilio`, `teléfono`, `dpo@`, registro mercantil — esperados (legal handoff).

---

## 1. Convenciones globales heredadas

Patrón compartido por los 13 frames (mismo Header + Footer + tokens):

### 1.1 LandingHeader (72px)
- Wordmark `TrainingView` 32×32 logo + 130×24 texto · navegación 5 ítems centrados a 440px (Producto · Pricing · Empresa · Soporte · Blog).
- Lado derecho 1011×: locale picker `ES ▾`, btn ghost `Iniciar sesión` 140×48, btn primary `Empieza gratis` 160×48.
- Reusable: `CMP-LND-LandingHeader` (idéntico al lote 1).

### 1.2 LandingFooter (460px)
- 4 columnas a 80,64 (1280×260): Brand+social · PRODUCTO · EMPRESA · LEGAL & SOPORTE.
- Social grid 4 iconos (IG, X, LI, YT) 44×44.
- Bottom row 40px: copyright `© 2026 VERDEJO PEREZ AIE · CIF [TBD]` · selector locale `🌐 ES · EN · CA`.
- Reusable: `CMP-LND-LandingFooter`.

### 1.3 Tokens visuales
| Categoría | Token | Uso |
|---|---|---|
| Brand primary | `#1e3575` | CTA primary, héroe accent line, links |
| Accent teal | `#0D9488` | "View" wordmark, success badges |
| Surface | `#fff` / `#f5f5f5` / `#e5e5e5` | bg default / subtle / inset |
| Text | `#171717` / `#737373` | default / muted |
| Border | `#e5e5e5` | divider, card border |
| Tipografía | Inter | escalas 11/13/15/22/26/44 |
| Hero H1 | 44px line-height 64 | "Construimos…" / "Construye con nosotros…" |
| Section H2 | 26-39px | "Nuestra arquitectura…" / "Recursos descargables" |
| Body | 15-17px line-height 22-26 | párrafos, listas |
| Border-radius base | 8px | cards, buttons, inputs |
| Container ancho | 1280px (margen 80px) | excepto modal C023 (640px) |

---

## 2. Frames marketing extendido

### R001.C015 — Empresa/About `figma_real`
**Path:** `/empresa` · **Node:** `8454:62` · **Dim:** 1440×4400 · **Componente página:** `PAGE-R001.C015-empresa-about`.

**Estructura top-level (y absoluto):**
1. **LandingHeader** (0,0,1440×72)
2. **Hero** (0,72,1440×360) — kicker `SOBRE NOSOTROS` + H1 + subtitle.
3. **Manifesto** (0,432,1440×440) — bloque `&quot;El deportista actual vive fragmentado…&quot;` firmado `— Marti Verdejo, founder & CEO`.
4. **Pilares** (0,872,1440×640) — kicker `Tres pilares` + H2 `Nuestra arquitectura de valor` + grid 3×1 (Inteligencia aplicada 🤖 · Ecosistema conectado 🌐 · Multi-deporte real 🏗️) cards 410×360.
5. **Equipo** (0,1512,1440×640) — kicker `EQUIPO` + H2 `Quién está detrás` + grid 4×1 con avatares iniciales (MV/CL/MD/DS) 96×96, nombre + rol + bio 72px (Marti Verdejo · Co-Lead Tech CTO · Marketing Lead · Design Lead).
6. **CTA** (0,2152,1440×280) — `¿Quieres unirte al equipo?` + 2 botones (Ver vacantes 200×52 primary · Contacta 200×52 secondary).
7. **LandingFooter** (0,2432,1440×460).

**Copy literal clave:**
- H1: `Construimos la plataforma deportiva que siempre quisimos usar.`
- Subtitle: `Somos VERDEJO PEREZ AIE. Una agrupación de profesionales del deporte y la tecnología que decidió arreglar la fragmentación del entrenamiento digital.`
- Quote: `"El deportista actual vive fragmentado entre apps que no se hablan. Una para registrar, otra para planificar, un Excel del entrenador, un WhatsApp del equipo. Decidimos eliminar esa fragmentación."`
- Pilar 1 body: `SIKU AI no es un chatbot. Es un agente entrenado en periodización, zonas de intensidad, notación técnica y especificidades de cada deporte. Convierte lenguaje natural en sesiones estructuradas.`
- Pilar 2 body: `Train-Link, red social, chat contextual, gamificación, gestión de equipos. No es una herramienta más: es donde convergen todos los actores del ecosistema deportivo.`
- Pilar 3 body: `Modelo de datos unificado desde el origen. Soporta 8 deportes al lanzamiento con métricas específicas. Integraciones nativas con Garmin, Strava, Apple Health, Zwift.`
- Equipo bios: Marti Verdejo `Sport scientist · Tech entrepreneur. 12 años en el sector deportivo profesional.` · CTO `Arquitectura backend y SIKU AI. Antes en proyectos LLM aplicados.` · Marketing Lead `Posicionamiento, partnerships con federaciones y clubes top.` · Design Lead `UI/UX, design system, accesibilidad WCAG AA.`

**Componentes nuevos:** `CMP-LND-PillarCard` (icon emoji 64×64 + title + body) · `CMP-LND-TeamCard` (avatar 96×96 con iniciales + name + role + bio).
**Componentes reusables:** `LandingHeader`, `LandingFooter`, `Button` (primary/secondary).
**Flujos:** CTA `Ver vacantes` → `/empresa/carreras` (R001.C016) · CTA `Contacta` → `/contact` o `mailto:`.

---

### R001.C016 — Carreras/List `figma_real`
**Path:** `/empresa/carreras` · **Node:** `8454:66` · **Dim:** 1440×2800 · **Componente página:** `PAGE-R001.C016-carreras-list`.

**Estructura top-level:**
1. LandingHeader (0,0,1440×72)
2. **Hero** (0,72,1440×360) — kicker `CARRERAS` + H1 + subtitle.
3. **Filters** (0,432,1440×100) — chips horizontales scroll (8): `Todas las áreas` (active) · `Engineering` · `Design` · `Marketing` · `Sales` · `Operations` · `Remoto` · `On-site Valencia`. Chips 32-136px ancho × 40 alto.
4. **JobList** (0,532,1440×1340) — 8 jobs en filas 1280×96 con padding 32px:
   - **Senior Backend Engineer** (Engineering) — Remoto · Full-time · PostgreSQL · Node.js · Stripe Connect · 5+ años
   - **SIKU AI Engineer (LLM)** — Remoto · Full-time · Python · LLM fine-tuning · vector DBs · 4+ años
   - **Frontend Lead (React/Next)** — Remoto · Full-time · Next.js 15 · TypeScript · Design Systems · 6+ años
   - **Product Designer Senior** (Design) — Remoto · Full-time · Figma · Design Systems · WCAG · 5+ años
   - **Sport Scientist (Content)** (Operations) — Híbrido Valencia · Full-time · Periodización · 8 deportes · investigación · 4+ años
   - **Customer Success Manager** (Operations) — Remoto · Full-time · SaaS B2B · clubs/federaciones · ES/EN · 3+ años
   - **Growth Marketing Manager** (Marketing) — Remoto · Full-time · SEO · paid acquisition · CRO · sport-tech · 4+ años
   - **Sales B2B Lead** (Sales) — Híbrido Valencia · Full-time · SaaS deportivo · clubs/federaciones · 5+ años
   - Trailing CTA bloque CSV (1280×120): título `¿No ves tu rol?` + `Mándanos tu CV. Si encajas, te contactaremos cuando abramos la posición.` + btn `Envía tu CV` 220×48.
5. LandingFooter (0,1872,1440×460).

**Copy literal clave:**
- H1: `Construye con nosotros la plataforma deportiva del futuro.`
- Subtitle: `Buscamos talento sport-tech remoto y on-site (Valencia). Equity, autonomía radical y una misión que importa.`

**Job card pattern:** ancho 1280 alto 96 · padding lateral 32 · L=título 22px (top) + meta-row con badge área 75×20 + descripción 15px · R=link `Ver detalle →` 96×40.

**Componentes nuevos:** `CMP-LND-JobCard` · `CMP-LND-FilterChip` · `CMP-LND-CSVCard` (banner cierre lista).
**Flujos:** Click chip → filtro client-side · Click `Ver detalle →` → `/empresa/carreras/[slug]` (R001.C017) · Click `Envía tu CV` → mailto:carreras@trainingview.com o form modal.

---

### R001.C017 — Carreras/Detail `figma_real`
**Path:** `/empresa/carreras/[slug]` · **Node:** `8454:70` · **Dim:** 1440×3400 · **Componente página:** `PAGE-R001.C017-carreras-detail`.

**Estructura top-level:**
1. LandingHeader (0,0,1440×72)
2. **JobHero** (0,72,1440×360) — breadcrumb 1280×20 (`Empresa › Carreras › Senior Backend Engineer`) · kicker `SENIOR · ENGINEERING · REMOTO` · H1 539×53 + meta-row 4 ítems (`📍 Remoto (UTC ±3h)` · `💼 Full-time` · `💰 €55-75k + equity` · `📅 Inicio inmediato`) · CTA row `Aplica ahora →` 200×48 + `Compartir` 160×48.
3. **Body** (0,432,1440×2400) — grid 2 columnas:
   - **Main** (80,80,800×2200) — 3 secciones con bullets:
     - `Sobre el rol` (0,0,800×147)
     - `Qué harás` (0,179,800×267) — 6 bullets (APIs REST+GraphQL · PostgreSQL ~63 tablas híbrido + JSONB · Train-Link Stripe Connect KYB · pipeline LLM SIKU · mentor PRs · on-call 1 sem/mes).
     - `Qué buscamos` (0,478,800×267) — 6 requisitos (5+ años Node.js+TS · PostgreSQL profundo · Stripe Connect PSD2/SCA · event-driven + WebSockets · inglés fluido · bonus sport-tech).
     - `Qué ofrecemos` (0,777,800×267) — 6 bullets (€55-75k + equity RSU 4y/1y cliff · remoto UTC±3h o híbrido Valencia · 1.500€ home-office + 500€/año formación · 30 días vacaciones · plan carrera · misión real).
   - **Side sidebar sticky** (944,80,440×720) — `Aplica al rol` H + subtitle `Tarda menos de 5 minutos. Te respondemos en 7 días.` + 4 fields (Nombre completo · Email · LinkedIn/GitHub · Por qué encajas opcional 80px) + Up dropzone (`📎 Adjuntar CV (PDF, máx. 5MB)` · `Click o arrastra aquí`) + btn `Enviar candidatura →` 376×48 primary.
4. LandingFooter (0,2832,1440×460).

**Copy literal clave:**
- About: `Buscamos un Senior Backend Engineer para liderar la evolución de nuestra capa de servicios PostgreSQL + Node.js. Trabajarás directamente con el CTO en arquitectura distribuida, integraciones con Stripe Connect (PSD2/SCA) y la pipeline de SIKU AI.`

**Componentes nuevos:** `CMP-LND-JobHero` · `CMP-LND-JobApplyForm` (sidebar con FileDropzone) · `CMP-LND-Breadcrumb` · `CMP-LND-BulletList` (variante con bullet 6×6 disc).
**Flujos:** Submit form → `POST /api/v1/carreras/applications` (multipart) · OAuth LinkedIn opcional pre-fill · CTA `Compartir` → Web Share API.
**API:** `API-POST-carreras-application` con `DTO-CareerApplicationRequest` (name, email, linkedin?, motivation?, cv: File) → `DTO-CareerApplicationResponse` `{ id, submittedAt }`.

---

### R001.C018 — Soporte/HelpHub `figma_real`
**Path:** `/soporte` · **Node:** `8455:2` · **Dim:** 1440×3200 · **Componente página:** `PAGE-R001.C018-soporte-helphub`.

**Estructura top-level:**
1. LandingHeader (0,0,1440×72)
2. **SH search-hero** (0,72,1440×440) — kicker `CENTRO DE AYUDA` + H1 `¿En qué podemos ayudarte?` 68px + subtitle + **SearchBar** centrada 640×56 (icon 🔍 + input placeholder `Busca: ej. "cómo conectar Garmin", "facturación anual", "SIKU AI"...` + btn `Buscar` 140×40).
3. **CG categories** (0,512,1440×780) — H2 `Explora por categoría` centrado 39px + grid 2×3 cards 410×208 separadas 24px:
   - Empezar 🚀 — `Crea tu cuenta y configura tu primer entrenamiento.` — 24 artículos
   - SIKU AI 🤖 — `Cómo generar sesiones con lenguaje natural.` — 18 artículos
   - Calendario 📅 — `Planifica, edita y comparte sesiones.` — 22 artículos
   - Performance 📊 — `CTL/ATL/TSB, PRs, análisis de carga.` — 15 artículos
   - Integraciones 🔌 — `Garmin, Strava, Apple Health, Zwift, FIT.` — 12 artículos
   - Cuenta y facturación 💳 — `Planes, pagos, cancelación, facturas.` — 19 artículos
4. **PA Articulos populares** (0,1292,1440×520) — H2 + lista 5 rows 1280×52 cada una con `título / categoría · X min lectura` izq + `Xk vistas →` der:
   - Cómo conectar Garmin Connect (paso a paso) · Integraciones · 4 min · 12.4k
   - Mi primer entrenamiento con SIKU AI · SIKU AI · 6 min · 9.8k
   - Cancelar o cambiar mi plan de suscripción · Cuenta y facturación · 2 min · 7.2k
   - Cómo interpretar CTL, ATL y TSB · Performance · 8 min · 6.5k
   - Train-Link: cómo encontrar un entrenador · Train-Link · 5 min · 5.1k
5. **CT contacto** (0,1812,1440×280) — `¿No encuentras lo que buscas?` + subtitle `Nuestro equipo te responde en menos de 24h laborables.` + 2 botones (`Contacta soporte` 200×52 primary · `Status del servicio` 180×52 secondary).
6. LandingFooter (0,2092,1440×460).

**Componentes nuevos:** `CMP-LND-HelpSearchHero` · `CMP-LND-HelpCategoryCard` (icon 56×56 + title + desc + count) · `CMP-LND-HelpArticleRow`.
**Flujos:** Submit search → `/soporte/buscar?q=` (no diseñado · OQ) · Click categoría → `/soporte/categoria/[slug]` · Click artículo → `/soporte/articulo/[slug]` · CTA Contacta → `/contact` o widget Intercom · Status → `https://status.trainingview.com`.
**API:** `API-GET-help-search`, `API-GET-help-categories`, `API-GET-help-popular`.

---

### R001.C019 — Blog/Hub `figma_real`
**Path:** `/blog` · **Node:** `8455:6` · **Dim:** 1440×3400 · **Componente página:** `PAGE-R001.C019-blog-hub`.

**Estructura top-level:**
1. LandingHeader (0,0,1440×72)
2. **Hero** (0,72,1440×300) — kicker `BLOG` + H1 `Conocimiento deportivo aplicado` 68px + subtitle.
3. **Cats chips** (0,372,1440×80) — 7 chips 32px alto: `Todos` (active) · `SIKU AI` · `Periodización` · `Casos de éxito` · `Producto` · `Industria` · `Tutoriales`.
4. **Feat featured post** (0,452,1440×440) — split 50/50:
   - **FI cover** (80,70,640×300) con badge `DESTACADO` 79×24 esquina sup-izq.
   - **FT contenido** (768,70,592×300) — meta `SIKU AI · 8 min lectura` + H2 `Por qué construimos SIKU desde cero en lugar de usar ChatGPT` 100px (4 líneas) + autor `Marti Verdejo · 18 abril 2026` + descripción 31-66px + meta `Lee 8 min · Para entrenadores y deportistas avanzados` + CTA `Leer artículo →` 180×44.
5. **BG grid últimos artículos** (0,892,1440×1480) — H2 `Últimos artículos` + grid 3×2 cards 410×420 separadas 24px:
   - Row 1:
     - `5 plantillas SIKU para coaches de triatlón` · SIKU AI · Marti Verdejo · 12 abr · 6 min
     - `Bloque base de 8 semanas para Half-Ironman` · Periodización · Sport Lab · 8 abr · 9 min
     - `Train-Link: nuevo sistema de reviews bidireccional` · Producto · Producto TV · 5 abr · 3 min
   - Row 2:
     - `Cómo el Club Náutico Levante redujo 70% el tiempo de gestión` · Casos de éxito · Equipo TV · 1 abr · 7 min
     - `Estado del sport-tech 2026: 5 tendencias` · Industria · Industria · 28 mar · 11 min
     - `Conecta tu Garmin Forerunner en 90 segundos` · Tutoriales · Soporte · 25 mar · 2 min
6. LandingFooter (0,2372,1440×460).

**Card pattern:** Im 410×200 (cover) con badge categoría 16,16 · TW 378×180 (text well) padding 16: H3 346×52 + meta `autor · fecha · X min` + link `Leer artículo →` 180×20.

**Componentes nuevos:** `CMP-LND-BlogFeaturedCard` (split layout) · `CMP-LND-BlogPostCard` · `CMP-LND-CategoryChip` (variante h=32).
**Flujos:** Click chip → filtro `?category=` · Click card → `/blog/[slug]`.
**API:** `API-GET-blog-posts?category=&page=`, `API-GET-blog-featured`.

---

### R001.C020 — Blog/Article `figma_real`
**Path:** `/blog/[slug]` · **Node:** `8455:10` · **Dim:** 1440×4200 · **Componente página:** `PAGE-R001.C020-blog-article`.

**Ejemplo extraído:** post canónico de SIKU AI (`Por qué construimos SIKU desde cero en lugar de usar ChatGPT`).

**Estructura top-level:**
1. LandingHeader (0,0,1440×72)
2. **HH article-hero** (0,72,1440×440) — breadcrumb centrado 880×20 (`Blog › SIKU AI`) · H1 1100×128 (4 líneas) · meta-row 600×40 centrada con avatar 40×40 + nombre + rol + fecha + tiempo lectura.
3. **Cov cover** (0,512,1440×460) — imagen 1280×420 contenida (margen 80).
4. **Bd body** (0,972,1440×2400) — grid 2 columnas:
   - **TOC sticky** (80,64,240×400) — header `CONTENIDO` 13px uppercase + 6 entradas: `1. El problema · 2. Por qué no GPT-4 directo · 3. Arquitectura SIKU · 4. Datos y entrenamiento · 5. Resultados primer trimestre · 6. Roadmap`.
   - **Ma main MDX** (384,64,720×2200) — 6 secciones con H2 34px + body 720×150 + 1 callout-quote (Q) 720×120.
5. **Rel related** (0,3372,1440×440) — H2 `Sigue leyendo` + grid 3×1 cards 410×260 (cover 410×140 + tw 378×100 con categoría chip 13px + H3 52px + tiempo lectura): 5 plantillas SIKU · Bloque base 8 sem · Train-Link reviews.
6. LandingFooter (0,3812,1440×460).

**Copy literal MDX (primeras 6 secciones):**
- §1 El problema (lead): `Cuando empezamos TrainingView, evaluamos seriamente apoyarnos en GPT-4 para generar las sesiones de entrenamiento. Es lo barato, lo rápido y lo que todo el mundo hace. Sin embargo, tras 6 meses de pruebas con entrenadores reales descubrimos algo: GPT-4 falla en lo que más importa.`
- §1 cont: `Una sesión de entrenamiento estructurada no es texto creativo. Es una secuencia precisa de bloques con zonas de intensidad, duraciones, repeticiones y propósitos fisiológicos específicos. GPT-4 entiende el lenguaje, pero no entiende periodización.`
- §1 callout (Q): `"GPT-4 me sugirió hacer un VO2max de 8 series de 4 minutos al 100% para una atleta de 60 años con FCMax 165. Esto no es solo malo: es peligroso."`
- §2: 3 razones técnicas (inconsistencia notación · razonamiento CTL/ATL · restricciones por deporte).
- §3 Arquitectura: 4 piezas (parser semántico · razonador periodización Banister/PMC · generador validado · validador seguridad fisiológica).
- §4 Datos: corpus +12 entrenadores certificados (UCI, RFEN, RFEA) · 8.400 sesiones · 2.100 mesociclos · 480 macrociclos.
- §5 Resultados: 67% coaches >5h/semana ahorradas · 84% sesiones aceptadas sin edición · 0 incidentes.
- §6 Roadmap: Q3-2026 Garmin tiempo real · Q4-2026 SIKU natación + análisis vídeo · 2027 deportes equipo (fútbol, baloncesto).

**Componentes nuevos:** `CMP-LND-ArticleHero` (con breadcrumb + meta-author) · `CMP-LND-ArticleTOC` (sticky scroll-spy) · `CMP-MDX-Quote` (callout 720×120) · `CMP-LND-RelatedPostCard` (variante simplificada).
**Flujos:** Click TOC → scroll suave a sección · Click related → `/blog/[slug2]`.
**MDX shortcodes esperados:** `<Quote>`, `<H2 id>`, `<RelatedGrid>`.

---

### R001.C021 — Casos/Default `figma_real`
**Path:** `/casos` · **Node:** `8455:14` · **Dim:** 1440×3600 · **Componente página:** `PAGE-R001.C021-casos-default`.

**Estructura top-level:**
1. LandingHeader (0,0,1440×72)
2. **Hero** (0,72,1440×360) — kicker `CASOS DE ÉXITO` + H1 `Equipos reales, resultados reales.` + subtitle.
3. **SB stats bar** (0,432,1440×180) — 4 stats 260×80 cada uno (gran cifra 48px + label 16px):
   - **+2.400** deportistas activos beta
   - **+180** entrenadores certificados
   - **+27** clubes y centros
   - **67%** tiempo gestión ahorrado
4. **CS case cards** (0,612,1440×2200) — 3 cards full-width 1280×576 padding 48 con layout 2 columnas:
   - **Cs-Club Náutico Levante** (Natación · 320 socios · `Reducción 70% tiempo gestión`):
     - Quote: `"Pasamos de Excel + WhatsApp + Calendar a una sola plataforma. La generación de planes con SIKU nos ahorra 8h/semana al cuerpo técnico."`
     - 4 bullets cómo lo usan: Calendario compartido multi-equipo · Planes generados por SIKU + revisión coach · Comunicación centralizada con padres/atletas · Reporting agregado mensual.
   - **Cs-Carlos M. Coaching** (Triatlón · 28 atletas · `Ahorro 13h/semana`):
     - Quote: `"Tenía mi negocio paralizado por el tiempo administrativo. Train-Link y SIKU me devolvieron las tardes para programar de verdad."`
     - 4 bullets: SIKU draft inicial · Stripe Connect cobros · Pipeline KYC verificado · Panel performance unificado.
   - **Cs-Federación Española de Pirag.** (Piragüismo · 6 clubes federados · `Datos en tiempo real, 0 formularios`):
     - Quote: `"Necesitábamos vista cross-club para programa nacional sub-23. TrainingView nos da datos consolidados sin pedir a cada club que rellene formularios."`
     - Texto único: `Multi-tenant federación · Permisos granulares · Export FIT para análisis externo · Métricas específicas piragüismo`.
5. **CTA** (0,2812,1440×280) — `¿Quieres ser el próximo caso de éxito?` + subtitle `Demos personalizadas para clubes, federaciones y centros.` + btn primary `Solicita una demo` 220×52.
6. LandingFooter (0,3092,1440×460).

**Card pattern (CaseCard):** `lf` (48,48,420×480) logo cuadrado 96×96 con iniciales + name H 27px + sport-line + badge metric (420×80 destacado fondo claro con `RESULTADO CLAVE` uppercase + valor 22px). `rt` (516,48,688×480) H2 31px + quote 72px + label `CÓMO LO USAN` + lista bullets 24px + CTA `Leer caso completo →` 180×40.

**Componentes nuevos:** `CMP-LND-StatsBar` (4 cifras horizontal) · `CMP-LND-CaseCard` (split layout con metric highlight) · `CMP-LND-MetricBadge`.
**Flujos:** Click CTA `Solicita demo` → `/contact?intent=demo` o Calendly · Click `Leer caso completo` → `/casos/[slug]` (no diseñado · OQ).
**API:** `API-GET-cases-list`, `API-GET-cases-stats`.

---

### R001.C022 — Press/Kit `figma_real`
**Path:** `/press` · **Node:** `8455:18` · **Dim:** 1440×3000 · **Componente página:** `PAGE-R001.C022-press-kit`.

**Estructura top-level:**
1. LandingHeader (0,0,1440×72)
2. **Hero** (0,72,1440×300) — kicker `PRESS KIT` + H1 `Recursos para periodistas y partners` + subtitle.
3. **QF quick facts** (0,372,1440×300) — grid 4×1 cards 304×170 padding 24:
   - Fundada · `2025` · `Verdejo Perez AIE`
   - HQ · `Valencia, ES` · `Equipo distribuido`
   - Sector · `Sport-Tech` · `SaaS B2B/B2C`
   - Estado · `Beta abierta` · `Lanzamiento 2026`
4. **RS recursos descargables** (0,672,1440×640) — H2 `Recursos descargables` + grid vertical 5 rows 1280×68 padding 24:
   - 📦 **Logo pack (SVG + PNG)** — `Logos full-color, monocromo, sobre fondo claro y oscuro. ZIP 4MB.`
   - 📸 **Screenshots producto (8 capturas HD)** — `Calendario, dashboard, SIKU AI, Train-Link, móvil. ZIP 28MB.`
   - 📄 **Fact sheet (PDF)** — `Datos de producto, modelo de negocio, hitos. PDF 3MB.`
   - 👥 **Biografías equipo y founder** — `CVs cortos del equipo fundador con foto profesional. ZIP 6MB.`
   - 🎨 **Guía de marca** — `Colores, tipografías, tono de voz, dos and donts. PDF 12MB.`
   - Cada row tiene btn `↓ Descargar` 140×36 a la derecha.
5. **BP boilerplate** (0,1312,1440×520) — H2 `Boilerplate corporativo` + bloque 1080×260 padding 40 con párrafo único + btn `📋 Copiar texto` 150×32.
   - Boilerplate (literal): `TrainingView es una plataforma SaaS global de entrenamiento deportivo desarrollada por VERDEJO PEREZ AIE. Integra en un único ecosistema digital la planificación con IA generativa (SIKU AI), el registro multi-fuente, el análisis de rendimiento, el marketplace profesional (Train-Link) y la red social deportiva. Soporta 8 deportes desde el lanzamiento y conecta a deportistas, entrenadores, clubes, profesionales de salud, centros deportivos, organizadores de eventos y marcas en una plataforma única. Fundada en 2025, con sede en Valencia (España), TrainingView atiende mercados B2C y B2B en español, inglés y catalán.`
6. **CP contacto prensa** (0,1832,1440×180) — H3 `Contacto prensa` + `prensa@trainingview.com · Respuesta <24h laborables` + btn `Enviar email` 180×44.
7. LandingFooter (0,2012,1440×460).

**Componentes nuevos:** `CMP-LND-QuickFactCard` · `CMP-LND-PressAssetRow` (icon + title + desc + download btn) · `CMP-LND-BoilerplateBlock` (con copy-to-clipboard).
**Flujos:** Click `Descargar` → `GET /api/v1/press/assets/[id]` (signed URL S3) · Click `Copiar texto` → `navigator.clipboard.writeText()` con toast `Copiado al portapapeles` · Click `Enviar email` → `mailto:prensa@trainingview.com`.
**API:** `API-GET-press-asset-url` (devuelve signed URL temporal).

---

### R001.C023 — Pricing/AddonModal `figma_real`
**Path:** overlay sobre `/pricing` · **Node:** `8455:22` · **Dim:** 1440×900 (canvas) modal interno **640×640** centrado · **Componente página:** `MODAL-R001.C023-pricing-addon`.

**Estructura top-level:**
1. **PrBgMini** (0,0,1440×900) — landing pricing reducida visible en blur de fondo: miniHeader 1440×56 (logo + locale + 2 btns 110×32 / 130×32) + Hm hero mini con kicker `Precios simples · sin sorpresas` + H 42px `3 planes universales. Paga solo lo que necesitas.` + CS 3 cards skeleton 410×500 (Free €0 · Pro €9,95 · Elite €19,95) cada una con 6 features genéricas.
2. **Overlay** (0,900,1440×900) — capa semi-transparente que oscurece el fondo (rgba(0,0,0,0.5) sobre PrBgMini) — backdrop click cierra modal.
3. **AddonModal** (centro, 640×640) — contenedor blanco con border-radius 16 y shadow elevation:
   - **H header** (32,32,576×56) — emoji icon `🎯` 56×56 + textstack `Coach Pack` (H 27px) + `Add-on modular · Cancelable en cualquier momento` (subtitle 15px). Btn cerrar `✕` 36×36 esquina sup-der.
   - Body párrafo (32,108,576×60) — `Añade capacidades profesionales de entrenador a tu plan base. Ideal si gestionas una cartera de atletas y quieres monetizar tus servicios con Train-Link Pro sin saltar al plan Elite completo.`
   - **Prc price-row** (32,188,576×60) — `+€19/mes sobre tu plan base` + toggle `Anual` 45×22 con label `Ahorra 17%`.
   - **li features** (32,304→612, 8 rows 24px) con `✓` verde + texto:
     - Gestión ilimitada de cartera de atletas
     - Train-Link Pro (perfil destacado + analytics)
     - Stripe Connect KYB completo (cobro automatizado)
     - Facturación profesional con serie propia
     - Plantillas avanzadas de sesiones por deporte
     - Panel performance unificado por atleta
     - Comisión Train-Link reducida a 5%
     - Soporte prioritario por email
   - **Ac actions row** (32,684,576×44) — `Cancelar` (220×44 ghost) + `Activar Coach Pack →` (346×44 primary).

**Notas técnicas:**
- Modal triggered desde C006 Pricing al click en addon card.
- Dialog Radix con `<Dialog.Overlay>` + `<Dialog.Content>` con focus-trap.
- Aria-labelledby al H título.
- Cerrar con `Esc` o backdrop click.

**Componentes nuevos:** `CMP-LND-AddonModal` (Radix Dialog) · `CMP-LND-PriceToggle` (Mensual ↔ Anual) · `CMP-LND-FeatureCheckList`.
**Flujos:** Click `Activar Coach Pack →` → `POST /api/v1/billing/addons` con `{ addonId: "coach_pack", interval: "monthly|annual" }` → redirect Stripe Checkout `checkout.session.completed` webhook activa addon · Click `Cancelar` o backdrop o Esc → cierra modal sin acción.
**API:** `API-POST-billing-addon-checkout` con `DTO-AddonCheckoutRequest`.
**Seguridad:** Stripe Checkout hosted (NO Elements custom) · webhook firmado.

---

## 3. Frames legales

Los 4 documentos legales (C024-C027) comparten la misma estructura macro y solo divergen en las secciones de body. Documento la plantilla común una vez y luego variantes específicas.

### 3.1 Plantilla común LegalLayout

**Path pattern:** `/legal/[doc]` · **Componente shell:** `CMP-LND-LegalLayout`.

**Estructura macro repetida en C024-C027:**
1. LandingHeader (0,0,1440×72)
2. **Hero legal** (0,72,1440×280) — Bc breadcrumb 880×20 centrado (`Legal › [DOC UPPERCASE]`) + H1 60px centrado a 170,96,1100 + **VC version-chip** centrado 32px (`Versión X.Y · Última actualización: 24 de abril de 2026`).
3. **Body** (0,352,1440×variable) — grid 2 columnas:
   - **TOC sticky** (80,64,240×400) — header `CONTENIDO` 13px uppercase + N entries 16px (numeradas) + separator + header `VERSIONES` + 2 links (`Ver historial` · `Descargar PDF`).
   - **Main** (400,64,720×variable) — lead párrafo 72px + **AL alert-box** 720×80 amarillo (icon ⚠ 24×24 + textstack `Documento legal vinculante` H 15px + `Este texto es un placeholder estructural pendiente de revisión legal final.` 15px) + N secciones `S-N` cada una 720×153 (H2 29px + body 108px) o 720×329 si lleva sub-bullets 6×6 disc 28px.
4. **CCT contacto-call-to-action** (0,bottom-180,1440×180) — H3 `¿Dudas sobre este documento?` + `Contacta con privacidad@trainingview.com (DPO TBD) o usa el formulario de contacto.` + btn `Contactar` 160×48 a la derecha.
5. LandingFooter (final).

**Componentes nuevos compartidos:**
- `CMP-LND-LegalLayout` (shell completo)
- `CMP-LND-LegalTOC` (con scroll-spy + 2 enlaces fijos `Ver historial` y `Descargar PDF`)
- `CMP-LND-LegalAlertBox` (warning amarillo `Documento legal vinculante`)
- `CMP-LND-LegalSection` (H2 + body + bullets opcionales)
- `CMP-LND-LegalVersionChip` (version + fecha)

**OQ legal:** todos comparten `[TBD]` en CIF, domicilio, teléfono, registro mercantil, dpo@. Se llenan en pre-launch con asesor legal.

---

### R001.C024 — Legal/Privacy `figma_real`
**Path:** `/legal/privacidad` · **Node:** `8455:26` · **Dim:** 1440×2512 · **Componente página:** `PAGE-R001.C024-legal-privacy`.

**TOC (7 secciones):**
1. Responsable del tratamiento
2. Datos que tratamos
3. Finalidades y bases jurídicas
4. Conservación
5. Derechos ARCO+P
6. Transferencias internacionales
7. Reclamación AEPD

**Marco regulatorio citado:** Reglamento (UE) 2016/679 RGPD · Ley Orgánica 3/2018 LOPDGDD · Art. 6.1.a/b/c/f · Art. 8 (edad 14) · Art. 9 (categorías especiales).

**Lead literal:** `En VERDEJO PEREZ AIE (en adelante, "TrainingView") nos comprometemos a proteger tu privacidad y a tratar tus datos personales con la máxima transparencia y seguridad, conforme al Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD).`

**Bullets clave §2:**
- Identificativos: nombre, email, foto, fecha de nacimiento
- Actividad: GPS, FC, potencia, swolf, vert, segmentos
- Pago: tarjeta procesada por Stripe (no almacenamos PAN)
- Health: solo con consentimiento explícito Art. 9

**§4 Conservación:** activa indefinido · cancelación 90 días retención reactivación · datos fiscales 5 años (Ley 58/2003).
**§5 ARCO+P:** Acceso, Rectificación, Supresión, Oposición, Portabilidad, Limitación · plazo 1 mes (prórroga 2).
**§6 Transferencias:** Stripe (USA, DPF) · AWS EU-West-3 Paris · OpenAI/Anthropic (USA, DPF + cláusulas tipo) · lista en `/trust`.
**§7 Reclamación:** AEPD `www.aepd.es`.

---

### R001.C025 — Legal/Terms `figma_real`
**Path:** `/legal/terminos` · **Node:** `8455:30` · **Dim:** 1440×2672 · **Componente página:** `PAGE-R001.C025-legal-terms`.

**TOC (8 secciones):**
1. Aceptación y partes
2. Descripción del servicio
3. Cuenta de usuario
4. Suscripciones y pagos
5. Marketplace Train-Link
6. Propiedad intelectual
7. Limitación de responsabilidad
8. Ley aplicable y jurisdicción

**Versión:** 3.4 · 24 abr 2026.

**§3 Cuenta:** edad mínima **14 años** (RGPD Art. 8) · custodia credenciales · notificación inmediata acceso no autorizado.

**§4 Pagos bullets:**
- Pagos procesados por Stripe (PSD2/SCA)
- IVA incluido para B2C, desglose para B2B
- Trial 14 días sin cargo para Pro/Elite
- Cancelación inmediata desde panel

**§5 Train-Link:** profesionales = contratantes independientes (NO empleados). Comisiones: **5% transacciones, 4% clubes, 3% con add-on Train-Link Pro**.
**§7 Limitación:** NO sustituye consejo médico. SIKU AI = orientativo. Responsabilidad max = importe pagado últimos 12 meses.
**§8 Jurisdicción:** legislación española · B2C fuero del consumidor · B2B juzgados Valencia capital.

---

### R001.C026 — Legal/Cookies `figma_real`
**Path:** `/legal/cookies` · **Node:** `8455:34` · **Dim:** 1440×2192 · **Componente página:** `PAGE-R001.C026-legal-cookies`.

**TOC (5 secciones):**
1. Qué son las cookies
2. Cookies que usamos
3. Analítica con Plausible
4. Cookies de terceros
5. Cómo gestionar cookies

**Versión:** 1.3 · 24 abr 2026.

**Marco regulatorio:** Directiva ePrivacy + guía AEPD cookies.

**§2 Cookies técnicas (4 bullets):**
- `tv_session`: cookie técnica de sesión, expira al cerrar navegador
- `tv_consent`: registra tus preferencias de cookies, 1 año
- `tv_locale`: idioma seleccionado, 1 año
- `tv_attribution`: UTMs de origen para atribución, 30 días

**§3 Plausible Analytics:** **NO usa cookies, NO recopila datos personales**. Métricas anónimas agregadas (páginas, países, navegador). Por eso **NO se muestra banner de cookies**.
**§4 Terceros:** Stripe (durante checkout, esencial) · YouTube (vídeos embebidos blog, opcional con consent).
**§5 Gestión:** desde navegador o banner inferior o config cuenta.

**Decisión arquitectural canónica:** Plausible (no GA) → **no banner cookies obligatorio**. Esto es consistente con CookieBanner ya creado: solo se activa si user añade tracking opcional (YouTube, etc.). C026 es una alternativa a la modal C007 (lectura larga vs banner inline).

---

### R001.C027 — Legal/Notice `figma_real`
**Path:** `/legal/aviso-legal` · **Node:** `8455:38` · **Dim:** 1440×2352 · **Componente página:** `PAGE-R001.C027-legal-notice`.

**TOC (6 secciones):**
1. Datos identificativos del titular
2. Objeto
3. Condiciones de uso
4. Propiedad intelectual
5. Exclusión de garantías
6. Legislación aplicable

**Versión:** 1.0 · 24 abr 2026.

**Marco regulatorio:** Ley 34/2002 LSSI-CE.

**§1 Datos titular (literal):**
- Razón social: VERDEJO PEREZ AIE (Agrupación de Interés Económico)
- CIF: `[TBD]`
- Domicilio social: `[Calle TBD, código postal TBD], Valencia, España`
- Datos registrales: `Inscrita en el Registro Mercantil de Valencia, Tomo [TBD], Folio [TBD], Hoja [TBD]`
- Email: `contacto@trainingview.com`
- Teléfono: `[TBD]`
- DPO: `[dpo@trainingview.com TBD]`
- Seguridad: `security@trainingview.com (RFC 9116)` ← canal vulnerabilidades + `/.well-known/security.txt`.

**§4 IP:** marcas `TrainingView` y `SIKU` registradas a favor de VERDEJO PEREZ AIE.
**§6 Jurisdicción:** Juzgados Valencia capital, salvo fuero consumidor.

---

## 4. Plantillas Legal canonical (estructura RGPD/LSSI ES)

Para futuros documentos legales (DPA, SLA, Cookie list extendida) seguir la misma estructura común heredada de `LegalLayout`.

### 4.1 Privacy Policy (RGPD)
1. Responsable del tratamiento (CIF, razón social, DPO contacto)
2. Datos que tratamos (categorías + Art. 9 si aplica)
3. Finalidades y bases jurídicas (Art. 6.1.a/b/c/f por finalidad)
4. Conservación (período activo + cancelación + obligaciones fiscales 5 años Ley 58/2003)
5. Derechos ARCO+P (Acceso, Rectificación, Cancelación/Supresión, Oposición + Portabilidad + Limitación · plazo 1 mes ampliable a 2)
6. Transferencias internacionales (DPF, cláusulas tipo, lista procesadores `/trust`)
7. Reclamación AEPD (www.aepd.es)
8. (Opcional) Cambios y notificación (preaviso 30 días)

### 4.2 Terms of Service (legislación española)
1. Aceptación y partes (registro = aceptación)
2. Descripción del servicio
3. Cuenta de usuario (edad min 14, custodia credenciales)
4. Suscripciones y pagos (Stripe, IVA, trial, cancelación, no-reembolso parcial)
5. Marketplace (rol intermediario, comisiones, contratantes independientes)
6. Propiedad intelectual (licencia user content, marca platform)
7. Limitación de responsabilidad (max = pagado 12 meses, no consejo médico)
8. Ley aplicable y jurisdicción (legislación española, fuero consumidor B2C / Valencia B2B)
9. (Opcional) Modificación y vigencia (notificación cambios sustanciales)

### 4.3 Cookies Policy (Directiva ePrivacy + AEPD)
1. Qué son las cookies
2. Cookies que usamos (tabla tipo · finalidad · duración · titular)
3. Analítica (Plausible cookieless = sin banner obligatorio)
4. Cookies de terceros (Stripe checkout, YouTube embeds)
5. Cómo gestionar cookies (navegador + revocación consentimiento)

### 4.4 Aviso Legal (LSSI-CE Ley 34/2002)
1. Datos identificativos del titular (razón social, CIF, registro mercantil tomo/folio/hoja, domicilio, contacto, DPO, security@ con `.well-known/security.txt` RFC 9116)
2. Objeto (dominios y apps cubiertos)
3. Condiciones de uso (acceso libre, prohibición ilícitos)
4. Propiedad intelectual (logos, marcas, código, diseño)
5. Exclusión de garantías (caso fortuito, SLA externo)
6. Legislación aplicable

---

## 5. Componentes a crear (resumen consolidado)

Todos los componentes nuevos detectados a través de los 13 frames. Carpeta sugerida: `frontend/components/landing/marketing/`, `legal/`, `support/`, `blog/`.

### 5.1 About (R001.C015)
- `CMP-LND-PillarCard` — emoji icon 64×64 + title 27px + body 144px en card 410×360.
- `CMP-LND-TeamCard` — avatar circular 96×96 con iniciales + name 19px + role 15px + bio 72px.
- `CMP-LND-Manifesto` — quote bloque 1000×140 + firma autor.

### 5.2 Carreras (R001.C016 + R001.C017)
- `CMP-LND-JobCard` — fila 1280×96 con title + meta-row badge área + tags + CTA `Ver detalle →`.
- `CMP-LND-FilterChip` — chip 32-136px con label, estado active/idle.
- `CMP-LND-CSVCard` — banner 1280×120 cierre lista para envío CV especulativo.
- `CMP-LND-JobHero` — hero job detail con breadcrumb + kicker + H1 + meta row 4 ítems + CTA pair.
- `CMP-LND-JobApplyForm` — sidebar sticky 440×720 con 4 fields + Up dropzone + submit.
- `CMP-LND-Breadcrumb` — `parent › section › current`.
- `CMP-LND-FileDropzone` — input file drag&drop con título + sub.
- `CMP-LND-BulletList` — lista con disc 6×6 + texto 28px alto.

### 5.3 Soporte (R001.C018)
- `CMP-LND-HelpSearchHero` — hero con search bar 640×56 (icon + input + button).
- `CMP-LND-HelpCategoryCard` — card 410×208 (icon emoji 56×56 + title + desc + count `N artículos →`).
- `CMP-LND-HelpArticleRow` — fila 1280×52 (title + cat·min + N vistas).

### 5.4 Blog (R001.C019 + R001.C020)
- `CMP-LND-BlogFeaturedCard` — split 50/50 cover + content (640+592×300).
- `CMP-LND-BlogPostCard` — card 410×420 (cover 410×200 con badge + tw 378×180 con title 52 + meta + link).
- `CMP-LND-CategoryChip` — variante h=32, idle/active.
- `CMP-LND-ArticleHero` — hero artículo con breadcrumb + H1 + meta-author 600×40.
- `CMP-LND-ArticleTOC` — TOC sticky 240×400 con scroll-spy.
- `CMP-LND-RelatedPostCard` — variante simplificada 410×260 (cover 140 + tw 100).
- `CMP-MDX-Quote` — callout 720×120 con border-left accent.
- `CMP-MDX-Wrapper` — shell `prose` con tipografías heredadas tokens.

### 5.5 Casos (R001.C021)
- `CMP-LND-StatsBar` — 4 stats 260×80 horizontales.
- `CMP-LND-CaseCard` — card 1280×576 split 420/688 (logo+name+metric / quote+how+CTA).
- `CMP-LND-MetricBadge` — bloque 420×80 con label uppercase + valor destacado 22px.

### 5.6 Press (R001.C022)
- `CMP-LND-QuickFactCard` — card 304×170 (label 13 + valor 29 + sub 16).
- `CMP-LND-PressAssetRow` — fila 1280×68 (icon 40 + title + desc + btn descargar 140×36).
- `CMP-LND-BoilerplateBlock` — bloque 1080×260 con párrafo + btn copy-to-clipboard.

### 5.7 Pricing/Addon (R001.C023)
- `CMP-LND-AddonModal` — Radix Dialog 640×640 (header + body + price + features + actions).
- `CMP-LND-PriceToggle` — toggle Mensual/Anual con etiqueta `Ahorra 17%`.
- `CMP-LND-FeatureCheckList` — lista features con `✓` accent verde.
- `CMP-LND-PrBgMini` — vista Pricing reducida (skeleton) para fondo blur del modal.

### 5.8 Legal compartidos (R001.C024-C027)
- `CMP-LND-LegalLayout` — shell con Hero + Body 2 cols + CCT + Footer.
- `CMP-LND-LegalTOC` — TOC sticky con scroll-spy + 2 links fijos (`Ver historial` · `Descargar PDF`).
- `CMP-LND-LegalAlertBox` — warning amarillo `Documento legal vinculante`.
- `CMP-LND-LegalSection` — section H2 29 + body 108 + bullets opcionales 28.
- `CMP-LND-LegalVersionChip` — chip versión + fecha actualización.

### 5.9 Reusables ya existentes (lote 1) — heredados sin cambio
- `CMP-LND-LandingHeader` (72px, 5 nav, locale + 2 btns).
- `CMP-LND-LandingFooter` (460px, 4 cols + bottom).
- `CMP-Btn-Primary` / `CMP-Btn-Secondary` / `CMP-Btn-Ghost`.
- `CMP-Input-Text` / `CMP-Input-Email` / `CMP-Textarea`.
- `CMP-Locale-Picker`.

---

## 6. Rutas Next.js sugeridas

```
app/(landing)/
  empresa/
    page.tsx                       # R001.C015 About
    carreras/
      page.tsx                     # R001.C016 List
      [slug]/page.tsx              # R001.C017 Detail
  soporte/
    page.tsx                       # R001.C018 HelpHub
    categoria/[slug]/page.tsx      # OQ
    articulo/[slug]/page.tsx       # OQ
    buscar/page.tsx                # OQ
  blog/
    page.tsx                       # R001.C019 Hub
    [slug]/page.tsx                # R001.C020 Article (MDX)
  casos/
    page.tsx                       # R001.C021 Default
    [slug]/page.tsx                # OQ (no diseñado)
  press/
    page.tsx                       # R001.C022 Press kit
  legal/
    privacidad/page.tsx            # R001.C024
    terminos/page.tsx              # R001.C025
    cookies/page.tsx               # R001.C026
    aviso-legal/page.tsx           # R001.C027
  pricing/
    @addonModal/(.)addon/[id]/page.tsx  # R001.C023 modal interceptante
```

Convención `MDX` para `/blog/[slug]`: `content/blog/*.mdx` con frontmatter `{ title, slug, category, author, publishedAt, readMin, cover, tags }`.
Convención `MDX` para `/legal/*`: contenido inline en `app/legal/[doc]/page.tsx` (mejor SSR + traducción).

---

## 7. APIs detectadas

| Endpoint | Frame | Request | Response |
|---|---|---|---|
| `POST /api/v1/carreras/applications` | C017 | multipart `{ name, email, linkedin?, motivation?, cv: File }` | `{ id, submittedAt }` |
| `GET /api/v1/help/search?q=` | C018 | query | `{ results: [{ slug, title, category, snippet }] }` |
| `GET /api/v1/help/categories` | C018 | — | `{ categories: [{ slug, title, icon, count }] }` |
| `GET /api/v1/help/popular?limit=5` | C018 | — | `{ articles: [{ slug, title, category, readMin, views }] }` |
| `GET /api/v1/blog/posts?category=&page=` | C019 | query | `{ posts: [...], pagination }` |
| `GET /api/v1/blog/featured` | C019 | — | `{ post }` |
| `GET /api/v1/blog/posts/[slug]` | C020 | path | `{ post + body MDX/HTML + related: [...] }` |
| `GET /api/v1/cases` | C021 | — | `{ stats, cases: [...] }` |
| `GET /api/v1/press/assets` | C022 | — | `{ assets: [{ id, type, title, sizeBytes, downloadUrl }] }` |
| `GET /api/v1/press/assets/[id]/url` | C022 | path | `{ url, expiresAt }` (signed S3) |
| `POST /api/v1/billing/addons/checkout` | C023 | `{ addonId: "coach_pack", interval: "monthly\|annual" }` | `{ checkoutUrl }` |

Todos siguen doctrina API-ready: contracts Zod en `lib/api/contracts/r001-marketing.contract.ts`, MSW handlers en `mocks/handlers/marketing.ts`, fixtures JSON en `mocks/fixtures/`.

---

## 8. Open Questions detectadas

| ID | Frame | Pregunta | Bloqueante |
|---|---|---|---|
| OQ-R001.C015-1 | About | ¿Avatar real o iniciales en team cards? Figma usa iniciales — ¿pre-launch hace falta foto real? | No (placeholder OK) |
| OQ-R001.C016-1 | Carreras List | ¿8 jobs son los reales del MVP o muestra ilustrativa? Algunos se solapan con perfiles internos. | Sí (HR) |
| OQ-R001.C017-1 | Carreras Detail | Form sidebar ¿LinkedIn OAuth pre-fill o campo manual? | No (manual MVP) |
| OQ-R001.C017-2 | Carreras Detail | ¿Qué backend recibe el CV? Storage S3 + worker async + Slack notification a HR? | Sí (backend) |
| OQ-R001.C018-1 | Soporte | Página `/soporte/buscar?q=` no diseñada. ¿Frame nuevo C0XX o página independiente con SearchResults? | Sí (UX) |
| OQ-R001.C018-2 | Soporte | Categorías y artículos detalle (`/soporte/categoria/[slug]`, `/soporte/articulo/[slug]`) no diseñados. | Sí (Lote 3) |
| OQ-R001.C018-3 | Soporte | CTA `Status del servicio` apunta a `https://status.trainingview.com` — ¿servicio externo (StatusPage.io) o página propia? | Sí (Ops) |
| OQ-R001.C019-1 | Blog Hub | ¿Paginación tradicional, infinite scroll o `Load more`? | No (Load more default) |
| OQ-R001.C019-2 | Blog Hub | Imagen de cover de cada post — ¿provienen de DB con upload manual o auto-generadas? | Sí (Marketing) |
| OQ-R001.C020-1 | Blog Article | TOC ¿auto-generado de headings H2 del MDX o manual en frontmatter? | No (auto-generado MVP) |
| OQ-R001.C020-2 | Blog Article | ¿Comentarios? Disqus, GiscusGitHub o nada? | No (sin comentarios MVP) |
| OQ-R001.C021-1 | Casos | `/casos/[slug]` no diseñado. Click `Leer caso completo →` actualmente sin destino. | Sí (Lote 3) |
| OQ-R001.C022-1 | Press | Assets reales (logo SVG, screenshots, fact sheet PDF) deben generarse pre-launch — ¿tarea separada Marketing? | Sí (Marketing pre-launch) |
| OQ-R001.C022-2 | Press | Boilerplate ¿multilingüe (ES/EN/CA) desde día 1 o solo ES? | No (ES MVP) |
| OQ-R001.C023-1 | AddonModal | ¿Coach Pack activable solo desde plan base Pro o también Free? El texto dice `sobre tu plan base` ambiguo. | Sí (Pricing) |
| OQ-R001.C023-2 | AddonModal | ¿Existen otros addons (Health Pack, Club Pack)? Reutilizar mismo modal con datos dinámicos. | Sí (Pricing) |
| OQ-LEGAL-1 | C024-C027 | CIF, domicilio, teléfono, dpo@, registro mercantil — pendientes de confirmar con asesor legal. | Sí (Legal pre-launch) |
| OQ-LEGAL-2 | C024 | Lista completa procesadores en `/trust` no diseñada — ¿página propia o tabla en sección §6? | Sí (Legal) |
| OQ-LEGAL-3 | C024-C027 | Versión + historial — ¿endpoint `/legal/[doc]/historial` o página estática con changelog manual? | No (changelog manual MVP) |
| OQ-LEGAL-4 | C026 | `tv_attribution` cookie 30 días — ¿necesita consent o es legitimate interest (atribución comercial)? | Sí (Legal) |
| OQ-LEGAL-5 | C027 | `security@trainingview.com` + `.well-known/security.txt` (RFC 9116) — ¿implementar como ruta estática Next.js? | No (Sí, es trivial) |

---

## 9. Sincronización con artefactos

- **Registry frontend:** añadir 13 PAGE entries + 27 CMP entries + 11 API entries + 11 MOCK fixtures + 11 FLW. Regenerar `TrainingView_Frontend_Registry.xlsx` con `python frontend/scripts/create_registry_xlsx.py`.
- **Excel handoff Figma:** insertar 13 filas en `01_FRAME_REGISTRY` con node IDs reales (`8454:62`, `8454:66`, `8454:70`, `8455:2`, `8455:6`, `8455:10`, `8455:14`, `8455:18`, `8455:22`, `8455:26`, `8455:30`, `8455:34`, `8455:38`) · status `figma_real` · sección `R001 Lote 2`. Append a `13_CHANGELOG`.
- **Jira TV:** crear Stories `R001.C015 → R001.C027` en epic `TV-X R001 Landing Lote 2 Marketing+Legal`. Patrón User Story funcional con Technical Tasks frontend + (legal review) + (asset prep press kit) según frame.
- **Q&A docs:** actualizar `Preguntas_Skills_old.docx` removiendo `placeholder_deferred` para C015-C027 (ahora `figma_real`).

---

## 10. Métricas extracción

- **Frames inspeccionados:** 13/13 (100%)
- **Frames con contenido literal:** 13/13 (`figma_real`)
- **Frames placeholder:** 0
- **Componentes nuevos detectados:** 27
- **Componentes reusables (lote 1):** ~10
- **APIs detectadas:** 11
- **OQs:** 21
- **TBDs legales:** 5 (CIF, domicilio, tel, DPO email, registro mercantil)
- **Word count copy literal extraído:** ~6.500 palabras españolas
