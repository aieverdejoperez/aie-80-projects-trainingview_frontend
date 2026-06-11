# Documentación funcional — Blog (/es/blog + /es/blog/[slug])

> Ticket: TV-633 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `app/(landing)/blog/page.tsx` (hub), `app/(landing)/blog/[slug]/page.tsx` (detalle), `lib/data/blog.ts` (contenido), `components/marketing/article-share.tsx` (compartir), `app/(landing)/layout.tsx` (TopBar + Footer + CookieBanner), `lib/routes/config.ts` (`landing.blog`)

## Funciones

**Hub `/blog` (PAGE-R001.C019, frame Figma 8455:6 — client component):**
- Hero con kicker "Blog", titular "Conocimiento deportivo aplicado" y subtítulo.
- Barra de filtros por categoría (`role="tablist"`): 7 tabs de `BLOG_CATEGORIES` — Todos, SIKU AI, Periodización, Casos de éxito, Producto, Industria, Tutoriales. El tab activo se resalta con `--color-primary`; estado en `useState<BlogCategory>('all')`.
- Tarjeta de artículo destacado (`CMP-LND-BlogFeaturedCard`) con `FEATURED_POST`: badge "Destacado", categoría + minutos de lectura, título, excerpt, autor · fecha y CTA "Leer artículo →". Enlaza a `/blog/{slug}`.
- Grid de 3 columnas "Últimos artículos" (`CMP-LND-BlogPostCard`) filtrado con `useMemo` por la categoría activa. Cada card muestra badge de categoría, título, autor · fecha · minutos y CTA. Enlaza a `/blog/{slug}`.
- Placeholders de imagen ("Cover image placeholder" / "Cover"): no hay imágenes reales todavía.

**Detalle `/blog/[slug]` (PAGE-R001.C020, frame Figma 8455:10 — server component, async):**
- `generateStaticParams` pre-renderiza una ruta por cada post (`BLOG_POSTS` + `FEATURED_POST`); slug inexistente → `notFound()` (404).
- Hero del artículo (`CMP-LND-ArticleHero`): breadcrumb Blog › categoría, título, autor · fecha · minutos de lectura, y fila de compartir `ArticleShare`.
- Cover placeholder a ancho completo.
- Cuerpo en 2 columnas: índice (TOC sticky, `CMP-LND-ArticleTOC`) **solo para el post destacado** (`FEATURED_POST_TOC`, anclas `#id`) + `<article>` con las secciones.
- El cuerpo del post destacado está hardcodeado en la constante `SECTIONS` de la página (6 secciones: El problema, Por qué no GPT-4 directo, Arquitectura SIKU, Datos y entrenamiento, Resultados primer trimestre, Roadmap), con párrafos, segundo párrafo opcional (`body2`) y cita destacada (`quote`, `CMP-MDX-Quote`). Para el resto de posts el cuerpo es solo su `excerpt` como sección "lead".
- Sección final "Sigue leyendo" (`CMP-LND-RelatedPostCard`): hasta 3 posts relacionados (los demás de `BLOG_POSTS`, excluyendo el actual).

## Propósito

Canal de contenido/marketing de TrainingView: posicionamiento SEO, autoridad de marca y educación deportiva (periodización, SIKU AI, casos, producto, industria, tutoriales). El hub indexa los artículos y el detalle los muestra. Es una página corporativa pública incluida en el sitemap.

## Comportamiento esperado

1. El visitante entra a `/blog` y ve el destacado + el grid de últimos artículos.
2. Al pulsar un tab de categoría, el grid se filtra en cliente (`useMemo`) sin recargar; "Todos" muestra el listado completo.
3. Al pulsar cualquier card (destacado o del grid) navega a `/blog/{slug}` vía el `<Link>` localizado.
4. En el detalle, el servidor resuelve `params.slug`, busca el post en `BLOG_POSTS + FEATURED_POST`; si no existe lanza `notFound()`.
5. Si el post es el destacado, se renderiza con TOC sticky + las 6 secciones completas; cualquier otro post renderiza solo su excerpt como cuerpo.
6. `ArticleShare` (client): "Copiar enlace" usa `navigator.clipboard.writeText(window.location.href)` y muestra "Copiado" 2s; X y LinkedIn abren intents de compartir en pestaña nueva (`target="_blank"`, `rel="noopener noreferrer"`).
7. El TOC y las anclas `#id` hacen scroll dentro del artículo (navegación intra-página, sin red).

## Conexiones

- **Fuente de contenido**: estática en `lib/data/blog.ts` (`BLOG_POSTS`, `FEATURED_POST`, `BLOG_CATEGORIES`, `FEATURED_POST_TOC`). No hay fetch ni contrato Zod ni MSW: el contenido vive en código, no viene del backend.
- **Cuerpo del artículo destacado**: hardcodeado en `SECTIONS` dentro de `blog/[slug]/page.tsx` (no en `lib/data/blog.ts`).
- **Rutas**: `ROUTES.landing.blog()` (declarada en `lib/routes/config.ts`, `meta.sitemap: true`); el detalle se compone como `${ROUTES.landing.blog()}/${slug}`.
- **Navegación saliente**: breadcrumb del detalle vuelve a `ROUTES.landing.blog()`.
- **Compartir**: intents externos `twitter.com/intent/tweet` y `linkedin.com/sharing/share-offsite` (sin SDK), Web Clipboard API.
- **Layout**: TopBar + Footer + CookieBanner del grupo `(landing)`.
- **Analytics**: evento de vista `landing.blog.view` (config de ruta). `ArticleShare` no declara `eventId` propio.

## Estado actual

- **Construido y funcional**: hub con filtrado por categoría, detalle con SSG (`generateStaticParams`), TOC del destacado, posts relacionados y compartir social. Réplica fiel de los frames Figma C019/C020.
- **Contenido mock/seed**: 6 posts + 1 destacado escritos a mano en `lib/data/blog.ts`; el cuerpo completo solo existe para el destacado (`siku-vs-chatgpt`), el resto muestra el excerpt. Imágenes de portada son placeholders ("Cover").
- **Sin backend**: no hay endpoint de blog ni CMS; todo es estático en el repo. Si en el futuro el contenido pasa a backend/CMS, habrá que crear contrato + mock MSW y sustituir `lib/data/blog.ts`.
