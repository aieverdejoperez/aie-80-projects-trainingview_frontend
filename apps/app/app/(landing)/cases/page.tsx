import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { CASES, HERO_STATS } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// PAGE-R001.C021-casos-default — réplica fiel del Figma 8455:14.

export const metadata = {
  title: 'TrainingView — Casos de éxito',
  description:
    'Equipos reales, resultados reales. Club Náutico Levante, Carlos M. Coaching, Federación Española de Piragüismo.',
};

export default function CasosPage() {
  return (
    <div data-page-id="PAGE-R001.C021-casos-default" data-figma-frame="R001.C021">
      <TopBar />
      <main>
        <section className="flex h-[360px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-20">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
            Casos de éxito
          </span>
          <h1 className="text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
            Equipos reales, resultados reales.
          </h1>
          <p className="max-w-[80ch] text-center text-md text-[var(--color-text)]">
            Cómo clubs, federaciones y entrenadores transforman su gestión con TrainingView.
          </p>
        </section>

        <section
          className="flex justify-center bg-[var(--color-surface)] px-20 py-10"
          data-component-id="CMP-LND-StatsBar"
        >
          <ul className="grid w-[1280px] grid-cols-4 gap-6">
            {HERO_STATS.map((s) => (
              <li
                key={s.label}
                className="flex flex-col items-center gap-1.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
              >
                <span className="font-[family-name:var(--font-display)] text-5xl font-bold leading-none text-[color:var(--color-text-strong)]">
                  {s.value}
                </span>
                <span className="text-center text-xs text-[var(--color-text-muted)]">
                  {s.label}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col items-center gap-10 bg-[var(--color-bg)] px-20 py-20">
          {CASES.map((c) => (
            <article
              key={c.slug}
              className="flex w-[1280px] gap-12 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-12"
              data-component-id="CMP-LND-CaseCard"
            >
              <div className="flex w-[420px] flex-col gap-6">
                <span
                  className="flex h-[96px] w-[96px] items-center justify-center rounded-[var(--radius-xl)] bg-[var(--color-primary)] text-3xl font-bold text-[var(--color-text-strong)]"
                  aria-hidden="true"
                >
                  {c.initials}
                </span>
                <div className="flex flex-col gap-1.5">
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)]">
                    {c.name}
                  </h2>
                  <p className="text-sm text-[var(--color-text-muted)]">{c.sport}</p>
                </div>
                <div
                  className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] bg-[var(--color-accent)]/30 p-5"
                  data-component-id="CMP-LND-MetricBadge"
                >
                  <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-primary-deep)]">
                    Resultado clave
                  </span>
                  <span className="font-[family-name:var(--font-display)] text-3xl font-bold leading-none text-[var(--color-training)]">
                    {c.metric}
                  </span>
                  <span className="text-xs text-[var(--color-primary-deep)]">{c.metricLabel}</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-6">
                <blockquote className="text-md italic leading-normal text-[color:var(--color-text-strong)]">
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
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="flex h-[280px] flex-col items-center justify-center gap-4 bg-[var(--color-surface)] px-20">
          <h2 className="text-center font-[family-name:var(--font-display)] text-4xl font-bold text-[color:var(--color-text-strong)]">
            ¿Quieres ser el próximo caso de éxito?
          </h2>
          <p className="text-center text-base text-[var(--color-text)]">
            Demos personalizadas para clubs, federaciones y centros.
          </p>
          <Link
            href={`${ROUTES.landing.contact()}?intent=demo`}
            className="flex h-[52px] w-[220px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-base font-semibold text-[var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Solicita una demo
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
