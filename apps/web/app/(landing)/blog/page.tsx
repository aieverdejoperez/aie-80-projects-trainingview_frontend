'use client';

import { ArticleCover } from '@/components/marketing/article-cover';
import { Icon } from '@/components/ui/icon';
import { BLOG_CATEGORIES, BLOG_POSTS, type BlogCategory, FEATURED_POST } from '@/lib/data/blog';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { useMemo, useState } from 'react';

// PAGE-R001.C019-blog-hub — Hero + filtros + post destacado + rejilla de artículos.
//
// POR QUÉ SE REESCRIBIÓ EL LAYOUT
//
// Era una transcripción literal del marco de Figma 8455:6, con los anchos del artboard
// metidos en el código: `px-20` en las cuatro secciones, `h-[300px]` en el hero,
// `w-[1280px]` en la tarjeta destacada, `h-[300px] w-[640px]` en su hueco de imagen,
// `grid-cols-3` fijo y `h-[420px] w-[410px]` en cada tarjeta de la rejilla.
//
// A 360 px de ancho eso no encoge, y tampoco avisa: el tema declara `overflow-x: clip`
// en app/theme.css:224, así que lo que sobresale NO genera barra de scroll — se recorta
// y desaparece. La página cargaba, no había error y `document.scrollWidth` seguía
// valiendo 360 mientras media tarjeta era invisible. Por eso `scrollWidth === 360` no
// prueba nada aquí.
//
// Criterio del arreglo, el mismo ya aplicado en casos y empresa: móvil primero, una sola
// columna hasta `lg`, anchos por `max-w` en vez de `w`, padding escalando 20 -> 32 -> 48 ->
// 80 px y huecos de imagen por `aspect-*` en vez de alto y ancho fijos a la vez. A partir
// de `lg` el artboard de escritorio queda intacto.
//
// Además, la flecha del enlace «Leer artículo» era el único glifo emoji del DOM de esta
// página: pasa a <Icon name="arrow-right" />.

export default function BlogHubPage() {
  const [active, setActive] = useState<BlogCategory>('all');

  const filtered = useMemo(() => {
    if (active === 'all') return BLOG_POSTS;
    return BLOG_POSTS.filter((p) => p.category === active);
  }, [active]);

  return (
    <div data-page-id="PAGE-R001.C019-blog-hub" data-figma-frame="R001.C019">
      <section className="flex h-auto min-h-[240px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:h-[300px] lg:px-20 lg:py-0">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
          Blog
        </span>
        <h1 className="text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
          Conocimiento deportivo aplicado
        </h1>
        <p className="max-w-[80ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-md">
          Plantillas, casos, periodización, producto e industria. Sin paja.
        </p>
      </section>

      <section className="flex flex-col items-center bg-[var(--color-surface)] px-5 py-6 sm:px-8 md:px-12 lg:px-20">
        <ul
          role="tablist"
          aria-label="Filtrar por categoría"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {BLOG_CATEGORIES.map((c) => {
            const isActive = c.id === active;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActive(c.id)}
                  className={`flex h-[32px] items-center rounded-[var(--radius-md)] px-3.5 text-xs font-semibold transition-colors duration-150 ease-out ${
                    isActive
                      ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                      : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-surface-muted)]'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40`}
                >
                  {c.label}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        className="flex flex-col items-center bg-[var(--color-surface)] px-5 py-8 sm:px-8 md:px-12 lg:px-20 lg:py-10"
        data-component-id="CMP-LND-BlogFeaturedCard"
      >
        <Link
          href={`${ROUTES.landing.blog()}/${FEATURED_POST.slug}`}
          className="group flex w-full max-w-[1280px] flex-col gap-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-[border-color,box-shadow] duration-200 ease-out hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-lg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:p-8 lg:flex-row lg:gap-10 lg:p-10"
        >
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-lg)] lg:aspect-auto lg:h-[320px] lg:w-[600px] lg:shrink-0">
            <span className="absolute left-4 top-4 z-10 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2.5 py-1 text-2xs font-bold uppercase tracking-widest text-[var(--color-on-primary)] sm:left-5 sm:top-5">
              Destacado
            </span>
            <ArticleCover
              category={FEATURED_POST.category}
              src={FEATURED_POST.coverSrc}
              variant="hero"
              sizes="(min-width: 1024px) 600px, 100vw"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <span className="text-xs font-semibold text-[var(--color-training)]">
              {FEATURED_POST.categoryLabel} · {FEATURED_POST.readMin} min lectura
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl">
              {FEATURED_POST.title}
            </h2>
            <p className="text-[15px] leading-normal text-[var(--color-text)] sm:text-base">
              {FEATURED_POST.excerpt}
            </p>
            <p className="text-xs text-[var(--color-text-muted)]">
              {FEATURED_POST.author} · {FEATURED_POST.date}
            </p>
            <span className="mt-auto flex items-center gap-1.5 text-[15px] font-semibold text-[color:var(--color-text-strong)] sm:text-base">
              Leer artículo
              <Icon
                name="arrow-right"
                size={18}
                className="transition-transform duration-200 ease-out group-hover:translate-x-1"
              />
            </span>
          </div>
        </Link>
      </section>

      <section className="flex flex-col items-center gap-8 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:gap-10 lg:px-20 lg:py-20">
        <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)] sm:text-3xl">
          Últimos artículos
        </h2>
        <div className="grid w-full max-w-[1280px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Link
              key={p.slug}
              href={`${ROUTES.landing.blog()}/${p.slug}`}
              className="group flex w-full flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] transition-[border-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-lg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
              data-component-id="CMP-LND-BlogPostCard"
            >
              <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden">
                {/* Pastilla en TINTA sobre la portada oscura. En lima quedaba lima sobre
                    lima y no se leía. */}
                <span className="absolute left-4 top-4 z-10 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2 py-0.5 text-2xs font-bold uppercase tracking-wide text-[var(--color-on-primary)]">
                  {p.categoryLabel}
                </span>
                <ArticleCover
                  category={p.category}
                  src={p.coverSrc}
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-5">
                <h3 className="text-balance text-md font-bold leading-snug text-[color:var(--color-text-strong)] sm:text-lg">
                  {p.title}
                </h3>
                {/* El resumen es lo que llenaba el hueco muerto que dejaba la tarjeta:
                    antes iba título, meta y 180 px de nada hasta el pie. */}
                <p className="line-clamp-3 text-sm leading-normal text-[var(--color-text)]">
                  {p.excerpt}
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-3">
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {p.author} · {p.date}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[color:var(--color-text-strong)]">
                    {p.readMin} min
                    <Icon
                      name="arrow-right"
                      size={14}
                      className="transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
