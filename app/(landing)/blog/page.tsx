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
        <section className="flex h-[300px] flex-col items-center justify-center gap-[16px] bg-[var(--color-bg)] px-[80px]">
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
            Blog
          </span>
          <h1 className="text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[var(--color-primary)]">
            Conocimiento deportivo aplicado
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] text-[var(--color-text)]">
            Plantillas, casos, periodización, producto e industria. Sin paja.
          </p>
        </section>

        <section className="flex flex-col items-center bg-[var(--color-surface)] px-[80px] py-[24px]">
          <ul
            role="tablist"
            aria-label="Filtrar por categoría"
            className="flex flex-wrap items-center justify-center gap-[8px]"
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
                    className={`flex h-[32px] items-center rounded-[var(--radius-md)] px-[14px] text-[12px] font-semibold transition-colors duration-150 ease-out ${
                      isActive
                        ? 'bg-[var(--color-primary)] text-white'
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
          className="flex flex-col items-center bg-[var(--color-surface)] px-[80px] py-[40px]"
          data-component-id="CMP-LND-BlogFeaturedCard"
        >
          <Link
            href={`${ROUTES.landing.blog()}/${FEATURED_POST.slug}`}
            className="flex w-[1280px] gap-[40px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[40px] transition-[border-color] duration-200 ease-out hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            <div className="relative flex h-[300px] w-[640px] items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-bg)]">
              <span className="absolute left-[16px] top-[16px] rounded-[4px] bg-[var(--color-primary)] px-[10px] py-[4px] text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                Destacado
              </span>
              <span className="text-[14px] text-[var(--color-text-faint)]">
                Cover image placeholder
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-[16px]">
              <span className="text-[12px] font-semibold text-[var(--color-training)]">
                {FEATURED_POST.categoryLabel} · {FEATURED_POST.readMin} min lectura
              </span>
              <h2 className="font-[family-name:var(--font-display)] text-[28px] font-bold leading-[1.2] text-[var(--color-primary)]">
                {FEATURED_POST.title}
              </h2>
              <p className="text-[14px] leading-[1.55] text-[var(--color-text)]">
                {FEATURED_POST.excerpt}
              </p>
              <p className="text-[12px] text-[var(--color-text-muted)]">
                {FEATURED_POST.author} · {FEATURED_POST.date}
              </p>
              <span className="mt-auto text-[14px] font-semibold text-[var(--color-primary)]">
                Leer artículo →
              </span>
            </div>
          </Link>
        </section>

        <section className="flex flex-col items-center gap-[40px] bg-[var(--color-bg)] px-[80px] py-[80px]">
          <h2 className="text-center font-[family-name:var(--font-display)] text-[28px] font-bold text-[var(--color-primary)]">
            Últimos artículos
          </h2>
          <div className="grid grid-cols-3 gap-[24px]">
            {filtered.map((p) => (
              <Link
                key={p.slug}
                href={`${ROUTES.landing.blog()}/${p.slug}`}
                className="flex h-[420px] w-[410px] flex-col gap-[12px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                data-component-id="CMP-LND-BlogPostCard"
              >
                <div className="relative flex h-[200px] w-full items-center justify-center rounded-t-[16px] bg-[var(--color-bg)]">
                  <span className="absolute left-[16px] top-[16px] rounded-[4px] bg-[var(--color-accent)] px-[8px] py-[2px] text-[10px] font-bold text-[var(--color-primary-deep)]">
                    {p.categoryLabel}
                  </span>
                  <span className="text-[12px] text-[var(--color-text-faint)]">Cover</span>
                </div>
                <div className="flex flex-1 flex-col gap-[8px] p-[16px]">
                  <h3 className="text-[18px] font-bold leading-[1.3] text-[var(--color-primary)]">
                    {p.title}
                  </h3>
                  <p className="text-[12px] text-[var(--color-text-muted)]">
                    {p.author} · {p.date} · {p.readMin} min
                  </p>
                  <span className="mt-auto text-[13px] font-semibold text-[var(--color-training)]">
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
