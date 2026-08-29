// El registro de rutas es el SSoT (routing-002) y el guard B9 lo hace cumplir: un
// `/blog/...` escrito a mano no aparece en `routes.json`, que es lo que consume el
// backend para los correos, y se queda fuera de cualquier cambio de rutas. Las tres
// hijas del blog ya estan declaradas en `lib/routes/config.ts`.
import { ArticleCover } from '@/components/marketing/article-cover';
import { ArticleShare } from '@/components/marketing/article-share';
import { mdxComponents } from '@/components/mdx/mdx-components';
import { BlogSchema } from '@/components/seo/BlogSchema';
import { Icon } from '@/components/ui/icon';
import { getAllPosts, getPostBySlug } from '@/lib/data/mdx';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { notFound } from 'next/navigation';
import rehypePrettyCode from 'rehype-pretty-code';
import remarkGfm from 'remark-gfm';

export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};

  return {
    title: `${post.title} | Blog TrainingView`,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.date,
      authors: [post.author],
      url: ROUTES.landing.blog.bySlug().replace('[slug]', post.slug),
      images: post.coverSrc ? [{ url: post.coverSrc }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: post.coverSrc ? [post.coverSrc] : [],
    },
    alternates: {
      canonical: ROUTES.landing.blog.bySlug().replace('[slug]', post.slug),
    },
  };
}

import { draftMode } from 'next/headers';

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let isDraftMode = false;
  try {
    const { isEnabled } = await draftMode();
    isDraftMode = isEnabled;
  } catch (e) {
    // Next.js static generation fallback
  }

  const post = await getPostBySlug(slug, isDraftMode);
  if (!post) notFound();

  const allPosts = await getAllPosts(isDraftMode);
  const related = allPosts.filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <div data-page-id="PAGE-R001.C020-blog-article" data-figma-frame="R001.C020">
      <BlogSchema post={post} />

      <section
        className="flex flex-col items-center gap-4 bg-[var(--color-bg)] px-5 py-12 sm:px-8 md:px-12 lg:px-20 lg:py-16"
        data-component-id="CMP-LND-ArticleHero"
      >
        <nav aria-label="Breadcrumb" className="text-xs text-[var(--color-text-muted)]">
          <Link
            href={ROUTES.landing.blog()}
            className="hover:text-[color:var(--color-text-strong)]"
          >
            Blog
          </Link>
          <span aria-hidden="true"> › </span>
          <span className="font-semibold text-[color:var(--color-text-strong)]">
            {post.categoryLabel}
          </span>
        </nav>
        <span className="rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2.5 py-1 text-2xs font-bold uppercase tracking-widest text-[var(--color-on-primary)]">
          {post.categoryLabel}
        </span>
        <h1 className="w-full max-w-[20ch] text-balance text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-[1.1] text-[color:var(--color-text-strong)] sm:max-w-[24ch] sm:text-4xl lg:text-[52px]">
          {post.title}
        </h1>
        <p className="max-w-[62ch] text-balance text-center text-md leading-relaxed text-[var(--color-text)] sm:text-lg">
          {post.excerpt}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-[var(--color-text-muted)]">
          <span>{post.author}</span>
          <span aria-hidden="true">·</span>
          <span>{post.date}</span>
          <span aria-hidden="true">·</span>
          <span>{post.readMin} min lectura</span>
        </div>
        <ArticleShare title={post.title} />
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-5 py-8 sm:px-8 md:px-12 lg:px-20 lg:py-10">
        <div className="relative flex aspect-[16/9] w-full max-w-[1280px] items-center justify-center overflow-hidden rounded-[var(--radius-xl)] lg:aspect-auto lg:h-[420px]">
          <ArticleCover
            category={post.category}
            src={post.coverSrc}
            variant="hero"
            sizes="(min-width: 1280px) 1280px, 100vw"
          />
        </div>
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-5 pb-14 sm:px-8 md:px-12 lg:px-20 lg:pb-20">
        <div className="flex w-full max-w-[1280px] flex-col gap-10 lg:flex-row lg:gap-16">
          {post.toc.length > 1 && (
            <aside
              className="flex h-fit w-full flex-col gap-4 border-b border-[var(--color-border)] pb-6 lg:sticky lg:top-[88px] lg:w-[240px] lg:shrink-0 lg:border-b-0 lg:pb-0"
              data-component-id="CMP-LND-ArticleTOC"
            >
              <p className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                Contenido
              </p>
              <ul className="flex flex-col gap-2">
                {post.toc.map((t) => (
                  <li key={t.id}>
                    <a
                      href={`#${t.id}`}
                      className="text-base text-[var(--color-text)] transition-colors duration-150 ease-out hover:text-[color:var(--color-text-strong)]"
                    >
                      {t.label}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}
          <article className="flex w-full min-w-0 flex-col lg:w-[720px] pb-8">
            <MDXRemote
              source={post.content}
              components={mdxComponents}
              options={{
                mdxOptions: {
                  remarkPlugins: [remarkGfm],
                  rehypePlugins: [[rehypePrettyCode, { theme: 'github-dark' }]],
                },
              }}
            />
          </article>
        </div>
      </section>

      <section className="flex flex-col items-center gap-8 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:gap-10 lg:px-20 lg:py-20">
        <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)] sm:text-3xl">
          Sigue leyendo
        </h2>
        <div className="grid w-full max-w-[1280px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((p) => (
            <Link
              key={p.slug}
              href={ROUTES.landing.blog.bySlug().replace('[slug]', p.slug)}
              className="group flex w-full flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] transition-[border-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-lg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
              data-component-id="CMP-LND-RelatedPostCard"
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
                <h3 className="text-balance text-md font-bold leading-snug text-[color:var(--color-text-strong)]">
                  {p.title}
                </h3>
                <p className="line-clamp-2 text-sm leading-normal text-[var(--color-text)]">
                  {p.excerpt}
                </p>
                <span className="mt-auto flex items-center gap-1.5 pt-2 text-xs font-semibold text-[color:var(--color-text-strong)]">
                  {p.readMin} min lectura
                  <Icon
                    name="arrow-right"
                    size={14}
                    className="transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
