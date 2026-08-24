import { ArticleCover } from '@/components/marketing/article-cover';
import { ArticleShare } from '@/components/marketing/article-share';
import { Icon } from '@/components/ui/icon';
import { BLOG_POSTS, TODOS_LOS_POSTS, tocDePost } from '@/lib/data/blog';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { notFound } from 'next/navigation';

// PAGE-R001.C020-blog-article — hero + portada + índice + artículo + relacionados.
// Article example: "Por qué construimos SIKU desde cero en lugar de usar ChatGPT".
//
// POR QUÉ SE REESCRIBIÓ EL LAYOUT
//
// Era una transcripción literal del marco de Figma 8455:10, con los anchos del artboard
// escritos en el código: `px-20` en las cuatro secciones, `text-5xl` en el h1,
// `h-[420px] w-[1280px]` en la portada, `w-[1280px]` en la fila del cuerpo, `w-[240px]`
// en el índice lateral, `w-[720px]` en el artículo y `w-[410px]` en cada relacionado.
//
// A 360 px de ancho nada de eso encoge, y no lo delata ningún error: el tema declara
// `overflow-x: clip` en app/theme.css:224, así que lo que sobresale NO produce barra de
// scroll — se recorta y desaparece. `document.scrollWidth` seguía valiendo 360 con el
// artículo entero fuera de pantalla, así que esa medida no prueba nada aquí.
//
// Criterio del arreglo, el mismo ya aplicado en casos y empresa: móvil primero, una sola
// columna hasta `lg`, anchos por `max-w` en vez de `w`, padding escalando 20 -> 32 -> 48 ->
// 80 px y huecos de imagen por `aspect-*` en vez de alto y ancho fijos a la vez. A partir
// de `lg` el artboard de escritorio queda intacto.
//
// EL ÍNDICE LATERAL: en móvil NO se oculta. Un `sticky` de 240 px flotando sobre una
// columna de 320 tapa el texto, y esconderlo deja al lector del artículo largo (6
// secciones) sin forma de saltar. Pasa a flujo normal a ancho completo por encima del
// artículo, con un filete inferior que lo separa; a partir de `lg` recupera exactamente
// `sticky top-[88px] h-fit w-[240px]` y pierde el filete.

export function generateStaticParams() {
  return TODOS_LOS_POSTS.map((p) => ({ slug: p.slug }));
}

// El cuerpo de cada artículo vivía AQUÍ, en una constante local llamada `SECTIONS`, y
// solo existía para el post destacado. Los otros seis renderizaban un `<h2>` con el
// título y un `<p>` con la línea de resumen del listado: seis artículos publicados,
// enlazados desde el hub e indexables, que al abrirlos no decían nada.
//
// Ahora el cuerpo es parte del dato (`lib/data/blog.ts`) y esta página solo lo pinta.
// El índice lateral se deriva de las secciones del propio post con `tocDePost`, así
// que ya no hay una lista escrita a mano que mantener en sincronía a base de acordarse.
export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = TODOS_LOS_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();
  const toc = tocDePost(post);
  const related = BLOG_POSTS.filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <div data-page-id="PAGE-R001.C020-blog-article" data-figma-frame="R001.C020">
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
          {toc.length > 1 && (
            <aside
              className="flex h-fit w-full flex-col gap-4 border-b border-[var(--color-border)] pb-6 lg:sticky lg:top-[88px] lg:w-[240px] lg:shrink-0 lg:border-b-0 lg:pb-0"
              data-component-id="CMP-LND-ArticleTOC"
            >
              <p className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                Contenido
              </p>
              <ul className="flex flex-col gap-2">
                {toc.map((t) => (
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
          <article className="flex w-full min-w-0 flex-col gap-10 lg:w-[720px] lg:gap-14">
            {post.sections.map((s) => (
              <section key={s.id} id={s.id} className="flex scroll-mt-[104px] flex-col gap-4">
                <h2 className="text-balance font-[family-name:var(--font-display)] text-xl font-bold leading-snug text-[color:var(--color-text-strong)] sm:text-2xl lg:text-[28px]">
                  {s.title}
                </h2>
                <p className="text-[15px] leading-relaxed text-[var(--color-text)] sm:text-md">
                  {s.body}
                </p>
                {'body2' in s && s.body2 && (
                  <p className="text-[15px] leading-relaxed text-[var(--color-text)] sm:text-md">
                    {s.body2}
                  </p>
                )}
                {s.list && s.list.length > 0 && (
                  <ul className="flex flex-col gap-3">
                    {s.list.map((li) => (
                      <li
                        key={li.label}
                        className="flex items-start gap-3 text-[15px] leading-relaxed text-[var(--color-text)] sm:text-md"
                      >
                        <span
                          className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <strong className="font-semibold text-[color:var(--color-text-strong)]">
                            {li.label}.
                          </strong>{' '}
                          {li.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {s.quote && (
                  <blockquote
                    className="my-2 flex flex-col gap-3 border-l-[3px] border-[var(--color-primary)] py-1 pl-5 sm:pl-7"
                    data-component-id="CMP-MDX-Quote"
                  >
                    {/* SVG y no el carácter “: en display se dibuja como dos barras. */}
                    <Icon
                      name="quote"
                      size={22}
                      strokeWidth={1.5}
                      className="shrink-0 text-[var(--color-border)]"
                    />
                    <p className="font-[family-name:var(--font-display)] text-lg font-semibold leading-snug text-[color:var(--color-text-strong)] sm:text-xl">
                      {s.quote}
                    </p>
                  </blockquote>
                )}
              </section>
            ))}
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
              href={`${ROUTES.landing.blog()}/${p.slug}`}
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
