# Documentación funcional — Empresa / Company (/es/company)

> Ticket: TV-635 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(landing)/company/page.tsx`, `lib/data/company.ts` (`PILLARS`, `TEAM`), `app/(landing)/layout.tsx` (TopBar + Footer + CookieBanner), `lib/routes/config.ts` (`landing.company`, `landing.careers`, `landing.contact`)

## Funciones

PAGE-R001.C015 (frame Figma 8454:62 — server component con `metadata` exportada):

- **Metadata SEO**: title "TrainingView — Sobre nosotros" y description que menciona la razón social VERDEJO PEREZ AIE.
- **Hero** (`CMP-R001.C015-LND-EmpresaHero`): kicker "Sobre nosotros", titular "Construimos la plataforma deportiva que siempre quisimos usar." y párrafo de identidad (VERDEJO PEREZ AIE).
- **Cita del founder**: `blockquote` con la frase de misión atribuida a "Marti Verdejo, founder & CEO" (texto hardcodeado en la página).
- **Cuatro pilares** (`CMP-LND-PillarCard`): sección "Nuestra arquitectura de valor" con grid de las 4 entradas de `PILLARS` (emoji + título + cuerpo): Inteligencia aplicada (SIKU AI), Ecosistema conectado, Multi-deporte real, Privacidad por diseño.
- **Equipo** (`CMP-LND-TeamCard`): sección "Quién está detrás" con grid de los miembros de `TEAM` (iniciales en avatar circular, nombre, rol y bio).
- **CTA final**: "¿Quieres unirte al equipo?" con dos botones — "Ver vacantes" → `/careers` y "Contacta" → `/contact`.

## Propósito

Página corporativa "Sobre nosotros": comunica identidad, misión, valores (los 4 pilares) y equipo de la empresa (VERDEJO PEREZ AIE) detrás de TrainingView. Construye confianza de marca y deriva tráfico hacia carreras y contacto. Pública e indexada en sitemap.

## Comportamiento esperado

1. El visitante entra a `/company` y ve, en orden: hero de identidad, cita del founder, grid de 4 pilares y grid del equipo, todo renderizado en servidor desde `PILLARS` y `TEAM`.
2. Los grids son responsive (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`).
3. El CTA final ofrece dos rutas: "Ver vacantes" hacia careers y "Contacta" hacia el formulario de contacto, vía `<Link>` localizado.
4. Página totalmente estática: sin estado de cliente, sin red.

## Conexiones

- **Fuente de contenido**: estática en `lib/data/company.ts` (`PILLARS: Pillar[]`, `TEAM: TeamMember[]`). El mismo archivo alimenta Casos de éxito, Careers y Press; la cita del founder vive inline en la página. No hay fetch ni contrato Zod ni MSW.
- **Rutas**: `ROUTES.landing.company()` (slug inglés `company`, `meta.sitemap: true`).
- **Navegación saliente**: `ROUTES.landing.careers()` ("Ver vacantes") y `ROUTES.landing.contact()` ("Contacta").
- **Layout**: TopBar + Footer + CookieBanner del grupo `(landing)`.
- **Analytics**: evento de vista `landing.company.view` (config de ruta). Los botones no declaran `eventId` propio en esta página.

## Estado actual

- **Construido y funcional**: hero, cita del founder, 4 pilares, equipo y CTA dual. Réplica fiel del frame Figma C015. SEO con `metadata` propia.
- **Contenido mock/seed**: los 8 miembros de `TEAM` y los 4 `PILLARS` son contenido de marketing escrito a mano en `lib/data/company.ts`; varios miembros usan roles genéricos ("Marketing Lead", "Design Lead") y avatares de iniciales (sin fotos reales). Datos de empresa (CIF, domicilio) están como TBD en los textos legales relacionados.
- **Sin backend**: ningún endpoint de empresa/equipo. Si el contenido pasa a backend/CMS, crear contrato + mock MSW y sustituir las constantes de `lib/data/company.ts`.
