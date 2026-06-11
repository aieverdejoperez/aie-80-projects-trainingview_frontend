# Documentación funcional — Features (/features)

> Ticket: TV-629 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(landing)/features/page.tsx`, `components/marketing/feature-block.tsx`

## Funciones

La página (`FeaturesPage`, frame Figma `PAGE-R001.C003-features-default`) presenta el catálogo de funcionalidades del producto:

- **FeaturesHero** (interno): kicker "Producto · 8 deportes · 1 plataforma", H1 "Una plataforma única para todo tu flujo deportivo." y subhead que resume las cinco capacidades (planificación con IA, registro multi-fuente, análisis, marketplace, red social).
- **6 bloques de funcionalidad** (`FeatureBlock`, `components/marketing/feature-block.tsx`), alternando dirección texto/visual (`text-left` ↔ `visual-left`) y fondo (`bgWarm`). Cada bloque tiene eyebrow, título, body, lista de bullets y un panel visual de preview (placeholder con cromo de ventana y leyenda "Captura representativa de la funcionalidad", `aria-hidden`). Los 6 (array `FEATURES`):
  1. **SIKU AI** (`#siku`) — "IA generativa nativa para entrenamiento". Genera sesiones desde lenguaje natural (ES/EN/CA), entiende periodización/zonas, ajusta cargas por CTL/ATL/TSB. Bullets: lenguaje natural, zonas, plantillas por deporte/nivel, histórico de prompts.
  2. **Calendario inteligente** — "Planifica, registra y visualiza". Vistas S/M/macro, drag-and-drop, sync Garmin/Strava, alertas de carga ACWR.
  3. **Performance Analytics** — "Toda la telemetría que necesitas". CTL/ATL/TSB/ACWR/PRs, gráficas interactivas, comparativas multi-periodo, alertas de sobrecarga.
  4. **Train-Link Marketplace** — "Marketplace profesional integrado". Entrenadores/fisios/nutricionistas/psicólogos/podólogos verificados (KYC), filtros, pagos Stripe Connect (PSD2/SCA), reviews bidireccionales, comisión 5%.
  5. **Red social deportiva** — "Comunidad sin ruido". Feed cronológico sin algoritmo, grupos públicos/privados, compartir rutas con elevación, chat contextual por sesión.
  6. **Multi-deporte real** — "8 deportes desde el día 1". Modelo de datos unificado, métricas específicas por deporte, export FIT, integración Garmin/Strava/Apple Health/Zwift/Elitechip, roadmap 12 deportes en 2027.
- **FeaturesCta** (interno): "Pruébalo. 14 días Pro gratis." + microcopy "Sin tarjeta. Cancela cuando quieras." + botón "Empieza gratis" → `/auth/sign-up`.

## Propósito

Resuelve la pregunta "¿qué hace exactamente TrainingView?" para el visitante que ya tiene interés y quiere profundizar antes de registrarse. Mientras la landing da el pitch resumido, esta página detalla cada uno de los seis pilares del producto (IA, planificación, analítica, marketplace, comunidad, multi-deporte) con su propuesta de valor y sus características concretas, reforzando la diferenciación (IA nativa, comunidad sin algoritmo adictivo, cumplimiento de pagos). Es superficie indexada en sitemap con `metadata` SEO propio.

## Comportamiento esperado

- **Scroll de una sola página**: hero + 6 bloques alternados + CTA final, en secuencia.
- **Alternancia visual**: `FeatureBlock` invierte el orden de columnas (`flex-row-reverse`) según `direction`, y alterna fondo según `bgWarm`, para crear ritmo visual al hacer scroll.
- **CTA de registro**: el único CTA accionable de la página es "Empieza gratis" en `FeaturesCta` → `/auth/sign-up` (vía `Link` localizado).
- **Ancla `#siku`**: el footer global enlaza a `/features#siku`; el primer bloque tiene `data-feature-id="siku"` (nota: el `FeatureBlock` expone `data-feature-id`, no un `id` de ancla nativo — ver Estado).
- **Paneles de preview**: son maquetas estáticas decorativas (`aria-hidden`), no capturas reales ni datos de la app.
- Hereda TopBar, Footer y CookieBanner del layout `(landing)`; toggle de idioma vía footer (prefijo `/{locale}/`).

## Conexiones

- **Auth**: `/auth/sign-up` (CTA final "Empieza gratis").
- **Entrante**: el footer global enlaza aquí desde "Funcionalidades" (`/features`) y "SIKU AI" (`/features#siku`); el TopBar desde "Funciones".
- **Datos/endpoints**: ninguno. El array `FEATURES` y todos los textos están hardcoded en `page.tsx`. No hay contrato Zod ni llamada a la API.

## Estado actual

- **Construido**: hero + 6 `FeatureBlock` + CTA final, réplica fiel del Figma `8454:14`.
- **Pendiente / deuda**:
  - **Previews placeholder**: cada bloque muestra un panel "Captura representativa de la funcionalidad" en lugar de una captura/animación real del producto. Sustituir por mockups o imágenes reales cuando estén disponibles.
  - **Ancla `#siku` no garantizada**: el footer enlaza a `/features#siku` pero `FeatureBlock` solo escribe `data-feature-id`, no un `id` HTML; verificar/añadir `id` para que el scroll-to-anchor funcione.
  - Contenido estático (sin CMS/API); cambios de copy requieren editar el componente.
