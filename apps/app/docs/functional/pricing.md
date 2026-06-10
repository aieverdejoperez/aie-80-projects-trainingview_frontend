# Documentación funcional — Pricing (/pricing)

> Ticket: TV-628 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(landing)/pricing/page.tsx`, `lib/data/pricing.ts`, `components/pricing/pricing-card.tsx`, `components/pricing/pricing-tabs.tsx`, `components/pricing/pricing-toggle.tsx`, `components/pricing/pricing-addons.tsx`, `components/pricing/pricing-comparator-tease.tsx`, `components/pricing/pricing-faq.tsx`

## Funciones

La página (`PricingPage`, frame Figma `PAGE-R001.C002-pricing-default`) es un componente cliente que renderiza un catálogo de precios **segmentado**:

- **Hero de precios** (`PricingHero`, interno): kicker + H1 + subhead que cambian según el segmento (`SEGMENT_HERO` en `lib/data/pricing.ts`). Debajo, en función del segmento, muestra el selector de pestañas y el toggle de facturación.
- **Pestañas de segmento** (`PricingTabsBar`, `pricing-tabs.tsx`): 4 segmentos — Deportistas (`athlete`), Entrenadores (`coach`), Clubs y Centros (`org`), Profesionales Salud (`health`). Implementadas como `role="tablist"`. **Solo visibles cuando el segmento NO es `athlete`** (el default no las pinta).
- **Toggle Mensual/Anual** (`PricingMonthlyAnnualToggle`, `pricing-toggle.tsx`): `role="radiogroup"` con botones "Mensual" y "Anual" (este último con badge "-17%"). Cambia el precio mostrado en las cards.
- **Grid de planes** (`PricingCard`, `pricing-card.tsx`): una card por plan del segmento activo (`getPlansForSegment`). Cada card muestra nombre, tagline, precio formateado (`formatPrice` / `getPriceSuffix`), CTA propio del plan (`ctaHref`) y lista de features con checks. El plan con `badge` se marca como destacado (borde lima + sombra + badge "MÁS POPULAR" / "RECOMENDADO" / "PLAN ÚNICO MVP"). Variante `wide` (600px, centrada) cuando el segmento es `health` (1 solo plan).
- **Solo en segmento `athlete`** (default), además:
  - **PricingAddons** (`pricing-addons.tsx`): "Suma capacidades cuando las necesites" — 5 add-ons modulares (Coach Pack +€19, Club Pack +€29, Health Pack +€15, SIKU Extra +€9, Train-Link Pro +€12), datos en `ADDONS`.
  - **PricingComparatorTease** (`pricing-comparator-tease.tsx`): banda "¿Necesitas comparar planes en detalle?" con botón ancla a `#comparator`.
  - **PricingFAQ** (`pricing-faq.tsx`): accordion de 5 preguntas (`PRICING_FAQ`): tarjeta para empezar, descuento anual, cambio de plan, cancelación, descuentos clubs/educación.
- **Solo en segmentos NO `athlete`** (`coach`/`org`/`health`):
  - **Footnote legal/comercial** del segmento (`SEGMENT_FOOTNOTE`): comisiones Train-Link, requisitos KYC de salud, comisiones de clubs, etc.
  - **PricingFinalDemoCta** (interno): "¿Quieres ver una demo personalizada?" con CTA "Solicita una demo" → `/contact?reason=demo&source=<segmento>`.

## Propósito

Resuelve la decisión de compra del visitante: cuánto cuesta y qué incluye TrainingView **según su perfil**. En lugar de una tabla única, separa la oferta en 4 audiencias con modelos de negocio distintos (deportista B2C, entrenador, club/centro, profesional de salud), cada una con sus planes, precios, comisiones y cumplimiento normativo. Para los segmentos profesionales, el objetivo no es la autocompra sino generar un lead de demo/ventas.

## Comportamiento esperado

- **Segmento inicial por URL**: lee `?segment=` de `searchParams`. Si es uno de `athlete|coach|org|health`, lo usa; si no, default `athlete`. Un `useEffect` re-sincroniza el estado si el query param cambia.
- **Cambio de segmento**: al pulsar una pestaña, `setSegment` re-renderiza el hero, el grid (otros planes) y el bloque inferior (addons+FAQ para `athlete`; footnote+demo CTA para el resto). El cambio de pestaña **no** reescribe la URL (estado local `useState`).
- **Cambio de intervalo**: el toggle Mensual/Anual recalcula el precio de cada card vía `formatPrice` (anual = total/12 con badge -17%) y el sufijo vía `getPriceSuffix`.
- **CTAs de plan**: cada `PricingCard` enlaza al `ctaHref` del plan, normalmente `/auth/sign-up?plan=<slug>&intent=<rol>`. El plan Enterprise (org, precio "A medida") enlaza a `/contact?reason=enterprise&source=pricing_clubs`.
- **CTA de demo**: en segmentos profesionales, "Solicita una demo" → `/contact?reason=demo&source=pricing_<segmento>`.
- **FAQ**: accordion de apertura única (`useState`), accesible (`aria-expanded` / `aria-controls`).
- **Comparator tease**: el botón es un ancla a `#comparator` (sección de tabla comparativa real aún no implementada — ver Estado).
- Hereda TopBar, Footer y CookieBanner del layout `(landing)`.

## Conexiones

- **Auth**: `/auth/sign-up` con query `?plan=<slug>&intent=<athlete|coach|business_owner|health_professional>` desde cada plan autoservible (definidos en `ctaHref` de `lib/data/pricing.ts`).
- **Contacto/ventas**: `/contact?reason=enterprise&source=pricing_clubs` (Enterprise) y `/contact?reason=demo&source=pricing_<segmento>` (demo CTA de segmentos profesionales).
- **Ancla interna**: `#comparator` (tabla comparativa, pendiente).
- **Datos/endpoints**: ninguno. Todo el catálogo (planes, precios, features, addons, FAQ, heroes, footnotes) es **estático** en `lib/data/pricing.ts`. No hay contrato Zod ni llamada a la API; los precios no vienen del backend ni de Stripe en runtime.

## Estado actual

- **Construido**: los 4 segmentos con sus planes, el toggle mensual/anual, los addons, la FAQ, las footnotes y el demo CTA — réplica fiel de los frames Figma `8454:10/50/54/58` (decisión "Figma fiel", 2026-04-25, OQ-LOTE1A-001).
- **Pendiente / deuda**:
  - **Comparador real**: `PricingComparatorTease` solo enlaza a `#comparator`; la tabla comparativa con datos xlsx está marcada como deuda en el propio componente.
  - **Divergencia con el catálogo SQL canónico**: `lib/data/pricing.ts` advierte que estos slugs/precios replican el Figma y difieren del Q&A old D-15-058 (12 SKUs). Alinear cuando negocio actualice Figma o el modelo de SKUs.
  - **Sin pasarela en runtime**: los precios son literales; la integración de checkout/Stripe ocurre tras el registro, no en esta página.
  - Divergencia adicional con el resumen de la landing (`components/landing/pricing-section.tsx`, modelo Free/Pro/Elite €0/€9/€19), que no usa esta fuente de datos.
