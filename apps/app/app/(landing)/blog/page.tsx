'use client';

import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { BLOG_CATEGORIES, BLOG_POSTS, type BlogCategory, FEATURED_POST } from '@/lib/data/blog';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { useMemo, useState } from 'react';

// PAGE-R001.C019-blog-hub — réplica fiel del Figma 8455:6.

export default function BlogHubPage() {
  const [active, setActive] = useState<BlogCategory>('all');

  const filtered = useMemo(() => {
    if (active === 'all') return BLOG_POSTS;
    return BLOG_POSTS.filter((p) => p.category === active);
  }, [active]);

  return (
    <div data-page-id="PAGE-R001.C019-blog-hub" data-figma-frame="R001.C019">
      <TopBar />
      <main>
        <section className="flex h-[300px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-20">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
            Blog
          </span>
          <h1 className="text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
            Conocimiento deportivo aplicado
          </h1>
          <p className="max-w-[80ch] text-center text-md text-[var(--color-text)]">
            Plantillas, casos, periodización, producto e industria. Sin paja.
          </p>
        </section>

        <section className="flex flex-col items-center bg-[var(--color-surface)] px-20 py-6">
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
                        ? 'bg-[var(--color-primary)] text-[var(--color-text-strong)]'
                        : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]/40'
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
          className="flex flex-col items-center bg-[var(--color-surface)] px-20 py-10"
          data-component-id="CMP-LND-BlogFeaturedCard"
        >
          <Link
            href={`${ROUTES.landing.blog()}/${FEATURED_POST.slug}`}
            className="flex w-[1280px] gap-10 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-10 transition-[border-color] duration-200 ease-out hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            <div className="relative flex h-[300px] w-[640px] items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-bg)]">
              <span className="absolute left-[16px] top-[16px] rounded-sm bg-[var(--color-primary)] px-2.5 py-1 text-2xs font-bold uppercase tracking-widest text-[var(--color-text-strong)]">
                Destacado
              </span>
              <span className="text-base text-[var(--color-text-faint)]">
                Cover image placeholder
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-4">
              <span className="text-xs font-semibold text-[var(--color-training)]">
                {FEATURED_POST.categoryLabel} · {FEATURED_POST.readMin} min lectura
              </span>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)]">
                {FEATURED_POST.title}
              </h2>
              <p className="text-base leading-normal text-[var(--color-text)]">
                {FEATURED_POST.excerpt}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {FEATURED_POST.author} · {FEATURED_POST.date}
              </p>
              <span className="mt-auto text-base font-semibold text-[color:var(--color-text-strong)]">
                Leer artículo →
              </span>
            </div>
          </Link>
        </section>

        <section className="flex flex-col items-center gap-10 bg-[var(--color-bg)] px-20 py-20">
          <h2 className="text-center font-[family-name:var(--font-display)] text-3xl font-bold text-[color:var(--color-text-strong)]">
            Últimos artículos
          </h2>
          <div className="grid grid-cols-3 gap-6">
            {filtered.map((p) => (
              <Link
                key={p.slug}
                href={`${ROUTES.landing.blog()}/${p.slug}`}
                className="flex h-[420px] w-[410px] flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                data-component-id="CMP-LND-BlogPostCard"
              >
                <div className="relative flex h-[200px] w-full items-center justify-center rounded-t-[16px] bg-[var(--color-bg)]">
                  <span className="absolute left-[16px] top-[16px] rounded-sm bg-[var(--color-accent)] px-2 py-0.5 text-2xs font-bold text-[var(--color-primary-deep)]">
                    {p.categoryLabel}
                  </span>
                  <span className="text-xs text-[var(--color-text-faint)]">Cover</span>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h3 className="text-lg font-bold leading-tight text-[color:var(--color-text-strong)]">
                    {p.title}
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {p.author} · {p.date} · {p.readMin} min
                  </p>
                  <span className="mt-auto text-sm font-semibold text-[var(--color-training)]">
                    Leer artículo →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
