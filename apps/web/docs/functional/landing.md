# Documentación funcional — Landing (/)

> Ticket: TV-624 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(landing)/page.tsx`, `app/(landing)/layout.tsx`, `components/landing/hero.tsx`, `components/landing/stats.tsx`, `components/landing/sports-strip.tsx`, `components/landing/how-it-works.tsx`, `components/landing/features.tsx`, `components/landing/challenges.tsx`, `components/landing/pricing-section.tsx`, `components/landing/audiences.tsx`, `components/landing/testimonials.tsx`, `components/landing/final-cta.tsx`, `components/landing/logout-toast.tsx`, `components/landing/top-bar.tsx`, `components/landing/footer.tsx`, `components/marketing/cookie-banner.tsx`

## Funciones

La página (`LandingPage`, frame Figma `PAGE-R001.C001-home-default`) compone, en este orden exacto, los siguientes bloques:

- **TopBar** (`components/landing/top-bar.tsx`, persistente vía el layout del grupo `(landing)`): `BrandLockup` enlazado a `/`, nav central (Producto → `/`, Funciones → `/features`, Precios → `/pricing`, Recursos → `/blog`) con subrayado lima en la ruta activa, y a la derecha enlaces "Iniciar sesión" (`/auth/login`) + botón pill "Empieza gratis" (`/auth/sign-up`). Sticky `top-0`.
- **LogoutToast** (`logout-toast.tsx`, envuelto en `<Suspense>`): banner de confirmación de cierre de sesión que solo aparece cuando la URL trae `?logout=1`.
- **Hero** (`hero.tsx`): H1 "Entrena con datos. Progresa con intención.", subhead, dos CTAs ("Empieza gratis" → `/auth/sign-up`; "Ver demo →" → `/contact?intent=demo`), microcopy "Sin tarjeta de crédito · Cancela cuando quieras", prueba social (3 avatares + ★★★★★ 4,9 + "+12.000 atletas ya entrenan con TrainingView") y tira "Sincroniza con" Garmin / Strava / Stripe / Apple Health. A la derecha, un mock decorativo (`aria-hidden`) de la semana de entreno con sello "SIKU AI optimizó tu semana".
- **Stats** (`stats.tsx`): banda de 4 KPIs — +12.000 Atletas activos · 2,4M Sesiones al mes · 8 Deportes · 99,9% Uptime.
- **SportsStrip** (`sports-strip.tsx`): "8 disciplinas, un mismo lenguaje" + 8 tiles con icono Lucide (Running, Ciclismo, Natación, Fuerza, Trail, Yoga, CrossFit, Esquí). Ancla `#deportes`.
- **HowItWorks** (`how-it-works.tsx`): "Empieza en tres pasos." — 01 Conecta · 02 Planifica · 03 Mejora. Ancla `#como-funciona`.
- **Features** (`features.tsx`): "Todo tu deporte, en un flujo." Tres filas alternas texto/mockup (Planificación · calendario; Inteligencia SIKU AI · copiloto; Análisis · dashboard CTL/ATL/TSB), cada una con bullets y enlace a `/auth/sign-up`. Cierra con un trío de mini-cards (Red social · Marketplace · 8 deportes). Ancla `#producto`.
- **Challenges** (`challenges.tsx`): "Entrena acompañado. Compite. Mejora." Card con copy + mock de reto ("Reto: 100 km en Marzo", barra de progreso al 72%, "+124 atletas participando") y enlace "Ver retos activos →" → `/auth/sign-up`. Ancla `#retos`.
- **PricingSection** (`pricing-section.tsx`): resumen de precios con 3 planes inline (FREE €0 · PRO €9 destacado "POPULAR" · ELITE €19), todos los CTAs hacia `/auth/sign-up`. Ancla `#precios`. Nota: este resumen usa datos propios del componente, distintos del catálogo completo de `/pricing`.
- **Audiences** (`audiences.tsx`): "Una plataforma, dos formas de usarla." Dos cards de rol — Para Deportistas (CTA "Empieza gratis" → `/auth/sign-up?intent=athlete`) y Para Entrenadores (CTA "Prueba 14 días gratis" → `/auth/sign-up?intent=coach`). Ancla `#para-quien`.
- **Testimonials** (`testimonials.tsx`): "Lo que dicen quienes ya entrenan." Un testimonio destacado (Carlos López, métrica −6 h/semana) + dos secundarios (María García, Laura Martínez).
- **FinalCta** (`final-cta.tsx`): "Tu próxima sesión empieza hoy." Dos CTAs ("Crea tu cuenta gratis" → `/auth/sign-up`; "Hablar con ventas" → `/contact?intent=sales`).
- **Footer** (`footer.tsx`, persistente vía layout): wordmark + tagline, 4 columnas de enlaces (Producto, Empresa, Legal, Soporte), copyright "© 2026 TrainingView · Un producto de VERDEJO PEREZ AIE" y selector de idioma (`FooterLocaleSwitch`).
- **CookieBanner** (`marketing/cookie-banner.tsx`, persistente vía layout): aviso de cookies esenciales.

## Propósito

Es la puerta de entrada pública de TrainingView. Resuelve el problema del visitante que aún no conoce el producto: explica en una sola página qué es (plataforma deportiva integral con SIKU AI, planificación, análisis, comunidad y marketplace), para quién es (deportistas y entrenadores, 8 deportes, todos los niveles), por qué confiar (KPIs, prueba social, testimonios) y cómo empezar (registro gratis, 14 días Premium sin tarjeta). Es la superficie indexada en sitemap con metadatos SEO propios (`metadata` en `page.tsx`).

## Comportamiento esperado

- **Scroll de una sola página**: todos los bloques se renderizan en secuencia; los anchors (`#deportes`, `#como-funciona`, `#producto`, `#retos`, `#precios`, `#para-quien`, `#comunidad`) permiten enlaces internos desde el footer y entre secciones.
- **CTAs de registro**: la inmensa mayoría apunta a `/auth/sign-up` (algunos con query `?intent=athlete` / `?intent=coach` / `?plan=...`); el TopBar añade el acceso a `/auth/login`.
- **CTAs de demo/ventas**: el Hero ("Ver demo →") y la FinalCta ("Hablar con ventas") llevan a `/contact` con `?intent=demo` / `?intent=sales`.
- **Cookie banner** (`CookieBanner`): aparece en la primera visita si no hay cookie `tv_consent`. Modelo opt-in RGPD — el draft del modal arranca rechazando todo lo no esencial. Botones: "Aceptar esenciales" (persiste `REJECT_ALL_CONSENT`), "Personalizar" (abre modal con toggles por categoría, "Rechazar todo" / "Guardar preferencias"), "Más info →" (→ `/legal/cookies`). Persiste en cookie `tv_consent` (1 año, `SameSite=Lax`) + emite evento `tv:consent-updated`. Mensaje: "Usamos solo cookies esenciales… Plausible Analytics sin cookies".
- **Toast post-logout** (`LogoutToast`): si la URL trae `?logout=1`, muestra "Sesión cerrada correctamente", limpia el query param con `router.replace('/')` (sin scroll, para que F5 no lo repita) y se auto-oculta a los 5 s; también es cerrable manualmente.
- **Toggle de idioma**: el `FooterLocaleSwitch` en el footer permite cambiar locale (prefijo `/{locale}/`). El TopBar resalta el enlace activo quitando el prefijo de locale antes de comparar.
- **Animaciones**: varias secciones usan `motion-safe:tv-fade-up` / `tv-hero-entrance` con `animationDelay` escalonado (se desactivan con `prefers-reduced-motion`).
- **Responsive**: layouts en grid/flex que apilan en móvil; cero overflow horizontal según las reglas de maqueta.

## Conexiones

- **Auth**: `/auth/sign-up` (la mayoría de CTAs, con variantes `?intent=athlete|coach` y `?plan=...`), `/auth/login` (TopBar).
- **Otras landing**: `/features`, `/pricing`, `/blog`, `/company`, `/careers`, `/contact` (con `?intent=demo|sales|partner`), `/support`, `/legal/terms|privacy|cookies|notice`. Anclas internas `/#deportes`, `/#comunidad`.
- **Externos** (footer): estado del servicio (`EXTERNAL.status`) y la empresa madre `VERDEJO PEREZ AIE` (`EXTERNAL.aieVerdejo`), ambos `target="_blank"`.
- **Datos/endpoints**: ninguno. Toda la página es estática/declarativa — los KPIs, testimonios, sports, pasos y planes están hardcoded en los componentes. No hay llamadas a contratos ni a la API. La única lógica de cliente es la lectura de `searchParams` (`logout`) y la persistencia de la cookie de consentimiento.

## Estado actual

- **Construido**: los 11 bloques de contenido + chrome (TopBar, Footer, CookieBanner, LogoutToast) están implementados como réplica fiel del Figma "Landing (Moderna)" (node `11117:311`) usando solo tokens de marca y primitivas de `@/shared/ui`.
- **Pendiente / deuda**:
  - Contenido estático (no proviene de CMS/API). Si negocio quiere KPIs, testimonios o precios dinámicos, requeriría feature + contrato nuevos.
  - `PricingSection` de la landing muestra un modelo simplificado (Free/Pro/Elite €0/€9/€19) que **diverge** del catálogo canónico de `/pricing` (`lib/data/pricing.ts`); alinear cuando negocio cierre el modelo definitivo.
  - El mock visual del Hero / Features / Challenges es decorativo (`aria-hidden`), no datos reales.
