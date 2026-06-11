# Documentación funcional — Casos de éxito (/es/cases)

> Ticket: TV-634 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(landing)/cases/page.tsx`, `lib/data/company.ts` (`CASES`, `HERO_STATS`), `app/(landing)/layout.tsx` (TopBar + Footer + CookieBanner), `lib/routes/config.ts` (`landing.cases`, `landing.contact`)

## Funciones

PAGE-R001.C021 (frame Figma 8455:14 — server component con `metadata` exportada):

- **Metadata SEO**: title "TrainingView — Casos de éxito" y description nombrando los casos (Club Náutico Levante, Carlos M. Coaching, Federación Española de Piragüismo).
- **Hero**: kicker "Casos de éxito", titular "Equipos reales, resultados reales." y subtítulo.
- **Barra de estadísticas** (`CMP-LND-StatsBar`): grid de 4 columnas con `HERO_STATS` — "+2.400 deportistas activos beta", "+180 entrenadores certificados", "+27 clubes y centros", "67% tiempo gestión ahorrado".
- **Lista de casos** (`CMP-LND-CaseCard`): una `<article>` por cada caso de `CASES`. Cada tarjeta tiene:
  - Iniciales en badge (`c.initials`), nombre del cliente (`c.name`) y deporte/tamaño (`c.sport`).
  - Badge de métrica clave (`CMP-LND-MetricBadge`): label "Resultado clave", valor grande (`c.metric`) y descripción (`c.metricLabel`).
  - Cita testimonial (`blockquote`, `c.quote`).
  - Lista "Cómo lo usan" con bullets (`c.bullets`).
- **CTA final**: "¿Quieres ser el próximo caso de éxito?" con botón "Solicita una demo" → `/contact?intent=demo`.

## Propósito

Página corporativa de prueba social: demuestra resultados reales de clubes, federaciones y entrenadores que usan TrainingView, con métricas cuantificables y testimonios, para convertir visitantes B2B (clubs/federaciones/centros) hacia una demo. Pública e indexada en sitemap.

## Comportamiento esperado

1. El visitante entra a `/cases` y ve el hero, la barra de stats agregadas y las 3 tarjetas de caso renderizadas en servidor desde `CASES`.
2. Cada tarjeta presenta la métrica clave destacada (p. ej. "70%", "13h/sem", "0"), el testimonio y los bullets de uso.
3. El CTA final lleva al formulario de contacto con la intención de demo preseleccionada (`?intent=demo`) vía el `<Link>` localizado.
4. La página es totalmente estática: sin estado de cliente, sin filtros, sin red.

## Conexiones

- **Fuente de contenido**: estática en `lib/data/company.ts` (`CASES: CaseStudy[]` y `HERO_STATS`). Compartida con otras páginas corporativas (Company, Press). No hay fetch ni contrato Zod ni MSW.
- **Rutas**: `ROUTES.landing.cases()` (declarada en `lib/routes/config.ts`, slug inglés `cases`, `meta.sitemap: true`).
- **Navegación saliente**: `${ROUTES.landing.contact()}?intent=demo` (CTA "Solicita una demo").
- **Layout**: TopBar + Footer + CookieBanner del grupo `(landing)`.
- **Analytics**: evento de vista `landing.cases.view` (config de ruta). Los enlaces no declaran `eventId` propio en esta página.

## Estado actual

- **Construido y funcional**: hero, stats, 3 case studies y CTA. Réplica fiel del frame Figma C021. SEO con `metadata` propia.
- **Contenido mock/seed**: 3 casos (`club-nautico-levante`, `carlos-m-coaching`, `federacion-piraguismo`) y las cifras de `HERO_STATS` son datos de marketing escritos a mano, no provienen del backend. Los `slug` de cada caso existen en los datos pero **no hay ruta de detalle** `/cases/[slug]`: hoy es una página única sin páginas de caso individuales.
- **Sin backend**: ningún endpoint de casos. Si en el futuro los casos pasan a backend/CMS, crear contrato + mock MSW y sustituir `CASES` en `lib/data/company.ts`.
