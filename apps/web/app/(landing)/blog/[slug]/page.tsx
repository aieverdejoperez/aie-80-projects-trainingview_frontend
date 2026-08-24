import { ArticleShare } from '@/components/marketing/article-share';
import { BLOG_POSTS, FEATURED_POST, FEATURED_POST_TOC } from '@/lib/data/blog';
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
  return [...BLOG_POSTS, FEATURED_POST].map((p) => ({ slug: p.slug }));
}

const SECTIONS = [
  {
    id: 'el-problema',
    title: '1. El problema',
    body: 'Cuando empezamos TrainingView, evaluamos seriamente apoyarnos en GPT-4 para generar las sesiones de entrenamiento. Es lo barato, lo rápido y lo que todo el mundo hace. Sin embargo, tras 6 meses de pruebas con entrenadores reales descubrimos algo: GPT-4 falla en lo que más importa.',
    body2:
      'Una sesión de entrenamiento estructurada no es texto creativo. Es una secuencia precisa de bloques con zonas de intensidad, duraciones, repeticiones y propósitos fisiológicos específicos. GPT-4 entiende el lenguaje, pero no entiende periodización.',
    quote:
      '"GPT-4 me sugirió hacer un VO2max de 8 series de 4 minutos al 100% para una atleta de 60 años con FCMax 165. Esto no es solo malo: es peligroso."',
  },
  {
    id: 'por-que-no-gpt4',
    title: '2. Por qué no GPT-4 directo',
    body: 'Tres razones técnicas: (1) inconsistencia en notación deportiva, (2) falta de razonamiento sobre CTL/ATL/TSB, (3) ausencia de restricciones específicas por deporte (potencia ciclismo vs swolf natación vs zonas FC running).',
  },
  {
    id: 'arquitectura-siku',
    title: '3. Arquitectura SIKU',
    body: 'SIKU tiene 4 piezas: parser semántico (entiende prompt deportivo), razonador periodización (Banister + PMC), generador validado (output schemes JSON), validador seguridad fisiológica (limita VO2max según edad/FCMax/historial).',
  },
  {
    id: 'datos-entrenamiento',
    title: '4. Datos y entrenamiento',
    body: 'Corpus curado: +12 entrenadores certificados (UCI, RFEN, RFEA), 8.400 sesiones reales validadas, 2.100 mesociclos, 480 macrociclos. Fine-tuning sobre Llama 3.1-70B con LoRA + RLHF.',
  },
  {
    id: 'resultados-q1',
    title: '5. Resultados primer trimestre',
    body: '67% de coaches reportan >5h/semana ahorradas. 84% de sesiones generadas se aceptan sin edición. 0 incidentes de seguridad fisiológica detectados. NPS +62.',
  },
  {
    id: 'roadmap',
    title: '6. Roadmap',
    body: 'Q3-2026: integración Garmin tiempo real (sesiones live ajustables). Q4-2026: SIKU natación con análisis de vídeo. 2027: deportes de equipo (fútbol, baloncesto) con planning táctico.',
  },
];

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = [...BLOG_POSTS, FEATURED_POST].find((p) => p.slug === slug);
  if (!post) notFound();
  const isFeatured = post.slug === FEATURED_POST.slug;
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
        <h1 className="w-full max-w-[1100px] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
          {post.title}
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-[var(--color-text)]">
          <span>{post.author}</span>
          <span aria-hidden="true">·</span>
          <span>{post.date}</span>
          <span aria-hidden="true">·</span>
          <span>{post.readMin} min lectura</span>
        </div>
        <ArticleShare title={post.title} />
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-5 py-8 sm:px-8 md:px-12 lg:px-20 lg:py-10">
        <div className="flex aspect-[16/9] w-full max-w-[1280px] items-center justify-center rounded-[var(--radius-xl)] bg-[var(--color-bg)] lg:aspect-auto lg:h-[420px]">
          <span className="text-sm text-[var(--color-text-faint)] sm:text-base">
            Cover image placeholder
          </span>
        </div>
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-5 pb-14 sm:px-8 md:px-12 lg:px-20 lg:pb-20">
        <div className="flex w-full max-w-[1280px] flex-col gap-10 lg:flex-row lg:gap-16">
          {isFeatured && (
            <aside
              className="flex h-fit w-full flex-col gap-4 border-b border-[var(--color-border)] pb-6 lg:sticky lg:top-[88px] lg:w-[240px] lg:shrink-0 lg:border-b-0 lg:pb-0"
              data-component-id="CMP-LND-ArticleTOC"
            >
              <p className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                Contenido
              </p>
              <ul className="flex flex-col gap-2">
                {FEATURED_POST_TOC.map((t) => (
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
          <article className="flex w-full min-w-0 flex-col gap-8 lg:w-[720px] lg:gap-10">
            {(isFeatured ? SECTIONS : [{ id: 'lead', title: post.title, body: post.excerpt }]).map(
              (s, _i) => (
                <section key={s.id} id={s.id} className="flex flex-col gap-4">
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)] sm:text-3xl">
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
                  {'quote' in s && s.quote && (
                    <blockquote
                      className="rounded-[var(--radius-lg)] border border-[var(--color-accent)] bg-[var(--color-accent)]/15 p-5 text-[15px] italic leading-normal text-[color:var(--color-text-strong)] sm:p-6 sm:text-md"
                      data-component-id="CMP-MDX-Quote"
                    >
                      <span
                        className="mb-2 block text-xl text-[var(--color-training)]"
                        aria-hidden="true"
                      >
                        “
                      </span>
                      {s.quote}
                    </blockquote>
                  )}
                </section>
              ),
            )}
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
              className="flex w-full flex-col gap-2 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 lg:min-h-[260px]"
              data-component-id="CMP-LND-RelatedPostCard"
            >
              <div className="flex aspect-[16/9] w-full items-center justify-center rounded-t-[16px] bg-[var(--color-bg)] lg:aspect-auto lg:h-[140px]">
                <span className="text-xs text-[var(--color-text-faint)]">Cover</span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-4">
                <span className="text-2xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
                  {p.categoryLabel}
                </span>
                <h3 className="text-md font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {p.title}
                </h3>
                <span className="mt-auto text-xs text-[var(--color-text-muted)]">
                  {p.readMin} min lectura
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
