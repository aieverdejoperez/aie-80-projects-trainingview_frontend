# Documentación funcional — Legal (/es/legal/privacy · /terms · /cookies · /notice)

> Ticket: TV-636 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(landing)/legal/privacy/page.tsx`, `app/(landing)/legal/terms/page.tsx`, `app/(landing)/legal/cookies/page.tsx`, `app/(landing)/legal/notice/page.tsx`, `components/marketing/legal-layout.tsx` (layout compartido), `lib/data/legal.ts` (`LEGAL_DOCS`), `app/(landing)/layout.tsx` (TopBar + Footer + CookieBanner), `lib/routes/config.ts` (`landing.legal.*`)

## Funciones

Cuatro subpáginas legales, todas server components con `metadata` propia, que comparten el mismo layout `LegalLayout` y se diferencian solo por el documento que reciben:

- **`/legal/privacy`** — Política de privacidad (PAGE-R001.C024, Figma 8455:26). Doc `LEGAL_DOCS.privacy`. 7 secciones: Responsable, Datos tratados, Finalidades, Base de legitimación, Destinatarios, Tus derechos (ARCO+), Plazos de conservación. Marco RGPD (UE 2016/679) + LOPDGDD (LO 3/2018).
- **`/legal/terms`** — Términos y condiciones (PAGE-R001.C025, Figma 8455:30). Doc `LEGAL_DOCS.terms`. 8 secciones: Objeto, Cuenta y registro, Planes y pagos, Train-Link Marketplace, Uso aceptable, Propiedad intelectual, Limitación de responsabilidad, Ley aplicable y jurisdicción (Valencia, España).
- **`/legal/cookies`** — Política de cookies (PAGE-R001.C026, Figma 8455:34). Doc `LEGAL_DOCS.cookies`. 5 secciones: Qué son las cookies, Cookies técnicas que usamos (4: `tv_session`, `tv_consent`, `tv_locale`, `tv_attribution`), Analítica sin cookies (Plausible), Gestión y revocación, Cambios. Marco ePrivacy + LSSI-CE.
- **`/legal/notice`** — Aviso legal (PAGE-R001.C027, Figma 8455:38). Doc `LEGAL_DOCS.notice`. 6 secciones: Identificación del prestador, Objeto del servicio, Condiciones de uso, Propiedad intelectual, Enlaces a terceros, Seguridad y notificación responsable (RFC 9116 / security.txt). Marco LSSI-CE (Ley 34/2002).

**Layout compartido `LegalLayout` (`CMP-LND-LegalLayout`)**, idéntico para los 4 docs:
- Hero (`CMP-LND-LegalHero`): breadcrumb Inicio › Legal › título, título del doc y chip "Versión {version} · Última actualización: {updatedAt}".
- Cuerpo en 2 columnas: TOC sticky (anclas `#id` desde `doc.toc`) + `<article>` con el lead, un banner de aviso `role="alert"` (`doc.alert`) y las secciones (`h2` + body + bullets opcionales).
- CTA de contacto (`CMP-LND-LegalContactCta`): "¿Dudas sobre este documento?" con botón "Contactar" → `/contact`.

## Propósito

Cumplimiento legal y de transparencia de TrainingView (prestador VERDEJO PEREZ AIE) ante el marco regulatorio español/UE: privacidad (RGPD/LOPDGDD), términos de servicio, cookies (ePrivacy/LSSI) y aviso legal (LSSI-CE). Páginas públicas e indexadas en sitemap, enlazadas desde el footer y desde el banner de cookies.

## Comportamiento esperado

1. El visitante entra a cualquiera de las 4 rutas; el server component renderiza `<LegalLayout doc={LEGAL_DOCS.<slug>} />` con el documento correspondiente.
2. El TOC sticky permite saltar a cada sección mediante anclas `#id` (navegación intra-página, sin red).
3. Todas las subpáginas muestran un banner de aviso advirtiendo que el texto es un **placeholder estructural pendiente de revisión legal final**.
4. El breadcrumb "Legal" y el CTA de contacto navegan a `/legal/notice` y `/contact` respectivamente vía `<Link>` localizado.
5. Páginas totalmente estáticas: sin estado de cliente, sin red. La interacción real de cookies vive en el `CookieBanner` del layout `(landing)`, no en estas páginas.

## Conexiones

- **Fuente de contenido**: estática en `lib/data/legal.ts` (`LEGAL_DOCS: Record<slug, LegalDoc>`). Los datos del responsable (razón social `VERDEJO PEREZ AIE`, `CIF`, domicilio) son **constantes con valores TBD/placeholder** en ese archivo; emails `dpo@trainingview.com` y `security@trainingview.com`. No hay fetch ni contrato Zod ni MSW.
- **Rutas**: `ROUTES.landing.legal.privacy/terms/cookies/notice()` (declaradas en `lib/routes/config.ts` bajo `legal`, todas `meta.sitemap: true` con `sitemapChangeFreq: 'yearly'`).
- **Navegación saliente**: breadcrumb a `/` y `ROUTES.landing.legal.notice()`; CTA de contacto a `ROUTES.landing.contact()`.
- **Layout**: TopBar + Footer + CookieBanner del grupo `(landing)`. El footer enlaza estas páginas.
- **Analytics**: las rutas legales no declaran evento de vista (`analytics`) en la config (a diferencia de blog/cases/company).

## Estado actual

- **Construido y funcional**: las 4 subpáginas con layout compartido, TOC sticky, versionado/fecha y CTA de contacto. Réplica fiel de los frames Figma C024–C027. Cada subpágina tiene `metadata` SEO propia.
- **Contenido placeholder (no validado legalmente)**: cada doc lleva el `alert` "placeholder estructural pendiente de revisión legal final"; `CIF` y `DOMICILIO` están como `[CIF TBD]` / `[Domicilio fiscal Valencia, España TBD]` en `lib/data/legal.ts`. Versión 1.0, actualizado 24 abril 2026.
- **Sin backend**: contenido estático en el repo; no hay endpoint legal. La gestión de consentimiento real ocurre en el `CookieBanner`, no aquí.
