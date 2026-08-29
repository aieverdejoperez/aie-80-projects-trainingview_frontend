'use client';

import { ArticleCover } from '@/components/marketing/article-cover';
import { BlogHubSchema } from '@/components/seo/BlogHubSchema';
import { Icon } from '@/components/ui/icon';
import { AUTHORS } from '@/lib/data/authors';
import { BLOG_CATEGORIES, type BlogCategory, type BlogPost } from '@/lib/data/blog';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';

export function BlogHubView({
  posts,
  featuredPost,
  currentCategory,
  authorSlug,
}: {
  posts: BlogPost[];
  featuredPost: BlogPost | null;
  currentCategory: BlogCategory;
  authorSlug?: string;
}) {
  const t = useDict(HOME_DICTIONARIES);
  const author = authorSlug ? AUTHORS.find((a) => a.slug === authorSlug) : null;
  const filtered =
    currentCategory === 'all' ? posts : posts.filter((p) => p.category === currentCategory);

  const categoryLabel = BLOG_CATEGORIES.find((c) => c.id === currentCategory)?.label || 'Todos';

  return (
    <div data-page-id="PAGE-R001.C019-blog-hub" data-figma-frame="R001.C019">
      <BlogHubSchema posts={filtered} categoryLabel={categoryLabel} />
      <section className="flex h-auto min-h-[240px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:h-[300px] lg:px-20 lg:py-0">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
          {author ? 'Autor' : 'Blog'}
        </span>
        <h1 className="text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
          {author ? author.name : 'Conocimiento deportivo aplicado'}
        </h1>
        <p className="max-w-[80ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-md">
          {author
            ? author.bio
            : 'Plantillas, casos, periodización, producto e industria. Sin paja.'}
        </p>
      </section>

      <section className="flex flex-col items-center bg-[var(--color-surface)] px-5 py-6 sm:px-8 md:px-12 lg:px-20">
        <nav aria-label={t.blog_filter_category}>
          <ul className="flex flex-wrap items-center justify-center gap-2">
            {BLOG_CATEGORIES.map((c) => {
              const isActive = c.id === currentCategory;
              const href =
                c.id === 'all'
                  ? ROUTES.landing.blog()
                  : `${ROUTES.landing.blog()}/category/${c.id}`;

              return (
                <li key={c.id}>
                  <Link
                    href={href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex h-[32px] items-center rounded-[var(--radius-md)] px-3.5 text-xs font-semibold transition-colors duration-150 ease-out ${
                      isActive
                        ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                        : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-surface-muted)]'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-surface)]`}
                  >
                    {c.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </section>

      {featuredPost && (
        <section
          className="flex flex-col items-center bg-[var(--color-surface)] px-5 py-8 sm:px-8 md:px-12 lg:px-20 lg:py-10"
          data-component-id="CMP-LND-BlogFeaturedCard"
        >
          <Link
            href={`${ROUTES.landing.blog()}/${featuredPost.slug}`}
            className="group flex w-full max-w-[1280px] flex-col gap-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-[border-color,box-shadow] duration-200 ease-out hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-lg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-surface)] sm:p-8 lg:flex-row lg:gap-10 lg:p-10"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-lg)] lg:aspect-auto lg:h-[320px] lg:w-[600px] lg:shrink-0">
              <span className="absolute left-4 top-4 z-10 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2.5 py-1 text-2xs font-bold uppercase tracking-widest text-[var(--color-on-primary)] sm:left-5 sm:top-5">
                Destacado
              </span>
              <ArticleCover
                category={featuredPost.category}
                src={featuredPost.coverSrc}
                variant="hero"
                sizes="(min-width: 1024px) 600px, 100vw"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <span className="text-xs font-semibold text-[var(--color-training)]">
                {featuredPost.categoryLabel} · {featuredPost.readMin} min lectura
              </span>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl">
                {featuredPost.title}
              </h2>
              <p className="text-[15px] leading-normal text-[var(--color-text)] sm:text-base">
                {featuredPost.excerpt}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {featuredPost.author} · {featuredPost.date}
              </p>
              <span className="mt-auto flex items-center gap-1.5 text-[15px] font-semibold text-[color:var(--color-text-strong)] sm:text-base">
                <span aria-hidden="true">{t.blog_read_article}</span>
                <span className="sr-only">
                  {t.blog_read_article}: {featuredPost.title}
                </span>
                <Icon
                  name="arrow-right"
                  size={18}
                  className="transition-transform duration-200 ease-out group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </div>
          </Link>
        </section>
      )}

      <section className="flex flex-col items-center gap-8 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:gap-10 lg:px-20 lg:py-20">
        <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)] sm:text-3xl">
          {currentCategory === 'all'
            ? 'Últimos artículos'
            : `Artículos en ${BLOG_CATEGORIES.find((c) => c.id === currentCategory)?.label}`}
        </h2>

        {filtered.length === 0 ? (
          <p className="text-center text-sm text-[var(--color-text-muted)]">
            No hay artículos publicados en esta categoría todavía.
          </p>
        ) : (
          <div className="grid w-full max-w-[1280px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <Link
                key={p.slug}
                href={`${ROUTES.landing.blog()}/${p.slug}`}
                className="group flex w-full flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] transition-[border-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-lg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-surface)]"
                data-component-id="CMP-LND-BlogPostCard"
              >
                <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden">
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
                  <p className="line-clamp-3 text-sm leading-normal text-[var(--color-text)]">
                    {p.excerpt}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-3">
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {p.author} · {p.date}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[color:var(--color-text-strong)]">
                      <span aria-hidden="true">{p.readMin} min</span>
                      <span className="sr-only">
                        {t.blog_read_article}: {p.title} ({p.readMin} minutos de lectura)
                      </span>
                      <Icon
                        name="arrow-right"
                        size={14}
                        className="transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
