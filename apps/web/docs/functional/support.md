# Documentación funcional — Soporte / Centro de ayuda (/{locale}/support)

> Ticket: TV-632 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - `app/(landing)/support/page.tsx` — página completa (server component, todo el markup inline).
> - `lib/data/helphub.ts` — datos: 6 categorías de ayuda (`HELP_CATEGORIES`) + 5 artículos populares (`POPULAR_ARTICLES`).
> - `lib/routes/config.ts` — ruta declarada (`landing.support`, slug `support`, sitemap: true).

## Funciones
- Hero con buscador (`CMP-LND-HelpSearchHero`): título "¿En qué podemos ayudarte?" + `form` GET que apunta a `${ROUTES.landing.support()}/buscar` con `input name="q"` y botón "Buscar". Es un submit nativo del navegador (no JS).
- Grid de categorías (`CMP-LND-HelpCategoryGrid`): 6 tarjetas de `HELP_CATEGORIES`, cada una con emoji, título, descripción y contador de artículos; enlazan a `${support}/categoria/<slug>`. Categorías: Empezar, SIKU AI, Calendario, Performance, Integraciones, Cuenta y facturación.
- Lista de artículos populares (`CMP-LND-HelpPopularArticles`): 5 filas de `POPULAR_ARTICLES` con título, categoría, minutos de lectura y nº de vistas; enlazan a `${support}/articulo/<slug>`.
- CTA final: bloque "¿No encuentras lo que buscas?" con dos acciones — "Contacta soporte" (→ `ROUTES.landing.contact()`) y "Status del servicio" (enlace externo a `https://status.trainingview.dev`, `target="_blank"` + `rel="noopener noreferrer"`).

## Propósito
- Servir de hub de autoservicio (HelpHub): búsqueda, navegación por categorías y artículos destacados antes de escalar a soporte humano.
- Página pública indexable (sitemap: true), réplica fiel del frame Figma 8455:2.

## Comportamiento esperado
- El buscador hace un submit GET clásico hacia la subruta `/support/buscar?q=...`; depende de que esa ruta exista para devolver resultados.
- Las tarjetas y filas son enlaces `Link` (i18n-aware) hacia subrutas de categoría y artículo.
- "Status del servicio" abre el dominio externo de status en pestaña nueva.

## Conexiones
- Datos 100% locales en `lib/data/helphub.ts` (categorías y artículos hardcodeados, incluidos contadores y vistas como strings). Sin contrato Zod, sin MSW, sin búsqueda server-side real.
- Enlaces salientes internos: Contacto (`ROUTES.landing.contact()`).
- Enlace externo: `https://status.trainingview.dev`.
- Navegación i18n: `@/lib/i18n/link` + `ROUTES.landing.support()`.

## Estado actual
- Página landing completa y funcional como índice estático.
- **Subrutas no implementadas**: los destinos `/support/buscar`, `/support/categoria/<slug>` y `/support/articulo/<slug>` están enlazados pero NO existen como páginas en `app/(landing)/support/` (solo existe `page.tsx`). Los enlaces y el buscador apuntan a rutas que hoy darían 404. Pendiente crear esas pantallas (resultados de búsqueda, categoría, artículo) y/o su backend de contenido.
- Los contadores de artículos y las vistas son valores de marketing hardcodeados, no métricas reales.
