import { CASES, HERO_STATS } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { SportGlyph } from '@/shared/ui/primitives/sport-glyph';

// PAGE-R001.C021-casos-default — Hero + barra de cifras + 3 casos + CTA.
//
// POR QUÉ SE REESCRIBIÓ EL LAYOUT
//
// La versión anterior era una transcripción literal del marco de Figma 8455:14, con los
// anchos del artboard metidos en el código: w-[1280px] en la lista de cifras y en cada
// tarjeta, w-[420px] en la columna izquierda, px-20 en las tres secciones y h-[360px] en
// el hero. En un Huawei P30 (360 px de ancho) eso no se ve estrecho: el tema declara
// `overflow-x: clip` en app/theme.css:224, así que lo que sobresale NO produce barra de
// scroll — simplemente desaparece. La mitad derecha de cada tarjeta era invisible y nada
// lo delataba: la página cargaba, no había error, y scrollWidth seguía valiendo 360.
//
// El criterio del rediseño es móvil primero: una sola columna hasta `lg`, anchos por
// `max-w` en vez de `w`, y el padding escalando 20 → 32 → 48 → 80 px. El artboard de
// escritorio queda intacto a partir de `lg`.
//
// El pictograma de disciplina sale del dato (`CaseStudy.glyph`), no de parsear el texto de
// `sport`, que es copy de marketing y cambia sin avisar.

export const metadata = {
  title: 'TrainingView — Casos de éxito',
  description:
    'Equipos reales, resultados reales. Club Náutico Levante, Carlos M. Coaching, Federación Española de Piragüismo.',
};

export default function CasosPage() {
  return (
    <div data-page-id="PAGE-R001.C021-casos-default" data-figma-frame="R001.C021">
      <section className="flex h-auto min-h-[280px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-5 py-16 sm:px-8 md:px-12 lg:h-[360px] lg:px-20 lg:py-0">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
          Casos de éxito
        </span>
        <h1 className="max-w-[22ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
          Equipos reales, resultados reales.
        </h1>
        <p className="max-w-[80ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-md">
          Cómo clubs, federaciones y entrenadores transforman su gestión con TrainingView.
        </p>
      </section>

      <section
        className="flex justify-center bg-[var(--color-surface)] px-5 py-8 sm:px-8 md:px-12 lg:px-20 lg:py-10"
        data-component-id="CMP-LND-StatsBar"
      >
        <ul className="grid w-full max-w-[1280px] grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {HERO_STATS.map((s) => (
            <li
              key={s.label}
              className="flex flex-col items-center gap-1.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6"
            >
              <span className="font-[family-name:var(--font-display)] text-3xl font-bold leading-none text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
                {s.value}
              </span>
              <span className="text-center text-[11px] leading-snug text-[var(--color-text-muted)] sm:text-xs">
                {s.label}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col items-center gap-8 bg-[var(--color-bg)] px-5 py-14 sm:gap-10 sm:px-8 md:px-12 lg:px-20 lg:py-20">
        {CASES.map((c) => (
          <article
            key={c.slug}
            className="flex w-full max-w-[1280px] flex-col gap-8 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 lg:flex-row lg:gap-12 lg:p-12"
            data-component-id="CMP-LND-CaseCard"
          >
            <div className="flex w-full flex-col gap-5 sm:gap-6 lg:w-[420px] lg:shrink-0">
              <div className="flex items-center gap-4">
                {/* Lima de FONDO, tinta --color-on-primary. Nunca lima sobre lima. */}
                <span
                  className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[var(--radius-xl)] bg-[var(--color-primary)] font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--color-on-primary)] sm:h-[88px] sm:w-[88px] sm:text-3xl"
                  aria-hidden="true"
                >
                  {c.initials}
                </span>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-2xl">
                    {c.name}
                  </h2>
                  <p className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
                    <SportGlyph
                      name={c.glyph}
                      size={18}
                      className="shrink-0 text-[color:var(--color-text-muted)]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">{c.sport}</span>
                  </p>
                </div>
              </div>
              <div
                className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] bg-[var(--color-accent)]/30 p-4 sm:p-5"
                data-component-id="CMP-LND-MetricBadge"
              >
                <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-olive)]">
                  Resultado clave
                </span>
                <span className="font-[family-name:var(--font-display)] text-3xl font-bold leading-none text-[color:var(--color-text-strong)] sm:text-4xl">
                  {c.metric}
                </span>
                <span className="text-xs text-[var(--color-olive)]">{c.metricLabel}</span>
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-6">
              <blockquote className="text-[15px] italic leading-normal text-[color:var(--color-text-strong)] sm:text-md">
                «{c.quote}»
              </blockquote>
              <div className="flex flex-col gap-2">
                <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                  Cómo lo usan
                </span>
                <ul className="flex flex-col gap-2">
                  {c.bullets.map((b) => (
                    <li
                      key={b}
                      className="flex items-start gap-2.5 text-sm leading-normal text-[var(--color-text)]"
                    >
                      <span
                        className="mt-2 h-[6px] w-[6px] shrink-0 rounded-full bg-[var(--color-training)]"
                        aria-hidden="true"
                      />
                      <span className="min-w-0">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="flex h-auto min-h-[220px] flex-col items-center justify-center gap-4 bg-[var(--color-surface)] px-5 py-14 sm:px-8 md:px-12 lg:h-[280px] lg:px-20 lg:py-0">
        <h2 className="max-w-[22ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl">
          ¿Quieres ser el próximo caso de éxito?
        </h2>
        <p className="text-center text-[15px] text-[var(--color-text)] sm:text-base">
          Demos personalizadas para clubs, federaciones y centros.
        </p>
        <Link
          href={`${ROUTES.landing.contact()}?intent=demo`}
          className="flex h-[52px] w-full max-w-[280px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-base font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[220px]"
        >
          Solicita una demo
        </Link>
      </section>
    </div>
  );
}
