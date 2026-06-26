# Documentación funcional — FAQ (/{locale}/faq)

> Ticket: TV-630 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - `app/(landing)/faq/page.tsx` — composición de la página (server component).
> - `components/marketing/faq-accordion.tsx` — `FaqHero`, `FaqAccordion`, `FaqContactCta` (client).
> - `lib/data/faq.ts` — datos estáticos: 12 preguntas + 7 chips de categoría.
> - `lib/routes/config.ts` — ruta declarada (`landing.faq`, slug `faq`, sitemap: true, figmaFrame `PAGE-R001.C004-faq-default`).

## Funciones
- Hero de cabecera (`FaqHero`): kicker "FAQ", título "Preguntas frecuentes" y subtítulo descriptivo. Estático.
- Buscador (`FaqAccordion`, sección SearchBar 640×56): input `type="search"` bound a estado `query`; el `submit` del form hace `preventDefault` (no navega). El filtrado real se aplica sobre un valor debounceado a 250ms (`useDebounce`).
- Filtro por categoría (chips, `role="tablist"`): 7 botones (`Todas`, `Cuenta`, `Planes`, `SIKU AI`, `Integraciones`, `Train-Link`, `Privacidad`). Al pulsar, fija `activeCategory`. El chip activo se marca con `aria-selected`.
- Acordeón de resultados: lista filtrada por categoría + texto (busca en `question` y `answer`, lowercase, `includes`). Cada fila (`FaqItemRow`) abre/cierra un único panel a la vez (`openId` con toggle); `aria-expanded` / `aria-controls` + región con `id="<id>-panel"`. El icono "+" rota 45° al abrir.
- Etiqueta de categoría por item: badge con el label legible (`CATEGORY_LABEL`).
- Estado vacío: si no hay coincidencias, muestra «No se han encontrado preguntas para "<query>"…».
- CTA final (`FaqContactCta`): bloque "¿No encuentras tu pregunta?" con enlace a Contacto (`ROUTES.landing.contact()`).

## Propósito
- Resolver de forma autoservicio las dudas más comunes sobre TrainingView, SIKU AI, planes, integraciones, Train-Link y privacidad.
- Reducir carga de soporte canalizando lo no resuelto hacia la página de Contacto.
- Página pública indexable (sitemap: true), réplica fiel del frame Figma 8454:18.

## Comportamiento esperado
- El input es siempre responsivo (bound a `query`); solo el filtrado se retrasa 250ms para no recorrer la lista en cada tecla.
- Búsqueda y filtro de categoría se combinan (AND): primero categoría, luego coincidencia de texto sobre pregunta o respuesta.
- Solo un item del acordeón abierto a la vez; re-pulsar el item abierto lo cierra.
- El formulario de búsqueda no navega ni llama a red: todo el filtrado es client-side sobre el array `FAQ_ITEMS`.

## Conexiones
- Datos 100% locales en `lib/data/faq.ts` (`FAQ_ITEMS` = 12 items; `FAQ_CATEGORIES` = 7 chips). No hay contrato Zod, ni MSW, ni llamada HTTP.
- Enlace saliente: CTA → ruta de Contacto vía `ROUTES.landing.contact()`.
- Utilidad compartida: `@/shared/utils/use-debounce`.

## Estado actual
- Funcional y completa como página estática (sin backend). Todo el contenido y el filtrado viven en el cliente; no existe búsqueda server-side ni API de FAQ.
- Las 12 preguntas y sus respuestas están hardcodeadas en `lib/data/faq.ts`; ampliar/editar contenido es editar ese archivo.
- No hay analítica conectada en el componente más allá del `analytics: 'landing.faq.view'` declarado en la ruta.
